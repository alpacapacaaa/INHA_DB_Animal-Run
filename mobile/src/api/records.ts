import client from './client';
import { getStoredUserId } from './auth';
import type { RunRecord } from '../types';

interface BriefRecordResponse {
  id: number;
  name: string | null;
  gpsData: string | null;
  startTime: string;
  distance: number;
  averagePace: number;
  elapsedTime: number;
}

interface RecordDetailResponse {
  id: number;
  courseId: number | null;
  crewId: number | null;
  startTime: string;
  averagePace: number;
  averageHeartRate: number | null;
  distance: number;
  cadence: number | null;
  elapsedTime: number;
  altitudeChange: number | null;
  runningShoes: string | null;
  calories: number;
  gpsData: string | null;
  memo: string | null;
}

interface PagedResponse<T> {
  content: T[];
  number: number;
  totalPages: number;
  totalElements: number;
}

function mapBriefToRecord(r: BriefRecordResponse): RunRecord {
  return {
    id: r.id,
    courseName: r.name ?? undefined,
    startTime: r.startTime,
    distance: r.distance,
    averagePace: r.averagePace,
    elapsedTime: r.elapsedTime,
    calories: 0,
    gpsData: r.gpsData ?? undefined,
  };
}

function mapDetailToRecord(r: RecordDetailResponse): RunRecord {
  return {
    id: r.id,
    courseId: r.courseId ?? undefined,
    startTime: r.startTime,
    averagePace: r.averagePace,
    averageHeartRate: r.averageHeartRate ?? undefined,
    distance: r.distance,
    cadence: r.cadence ?? undefined,
    elapsedTime: r.elapsedTime,
    altitudeChange: r.altitudeChange ?? undefined,
    calories: r.calories,
    gpsData: r.gpsData ?? undefined,
    memo: r.memo ?? undefined,
  };
}

export async function getRecords(page = 0, size = 50): Promise<RunRecord[]> {
  const userId = await getStoredUserId();
  const { data } = await client.get<PagedResponse<BriefRecordResponse>>('/api/records', {
    params: { userId, page, size },
  });
  return (data.content ?? []).map(mapBriefToRecord);
}

export async function getRecordById(id: number): Promise<RunRecord | undefined> {
  try {
    const { data } = await client.get<RecordDetailResponse>(`/api/records/${id}`);
    return mapDetailToRecord(data);
  } catch {
    return undefined;
  }
}

export async function saveRecord(record: Omit<RunRecord, 'id'>): Promise<RunRecord> {
  const userId = await getStoredUserId();
  await client.post('/api/records', {
    userId,
    courseId: record.courseId ?? null,
    crewId: record.crewId ?? null,
    name: record.courseName ?? null,
    startTime: record.startTime,
    averagePace: record.averagePace,
    averageHeartRate: record.averageHeartRate ?? null,
    distance: record.distance,
    cadence: record.cadence ?? 0,
    elapsedTime: record.elapsedTime,
    altitudeChange: record.altitudeChange ?? null,
    calories: record.calories,
    gpsData: record.gpsData ?? 'LINESTRING EMPTY',
    memo: record.memo ?? null,
  });
  return { ...record, id: Date.now() };
}

export async function deleteRecord(id: number): Promise<void> {
  await client.delete(`/api/records/${id}`);
}
