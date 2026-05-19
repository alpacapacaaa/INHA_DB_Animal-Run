export type RunLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'ELITE';

export interface Course {
  id: number;
  name: string;
  shape: string;
  region: string;
  district: string;
  distance: number;
  difficulty: number; // 1~5 (백엔드 Integer)
  isOfficial: boolean;
  likes: number;
  shares: number;
  runCount: number;
  description: string;
  gradeByOfficial: number;
  gradeByUser: number;
  nearbyDistanceKm: number;
  minLikesForRecommend: number;
  cautions: string[];
  coverColor: string;
  coverImageUrl?: string;
  routeCoordinates: { latitude: number; longitude: number }[];
}

export interface CrewMeeting {
  id: string;
  courseId: string;
  title: string;
  date: string;
  weekday: string;
  pace: number;
  maxParticipants: number;
  currentParticipants: number;
  isPrivate: boolean;
  passwordHint?: string;
}

export interface RunRecord {
  id: number;
  courseId?: number;
  crewId?: number;
  courseName?: string;
  startTime: string; // ISO format: "2026-05-18T07:10:00"
  averagePace: number; // 초 단위 정수 (예: 330 = 5분30초)
  averageHeartRate?: number;
  distance: number;
  cadence?: number;
  elapsedTime: number; // 초 단위
  altitudeChange?: number;
  calories: number;
  gpsData?: string; // WKT LineString (TODO: 추후 구현)
  memo?: string;
  // 백엔드 미지원 — 팀 협의 후 유지 여부 결정
  fastestPace?: number; // 초 단위
  segmentPaces?: number[]; // 각 구간 페이스, 초 단위
  district?: string;
}

export interface RunningShoe {
  id: number;
  shoeName: string;
  brand: string;
  totalDistance: number;
  goalDistance: number;
}

export interface RoomMember {
  id: string;
  name: string;
  role: 'host' | 'member';
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  sentAt: string;
  isSystem?: boolean;
}

export interface VoteOption {
  id: string;
  label: string;
  count: number;
}

export interface RoomVote {
  id: string;
  question: string;
  options: VoteOption[];
  myVoteId: string | null;
  closed: boolean;
}

export interface JoinRequest {
  id: string;
  userId: string;
  userName: string;
  requestedAt: string;
}

export interface Room {
  id: string;
  inviteCode: string;
  title: string;
  courseId?: number;
  courseName?: string;
  pace: number;
  scheduleDays: string;
  maxParticipants: number;
  members: RoomMember[];
  notices: ChatMessage[];
  votes: RoomVote[];
  joinType: 'password' | 'approval';
  password?: string;
  pendingRequests: JoinRequest[];
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  level?: RunLevel | null;
  levelTested: boolean;
  totalDistance?: number;
  averagePace?: number;
  records?: RunRecord[];
  shoes?: RunningShoe[];
}

export interface CourseReview {
  reviewId: number;
  userId: string;
  grade: number;
  content: string | null;
  reviewedDate: string;
}
