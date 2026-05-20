import AsyncStorage from '@react-native-async-storage/async-storage';
import client from './client';
import { mockUserProfile as mockUser } from '../data/mockData';
import type { UserProfile } from '../types';

interface LoginPayload {
  email: string;
  password: string;
}

interface AuthResponse {
  token: string;
  userId: number;
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  // TODO: replace with real API call
  // const { data } = await client.post<AuthResponse>('/auth/login', payload);
  // await AsyncStorage.setItem('token', data.token);
  // return data;

  void payload;
  await AsyncStorage.setItem('token', 'mock-token');
  return { token: 'mock-token', userId: 1 };
}

export async function signup(payload: LoginPayload & { userName: string }): Promise<AuthResponse> {
  // TODO: replace with real API call
  // const { data } = await client.post<AuthResponse>('/auth/signup', payload);
  // await AsyncStorage.setItem('token', data.token);
  // return data;

  void payload;
  await AsyncStorage.setItem('token', 'mock-token');
  return { token: 'mock-token', userId: 1 };
}

export async function logout(): Promise<void> {
  // TODO: replace with real API call
  // try { await client.post('/auth/logout'); } catch { /* ignore */ }
  await AsyncStorage.removeItem('token');
}

export async function getMe(): Promise<UserProfile> {
  // TODO: replace with real API call
  // const { data } = await client.get<UserProfile>('/users/me');
  // return data;
  return mockUser;
}

export { client };
