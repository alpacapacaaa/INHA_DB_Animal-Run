import { mockRooms } from '../data/mockData';
import type { Room } from '../types';

export async function getRooms(): Promise<Room[]> {
  // TODO: replace with real API call
  // const { data } = await client.get<Room[]>('/rooms');
  // return data;
  return mockRooms;
}

export async function getRoomById(id: string): Promise<Room | undefined> {
  // TODO: replace with real API call
  // const { data } = await client.get<Room>(`/rooms/${id}`);
  // return data;
  return mockRooms.find((r) => r.id === id);
}

export async function getRoomByInviteCode(code: string): Promise<Room | undefined> {
  // TODO: replace with real API call
  // const { data } = await client.get<Room>(`/rooms/invite/${code}`);
  // return data;
  return mockRooms.find((r) => r.inviteCode === code);
}

interface CreateRoomPayload {
  title: string;
  courseId?: number;
  courseName?: string;
  pace: number;
  scheduleDays: string;
  maxParticipants: number;
  joinType: 'password' | 'approval';
  password?: string;
}

export async function createRoom(payload: CreateRoomPayload): Promise<Room> {
  // TODO: replace with real API call
  // const { data } = await client.post<Room>('/rooms', payload);
  // return data;

  const newRoom: Room = {
    ...payload,
    id: `room-${Date.now()}`,
    inviteCode: Math.random().toString(36).slice(2, 8).toUpperCase(),
    members: [{ id: 'me', name: '나', role: 'host' }],
    notices: [],
    votes: [],
    pendingRequests: [],
    createdAt: new Date().toISOString(),
  };
  mockRooms.push(newRoom);
  return newRoom;
}

export async function joinRoom(roomId: string, password?: string): Promise<void> {
  // TODO: replace with real API call
  // await client.post(`/rooms/${roomId}/join`, { password });
  void roomId;
  void password;
}

export async function leaveRoom(roomId: string): Promise<void> {
  // TODO: replace with real API call
  // await client.post(`/rooms/${roomId}/leave`);
  void roomId;
}
