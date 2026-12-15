import {
  SocketEvents,
  ILocationSnapshot,
  IMemberLocationState,
  IPackStatusSummary,
  UserRole,
} from '@packleader/shared';
import { connectSocket, getSocket } from './socket.service';

type PackUpdateListener = (summary: IPackStatusSummary) => void;
type AlertListener = (alert: { message: string; type?: string }) => void;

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
    useSimulation = false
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
      this.startSimulatedMovement();
    } else if (navigator.geolocation) {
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
        (err) => {
          console.warn('[PackTracker] Geolocation error, falling back to simulated movement:', err);
          this.startSimulatedMovement();
        },
        { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
      );
    } else {
      this.startSimulatedMovement();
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

    // Update local member map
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

  private startSimulatedMovement(): void {
    if (this.simulationInterval) return;

    let baseLat = 37.7749;
    let baseLng = -122.4194;
    let heading = 45;

    this.handleDeviceLocationUpdate({
      latitude: baseLat,
      longitude: baseLng,
      speed: 25,
      heading,
      accuracy: 5,
    });

    this.simulationInterval = setInterval(() => {
      baseLat += (Math.random() - 0.48) * 0.001;
      baseLng += (Math.random() - 0.48) * 0.001;
      heading = (heading + (Math.random() * 10 - 5)) % 360;

      this.handleDeviceLocationUpdate({
        latitude: baseLat,
        longitude: baseLng,
        speed: 25 + Math.sin(Date.now() / 1000) * 5,
        heading,
        accuracy: 4,
      });
    }, 4000);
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
