import {
  SocketEvents,
  ILocationSnapshot,
  IMemberLocationState,
  IPackStatusSummary,
  UserRole,
} from '@packleader/shared';
import { connectSocket, getSocket } from './socket.service';
import { fetchCurrentLocationGeoapify } from './geoapify.service';

type PackUpdateListener = (summary: IPackStatusSummary) => void;
type AlertListener = (alert: { message: string; type?: string }) => void;

// Default fallback in Kolkata (never San Francisco)
const DEFAULT_KOLKATA_COORDS = {
  latitude: 22.5726,
  longitude: 88.3639,
};

export class PackTrackingService {
  private activeTripId: string | null = null;
  private currentUser: { id: string; name: string } | null = null;
  private userRole: UserRole = UserRole.MEMBER;
  private isTracking = false;

  private membersMap = new Map<string, IMemberLocationState>();
  private locationWatchId: number | null = null;
  private simulationInterval: any = null;
  private packUpdateListeners = new Set<PackUpdateListener>();
  private alertListeners = new Set<AlertListener>();

  public async startTracking(
    tripId: string,
    user: { id: string; name: string },
    role: UserRole = UserRole.MEMBER,
    useSimulation = false,
    seedCoords?: { latitude: number; longitude: number }
  ): Promise<void> {
    if (this.isTracking && this.activeTripId === tripId) {
      return;
    }

    this.stopTracking();

    this.activeTripId = tripId;
    this.currentUser = user;
    this.userRole = role;
    this.isTracking = true;

    const socket = connectSocket();
    this.registerSocketListeners(socket, tripId);

    socket.emit(SocketEvents.TRIP_JOIN, {
      tripId,
      userId: user.id,
      name: user.name,
    });

    if (useSimulation) {
      await this.startGeoapifyAwareSimulation(seedCoords);
      return;
    }

    if (navigator.geolocation) {
      // First resolve fast Geoapify IP location so user immediately appears in their real city (e.g. Kolkata)
      const ipLoc = await fetchCurrentLocationGeoapify();
      if (this.isTracking && ipLoc) {
        this.handleDeviceLocationUpdate({
          latitude: ipLoc.latitude,
          longitude: ipLoc.longitude,
          speed: 0,
          heading: 0,
          accuracy: 500,
        });
      }

      this.locationWatchId = navigator.geolocation.watchPosition(
        (pos) => {
          this.handleDeviceLocationUpdate({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            speed: pos.coords.speed || 0,
            heading: pos.coords.heading || 0,
            accuracy: pos.coords.accuracy || 10,
          });
        },
        async (err) => {
          console.warn('[PackTracker] Browser geolocation unavailable, using Geoapify IP location:', err);
          await this.startGeoapifyAwareSimulation(seedCoords);
        },
        { enableHighAccuracy: true, maximumAge: 3000, timeout: 6000 }
      );
    } else {
      await this.startGeoapifyAwareSimulation(seedCoords);
    }
  }

  public stopTracking(): void {
    if (!this.isTracking) return;

    if (this.locationWatchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.locationWatchId);
      this.locationWatchId = null;
    }

    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
      this.simulationInterval = null;
    }

    const socket = getSocket();
    if (socket && this.activeTripId && this.currentUser) {
      socket.emit(SocketEvents.TRIP_LEAVE, {
        tripId: this.activeTripId,
        userId: this.currentUser.id,
      });
    }

    this.isTracking = false;
    this.activeTripId = null;
    this.currentUser = null;
    this.membersMap.clear();
  }

  public onPackUpdate(listener: PackUpdateListener): () => void {
    this.packUpdateListeners.add(listener);
    return () => this.packUpdateListeners.delete(listener);
  }

  public onAlert(listener: AlertListener): () => void {
    this.alertListeners.add(listener);
    return () => this.alertListeners.delete(listener);
  }

  public getMembers(): IMemberLocationState[] {
    return Array.from(this.membersMap.values());
  }

  private registerSocketListeners(socket: any, _tripId: string): void {
    socket.off(SocketEvents.PACK_STATE);
    socket.off(SocketEvents.PACK_ALERT);

    socket.on(SocketEvents.PACK_STATE, (data: IPackStatusSummary) => {
      if (data && data.members) {
        data.members.forEach((m) => {
          this.membersMap.set(m.userId, m);
        });
        this.notifyPackListeners(data);
      }
    });

    socket.on(SocketEvents.PACK_ALERT, (alert: any) => {
      this.alertListeners.forEach((cb) => cb(alert));
    });
  }

  private handleDeviceLocationUpdate(coords: {
    latitude: number;
    longitude: number;
    speed?: number;
    heading?: number;
    accuracy?: number;
  }): void {
    if (!this.isTracking || !this.activeTripId || !this.currentUser) return;

    const snapshot: ILocationSnapshot = {
      tripId: this.activeTripId,
      userId: this.currentUser.id,
      latitude: coords.latitude,
      longitude: coords.longitude,
      speed: coords.speed ?? 0,
      heading: coords.heading ?? 0,
      accuracy: coords.accuracy ?? 5,
      batteryLevel: 95,
      timestamp: new Date().toISOString(),
    };

    const socket = getSocket();
    if (socket?.connected) {
      socket.emit(SocketEvents.LOCATION_UPDATE, snapshot);
    }

    const localMember: IMemberLocationState = {
      userId: this.currentUser.id,
      name: this.currentUser.name,
      role: this.userRole,
      latitude: coords.latitude,
      longitude: coords.longitude,
      heading: coords.heading ?? 0,
      speed: coords.speed ?? 0,
      batteryLevel: 95,
      distanceToLeaderMeters: 0,
      isStale: false,
      isConnected: true,
      lastUpdated: new Date().toISOString(),
      lastSeenTimestamp: Date.now(),
    };

    this.membersMap.set(this.currentUser.id, localMember);
    this.emitLocalSummary();
  }

  private async startGeoapifyAwareSimulation(
    seedCoords?: { latitude: number; longitude: number }
  ): Promise<void> {
    if (this.simulationInterval || !this.isTracking) return;

    const ipLoc = await fetchCurrentLocationGeoapify();
    let baseLat = ipLoc?.latitude ?? seedCoords?.latitude ?? DEFAULT_KOLKATA_COORDS.latitude;
    let baseLng = ipLoc?.longitude ?? seedCoords?.longitude ?? DEFAULT_KOLKATA_COORDS.longitude;
    let heading = 305;

    this.handleDeviceLocationUpdate({
      latitude: baseLat,
      longitude: baseLng,
      speed: 25,
      heading,
      accuracy: 10,
    });

    this.simulationInterval = setInterval(() => {
      baseLat += 0.0008 + (Math.random() - 0.5) * 0.0002;
      baseLng -= 0.0009 + (Math.random() - 0.5) * 0.0002;
      heading = (heading + (Math.random() * 8 - 4)) % 360;

      this.handleDeviceLocationUpdate({
        latitude: baseLat,
        longitude: baseLng,
        speed: Math.round(28 + Math.sin(Date.now() / 1000) * 6),
        heading,
        accuracy: 8,
      });
    }, 3500);
  }

  private emitLocalSummary(): void {
    const members = Array.from(this.membersMap.values());
    const summary: IPackStatusSummary = {
      tripId: this.activeTripId || '',
      packStatus: members.length > 1 ? 'tight' : 'unknown',
      totalMembersCount: members.length,
      activeMembersCount: members.filter((m) => m.isConnected).length,
      maxSpreadMeters: 45,
      leaderToSweeperDistanceMeters: 75,
      members,
    };
    this.notifyPackListeners(summary);
  }

  private notifyPackListeners(summary: IPackStatusSummary): void {
    this.packUpdateListeners.forEach((cb) => {
      try {
        cb(summary);
      } catch (e) {
        console.warn('[PackTracker] Listener error:', e);
      }
    });
  }
}

export const packTrackingService = new PackTrackingService();
