import client from './client';
import type { RunRecord } from '../types';

interface BriefRecordResponse {
  id: number;
  name: string | null;
  startTime: string;
  distance: number;
  averagePace: number;
}

interface RecordDetailResponse {
  id: number;
  courseId: number | null;
  crewId: number | null;
  name: string | null;
  startTime: string;
  averagePace: number;
  distance: number;
  elapsedTime: number;
  runningShoes: string | null;
  calories: number;
  gpsData: { latitude: number; longitude: number }[] | null;
  region: string | null;
  segmentPaces: number[] | string | null;
  fastestPace: number | null;
  slowestPace: number | null;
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
    elapsedTime: 0,
    calories: 0,
  };
}

function mapDetailToRecord(r: RecordDetailResponse): RunRecord {
  return {
    id: r.id,
    courseId: r.courseId ?? undefined,
    crewId: r.crewId ?? undefined,
    courseName: r.name ?? undefined,
    startTime: r.startTime,
    averagePace: r.averagePace,
    distance: r.distance,
    elapsedTime: r.elapsedTime,
    calories: r.calories,
    gpsData: r.gpsData ?? undefined,
    region: r.region ?? undefined,
    segmentPaces: Array.isArray(r.segmentPaces)
      ? r.segmentPaces
      : (r.segmentPaces ? r.segmentPaces.split(/[[\]\s,]+/).filter(Boolean).map(Number) : undefined),
    fastestPace: r.fastestPace ?? undefined,
    slowestPace: r.slowestPace ?? undefined,
  };
}

export async function getRecords(page = 0, size = 10): Promise<{ records: RunRecord[]; totalPages: number }> {
  const { data } = await client.get<PagedResponse<BriefRecordResponse>>('/api/records', {
    params: { page, size },
  });
  return {
    records: (data.content ?? []).map(mapBriefToRecord),
    totalPages: data.totalPages,
  };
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
  const gpsData = (record.gpsData ?? []).map((pt) => ({
    latitude: pt.latitude,
    longitude: pt.longitude,
    timestamp: pt.timestamp ?? new Date().toISOString().slice(0, 19),
  }));
  const { data } = await client.post<{ recordId: number }>('/api/records', {
    courseId: record.courseId ?? null,
    crewId: record.crewId ?? null,
    name: record.courseName ?? null,
    startTime: record.startTime,
    averagePace: record.averagePace,
    averageHeartRate: null,
    distance: record.distance,
    elapsedTime: record.elapsedTime,
    runningShoes: null,
    calories: record.calories,
    gpsData,
  });
  return { ...record, id: data.recordId };
}

export async function deleteRecord(id: number): Promise<void> {
  await client.delete(`/api/records/${id}`);
}
