import { IApiResponse, ICreateTrip, ITrip, TripStatus, UserRole } from '@packleader/shared';
import { apiClient } from '../config/api';

export async function createTrip(payload: ICreateTrip): Promise<ITrip> {
  const res = await apiClient.post<IApiResponse<ITrip>>('/trips', payload);
  if (!res.data.data) {
    throw new Error(res.data.error || 'Failed to create trip');
  }
  return res.data.data;
}

export async function fetchMyTrips(): Promise<ITrip[]> {
  const res = await apiClient.get<IApiResponse<ITrip[]>>('/trips');
  return res.data.data || [];
}

export async function fetchTripById(tripId: string): Promise<ITrip> {
  const res = await apiClient.get<IApiResponse<ITrip>>(`/trips/${tripId}`);
  if (!res.data.data) {
    throw new Error(res.data.error || 'Trip not found');
  }
  return res.data.data;
}

export async function joinTripByCode(inviteCode: string): Promise<ITrip> {
  const res = await apiClient.post<IApiResponse<ITrip>>('/trips/join', {
    inviteCode: inviteCode.trim().toUpperCase(),
  });
  if (!res.data.data) {
    throw new Error(res.data.error || 'Failed to join trip');
  }
  return res.data.data;
}

export async function updateTripStatus(tripId: string, status: TripStatus): Promise<ITrip> {
  const res = await apiClient.patch<IApiResponse<ITrip>>(`/trips/${tripId}/status`, { status });
  if (!res.data.data) {
    throw new Error(res.data.error || 'Failed to update trip status');
  }
  return res.data.data;
}

export async function updateMemberRole(
  tripId: string,
  memberUserId: string,
  role: UserRole
): Promise<ITrip> {
  const res = await apiClient.patch<IApiResponse<ITrip>>(
    `/trips/${tripId}/members/${memberUserId}/role`,
    { role }
  );
  if (!res.data.data) {
    throw new Error(res.data.error || 'Failed to update member role');
  }
  return res.data.data;
}

export async function removeTripMember(tripId: string, memberUserId: string): Promise<ITrip> {
  const res = await apiClient.delete<IApiResponse<ITrip>>(
    `/trips/${tripId}/members/${memberUserId}`
  );
  if (!res.data.data) {
    throw new Error(res.data.error || 'Failed to remove member');
  }
  return res.data.data;
}

export async function updateTrip(tripId: string, data: Partial<ICreateTrip>): Promise<ITrip> {
  const res = await apiClient.put<IApiResponse<ITrip>>(`/trips/${tripId}`, data);
  if (!res.data.data) {
    throw new Error(res.data.error || 'Failed to update trip');
  }
  return res.data.data;
}

export async function deleteTrip(tripId: string): Promise<void> {
  const res = await apiClient.delete<IApiResponse<null>>(`/trips/${tripId}`);
  if (!res.data.success) {
    throw new Error(res.data.error || 'Failed to delete trip');
  }
}
