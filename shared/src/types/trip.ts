import { TravelMode } from '../constants/travel-modes';
import { TripStatus } from '../constants/trip-status';
import { UserRole } from '../constants/roles';

/**
 * Geographic coordinate pair.
 */
export interface ICoordinates {
  latitude: number;
  longitude: number;
}

/**
 * A named location with coordinates and optional address.
 */
export interface ILocation {
  coordinates: ICoordinates;
  address?: string;
  name?: string;
}

/**
 * Stopping point / halt along a trip route.
 */
export type HaltType = 'lunch' | 'scenic' | 'night_halt' | 'fuel' | 'tea';

export interface ITripHalt {
  id: string;
  name: string;
  type: HaltType;
  latitude: number;
  longitude: number;
  estimatedStopMins?: number;
  notes?: string;
}

/**
 * Selected route metadata stored on the trip room.
 */
export interface ISelectedRouteSummary {
  routeId: string;
  name: string;
  highways: string;
  viaCities: string[];
  distanceKm: number;
  durationMinutes: number;
  tag?: string;
  coordinates: ICoordinates[];
}

/**
 * A member's participation in a trip.
 */
export interface ITripMember {
  userId: string;
  name: string;
  role: UserRole;
  joinedAt: string;
  /** Whether the member is currently sharing location */
  isActive: boolean;
}

/**
 * Core trip interface.
 */
export interface ITrip {
  id: string;
  name: string;
  leader: string;
  members: ITripMember[];
  travelMode: TravelMode;
  vehicleType?: 'bike' | 'car';
  plannedMemberCount?: number;
  origin: ILocation;
  destination: ILocation;
  routeSummary?: ISelectedRouteSummary;
  halts?: ITripHalt[];
  offlineMapCached?: boolean;
  status: TripStatus;
  /** Invite code for joining the trip */
  inviteCode: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  actualStart?: string;
  actualEnd?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payload for creating a new trip.
 */
export interface ICreateTrip {
  name: string;
  travelMode: TravelMode;
  vehicleType?: 'bike' | 'car';
  plannedMemberCount?: number;
  origin: ILocation;
  destination: ILocation;
  routeSummary?: ISelectedRouteSummary;
  halts?: ITripHalt[];
  offlineMapCached?: boolean;
  scheduledStart?: string;
  scheduledEnd?: string;
}
