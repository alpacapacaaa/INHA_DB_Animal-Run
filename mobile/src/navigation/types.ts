import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { NavigatorScreenParams } from '@react-navigation/native';
import type { RunRecord } from '../types';

export type RootStackParamList = {
  Login: undefined;
  Main: undefined;
};

export type CourseStackParamList = {
  CourseHome: undefined;
  CourseDetail: { courseId: number; course?: import('../types').Course };
};

export type RunStackParamList = {
  RunTracker: { courseId?: number; course?: import('../types').Course };
  RunComplete: { record: RunRecord; course?: import('../types').Course };
  CreateCourse: { record: RunRecord };
};

export type HistoryStackParamList = {
  HistoryHome: undefined;
  RecordDetail: { record: RunRecord };
};

export type RecruitStackParamList = {
  RecruitHome: undefined;
  RoomDetail: { roomId: string };
  CreateRoom: undefined;
};

export type MyPageStackParamList = {
  MyPageHome: undefined;
  Shoes: undefined;
  LevelTest: undefined;
};

export type MainTabParamList = {
  Course: undefined;
  History: undefined;
  Run: NavigatorScreenParams<RunStackParamList> | undefined;
  Recruit: undefined;
  MyPage: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

export type CourseStackScreenProps<T extends keyof CourseStackParamList> =
  NativeStackScreenProps<CourseStackParamList, T>;

export type RunStackScreenProps<T extends keyof RunStackParamList> =
  NativeStackScreenProps<RunStackParamList, T>;

export type HistoryStackScreenProps<T extends keyof HistoryStackParamList> =
  NativeStackScreenProps<HistoryStackParamList, T>;

export type RecruitStackScreenProps<T extends keyof RecruitStackParamList> =
  NativeStackScreenProps<RecruitStackParamList, T>;

export type MyPageStackScreenProps<T extends keyof MyPageStackParamList> =
  NativeStackScreenProps<MyPageStackParamList, T>;
