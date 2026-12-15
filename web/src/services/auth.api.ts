import { IApiResponse, IAuthResponse, IUser, IUserLogin, IUserRegistration } from '@packleader/shared';
import { apiClient } from '../config/api';

export async function registerUser(payload: IUserRegistration): Promise<IAuthResponse> {
  const res = await apiClient.post<IApiResponse<IAuthResponse>>('/auth/register', payload);
  if (!res.data.data) {
    throw new Error(res.data.error || 'Registration failed');
  }
  return res.data.data;
}

export async function loginUser(credentials: IUserLogin): Promise<IAuthResponse> {
  const res = await apiClient.post<IApiResponse<IAuthResponse>>('/auth/login', credentials);
  if (!res.data.data) {
    throw new Error(res.data.error || 'Login failed');
  }
  return res.data.data;
}

export async function fetchCurrentUser(): Promise<IUser> {
  const res = await apiClient.get<IApiResponse<IUser>>('/auth/me');
  if (!res.data.data) {
    throw new Error(res.data.error || 'Failed to fetch user profile');
  }
  return res.data.data;
}

export async function logoutUser(): Promise<void> {
  try {
    await apiClient.post('/auth/logout');
  } catch {
    // Ignore server error on logout
  }
}
