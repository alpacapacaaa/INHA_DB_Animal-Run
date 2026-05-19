import AsyncStorage from '@react-native-async-storage/async-storage';
import client from './client';
import type { RunLevel } from '../types';

interface SigninResponse {
  userId: number;
  token: string;
}

interface ProfileResponse {
  userName: string;
  email: string;
  level: RunLevel | null;
  levelTested: boolean;
}

interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}

export interface AuthResult {
  token: string;
  userId: number;
}

export interface UserProfileData {
  id: string;
  name: string;
  email: string;
  level: RunLevel | null;
  levelTested: boolean;
}

export async function login(payload: { email: string; password: string }): Promise<AuthResult> {
  const { data } = await client.post<ApiResponse<SigninResponse>>('/api/users/signin', payload);
  await AsyncStorage.setItem('token', data.data.token);
  await AsyncStorage.setItem('userId', String(data.data.userId));
  return { token: data.data.token, userId: data.data.userId };
}

export async function signup(payload: { email: string; password: string; userName: string }): Promise<AuthResult> {
  await client.post('/api/users/signup', payload);
  return login({ email: payload.email, password: payload.password });
}

export async function logout(): Promise<void> {
  try {
    await client.post('/api/users/signout');
  } catch {
    // ignore — still clear local storage
  }
  await AsyncStorage.removeItem('token');
  await AsyncStorage.removeItem('userId');
}

export async function getMe(): Promise<UserProfileData> {
  const { data } = await client.get<ApiResponse<ProfileResponse>>('/api/users/me');
  const userId = await AsyncStorage.getItem('userId');
  return {
    id: userId ?? '',
    name: data.data.userName,
    email: data.data.email,
    level: data.data.level,
    levelTested: data.data.levelTested,
  };
}

export async function updateProfile(req: { userName?: string; email?: string; password?: string }): Promise<void> {
  await client.patch('/api/users/me', req);
}

export async function updateLevel(level: RunLevel): Promise<void> {
  await client.patch('/api/users/me/level', { level });
}

export async function deleteAccount(): Promise<void> {
  await client.delete('/api/users/me');
  await AsyncStorage.removeItem('token');
  await AsyncStorage.removeItem('userId');
}

export async function getStoredUserId(): Promise<string> {
  return (await AsyncStorage.getItem('userId')) ?? '';
}

export { client };
