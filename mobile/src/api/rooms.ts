import AsyncStorage from '@react-native-async-storage/async-storage';
import client from './client';
import type { Room, RoomMember, JoinRequest, ChatMessage, RoomVote } from '../types';

interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}

interface RoomListItem {
  id: number;
  inviteCode: string;
  title: string;
  pace: number;
  scheduleDays: string;
  maxParticipants: number;
  currentParticipants: number;
  joinType: 'password' | 'approval';
  myRole?: 'host' | 'member';
}

interface RoomListResponse {
  pageNumber: number;
  totalPages: number;
  totalRooms: number;
  content: RoomListItem[];
}

interface RoomMemberInfo {
  id: number;
  name: string;
  role: 'host' | 'member';
}

interface JoinRequestInfo {
  id: number;
  userId: number;
  userName: string;
  requestedAt: string;
}

interface RoomDetailResponse {
  id: number;
  inviteCode: string;
  title: string;
  courseId: number | null;
  pace: number;
  scheduleDays: string;
  maxParticipants: number;
  joinType: 'password' | 'approval';
  createdAt: string;
  members: RoomMemberInfo[];
  pendingRequests: JoinRequestInfo[];
}

interface CreateRoomResponse {
  roomId: number;
  inviteCode: string;
}

interface NoticeResponse {
  id: number;
  senderId: number;
  senderName: string;
  text: string;
  sentAt: string;
}

interface VoteOptionResponse {
  id: number;
  label: string;
  count: number;
}

interface VoteResponse {
  id: number;
  question: string;
  options: VoteOptionResponse[];
  myVoteId: number | null;
  closed: boolean;
}

function mapListItemToRoom(item: RoomListItem, myId = ''): Room {
  const members: RoomMember[] = myId && item.myRole
    ? [{ id: myId, name: '나', role: item.myRole }]
    : [];
  return {
    id: String(item.id),
    inviteCode: item.inviteCode,
    title: item.title,
    pace: item.pace,
    scheduleDays: item.scheduleDays,
    maxParticipants: item.maxParticipants,
    currentParticipants: item.currentParticipants,
    joinType: item.joinType,
    members,
    notices: [],
    votes: [],
    pendingRequests: [],
    createdAt: new Date().toISOString(),
  };
}

function mapDetailToRoom(detail: RoomDetailResponse): Room {
  const members: RoomMember[] = (detail.members ?? []).map((m) => ({
    id: String(m.id),
    name: m.name,
    role: m.role,
  }));
  const pendingRequests: JoinRequest[] = (detail.pendingRequests ?? []).map((r) => ({
    id: String(r.id),
    userId: String(r.userId),
    userName: r.userName,
    requestedAt: r.requestedAt,
  }));
  return {
    id: String(detail.id),
    inviteCode: detail.inviteCode,
    title: detail.title,
    courseId: detail.courseId ?? undefined,
    pace: detail.pace,
    scheduleDays: detail.scheduleDays,
    maxParticipants: detail.maxParticipants,
    joinType: detail.joinType,
    createdAt: detail.createdAt,
    members,
    notices: [],
    votes: [],
    pendingRequests,
  };
}

function mapNotice(n: NoticeResponse): ChatMessage {
  return {
    id: String(n.id),
    senderId: String(n.senderId),
    senderName: n.senderName,
    text: n.text,
    sentAt: n.sentAt,
  };
}

function mapVote(v: VoteResponse): RoomVote {
  return {
    id: String(v.id),
    question: v.question,
    options: v.options.map((o) => ({ id: String(o.id), label: o.label, count: o.count })),
    myVoteId: v.myVoteId !== null ? String(v.myVoteId) : null,
    closed: v.closed,
  };
}

export async function getMyRooms(): Promise<Room[]> {
  try {
    const [response, myId] = await Promise.all([
      client.get<ApiResponse<RoomListItem[]>>('/api/rooms/my'),
      AsyncStorage.getItem('userId').then((id) => id ?? ''),
    ]);
    return (response.data.data ?? []).map((item) => mapListItemToRoom(item, myId));
  } catch {
    return [];
  }
}

export async function getRooms(page = 0, myId = ''): Promise<Room[]> {
  const { data } = await client.get<ApiResponse<RoomListResponse>>('/api/rooms', {
    params: { page, size: 20 },
  });
  return (data.data.content ?? []).map((item) => mapListItemToRoom(item, myId));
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

export async function joinByInviteCode(inviteCode: string): Promise<void> {
  await client.post('/api/rooms/invite', { inviteCode });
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

export async function deleteRoom(roomId: string): Promise<void> {
  await client.delete(`/api/rooms/${roomId}`);
}

export async function kickMember(roomId: string, targetUserId: string): Promise<void> {
  await client.delete(`/api/rooms/${roomId}/members/${targetUserId}`);
}

export async function delegateHost(roomId: string, newHostId: string): Promise<void> {
  await client.patch(`/api/rooms/${roomId}/host/${newHostId}`);
}

// ── 공지 ──

export async function getNotices(roomId: string): Promise<ChatMessage[]> {
  const { data } = await client.get<ApiResponse<NoticeResponse[]>>(`/api/rooms/${roomId}/notices`);
  return (data.data ?? []).map(mapNotice);
}

export async function createNotice(roomId: string, text: string): Promise<ChatMessage> {
  const { data } = await client.post<ApiResponse<NoticeResponse>>(`/api/rooms/${roomId}/notices`, { text });
  return mapNotice(data.data);
}

export async function deleteNotice(roomId: string, noticeId: string): Promise<void> {
  await client.delete(`/api/rooms/${roomId}/notices/${noticeId}`);
}

// ── 투표 ──

export async function getVotes(roomId: string): Promise<RoomVote[]> {
  const { data } = await client.get<ApiResponse<VoteResponse[]>>(`/api/rooms/${roomId}/votes`);
  return (data.data ?? []).map(mapVote);
}

export async function createVote(roomId: string, question: string, options: string[]): Promise<RoomVote> {
  const { data } = await client.post<ApiResponse<VoteResponse>>(`/api/rooms/${roomId}/votes`, { question, options });
  return mapVote(data.data);
}

export async function castVote(roomId: string, voteId: string, optionId: string): Promise<RoomVote> {
  const { data } = await client.post<ApiResponse<VoteResponse>>(
    `/api/rooms/${roomId}/votes/${voteId}/cast`,
    { optionId: Number(optionId) },
  );
  return mapVote(data.data);
}

export async function closeVote(roomId: string, voteId: string): Promise<void> {
  await client.patch(`/api/rooms/${roomId}/votes/${voteId}/close`);
}

export async function deleteVote(roomId: string, voteId: string): Promise<void> {
  await client.delete(`/api/rooms/${roomId}/votes/${voteId}`);
}
