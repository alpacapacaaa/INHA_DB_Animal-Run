import client from './client';
import type { Room, RoomMember, JoinRequest } from '../types';

interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}

interface RoomListItem {
  roomId: number;
  inviteCode: string;
  title: string;
  pace: number;
  scheduleDays: string;
  maxParticipants: number;
  currentParticipants: number;
  joinType: 'PASSWORD' | 'APPROVAL';
}

interface RoomListResponse {
  pageNumber: number;
  totalPages: number;
  totalRooms: number;
  content: RoomListItem[];
}

interface RoomMemberInfo {
  userId: number;
  userName: string;
  role: 'HOST' | 'MEMBER';
}

interface JoinRequestInfo {
  requestId: number;
  userId: number;
  userName: string;
  requestedAt: string;
}

interface RoomDetailResponse {
  roomId: number;
  inviteCode: string;
  title: string;
  courseId: number | null;
  pace: number;
  scheduleDays: string;
  maxParticipants: number;
  joinType: 'PASSWORD' | 'APPROVAL';
  createdAt: string;
  members: RoomMemberInfo[];
  pendingRequests: JoinRequestInfo[];
}

interface CreateRoomResponse {
  roomId: number;
  inviteCode: string;
}

function mapJoinType(jt: 'PASSWORD' | 'APPROVAL'): 'password' | 'approval' {
  return jt === 'PASSWORD' ? 'password' : 'approval';
}

function mapListItemToRoom(item: RoomListItem): Room {
  return {
    id: String(item.roomId),
    inviteCode: item.inviteCode,
    title: item.title,
    pace: item.pace,
    scheduleDays: item.scheduleDays,
    maxParticipants: item.maxParticipants,
    joinType: mapJoinType(item.joinType),
    members: [],
    notices: [],
    votes: [],
    pendingRequests: [],
    createdAt: new Date().toISOString(),
  };
}

function mapDetailToRoom(detail: RoomDetailResponse): Room {
  const members: RoomMember[] = (detail.members ?? []).map((m) => ({
    id: String(m.userId),
    name: m.userName,
    role: m.role === 'HOST' ? 'host' : 'member',
  }));
  const pendingRequests: JoinRequest[] = (detail.pendingRequests ?? []).map((r) => ({
    id: String(r.requestId),
    userId: String(r.userId),
    userName: r.userName,
    requestedAt: r.requestedAt,
  }));
  return {
    id: String(detail.roomId),
    inviteCode: detail.inviteCode,
    title: detail.title,
    courseId: detail.courseId ?? undefined,
    pace: detail.pace,
    scheduleDays: detail.scheduleDays,
    maxParticipants: detail.maxParticipants,
    joinType: mapJoinType(detail.joinType),
    createdAt: detail.createdAt,
    members,
    notices: [],
    votes: [],
    pendingRequests,
  };
}

export async function getRooms(page = 0): Promise<Room[]> {
  const { data } = await client.get<ApiResponse<RoomListResponse>>('/api/rooms', {
    params: { page, size: 20 },
  });
  return (data.data.content ?? []).map(mapListItemToRoom);
}

export async function getRoomById(id: string): Promise<Room | undefined> {
  try {
    const { data } = await client.get<ApiResponse<RoomDetailResponse>>(`/api/rooms/${id}`);
    return mapDetailToRoom(data.data);
  } catch {
    return undefined;
  }
}

export interface CreateRoomPayload {
  title: string;
  courseId?: number;
  pace: number;
  scheduleDays: string;
  maxParticipants: number;
  joinType: 'password' | 'approval';
  password?: string;
}

export async function createRoom(payload: CreateRoomPayload): Promise<{ roomId: string; inviteCode: string }> {
  const { data } = await client.post<ApiResponse<CreateRoomResponse>>('/api/rooms', {
    title: payload.title,
    courseId: payload.courseId ?? null,
    pace: payload.pace,
    scheduleDays: payload.scheduleDays,
    maxParticipants: payload.maxParticipants,
    joinType: payload.joinType.toUpperCase(),
    password: payload.password ?? null,
  });
  return { roomId: String(data.data.roomId), inviteCode: data.data.inviteCode };
}

export async function joinRoom(roomId: string, password?: string): Promise<void> {
  await client.post(`/api/rooms/${roomId}/join`, { password: password ?? null });
}

export async function requestJoin(roomId: string): Promise<void> {
  await client.post(`/api/rooms/${roomId}/request`);
}

export async function handleJoinRequest(roomId: string, requestId: string, accept: boolean): Promise<void> {
  await client.post(`/api/rooms/${roomId}/requests/${requestId}`, { accept });
}

export async function leaveRoom(roomId: string): Promise<void> {
  await client.delete(`/api/rooms/${roomId}/leave`);
}

export async function kickMember(roomId: string, targetUserId: string): Promise<void> {
  await client.delete(`/api/rooms/${roomId}/members/${targetUserId}`);
}

export async function delegateHost(roomId: string, newHostId: string): Promise<void> {
  await client.patch(`/api/rooms/${roomId}/host/${newHostId}`);
}
