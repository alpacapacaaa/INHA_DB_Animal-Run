import client from './client';
import { getStoredUserId } from './auth';
import type { Course } from '../types';

interface CourseFindResponse {
  id: number;
  name: string;
  gpsData: unknown;
  shape: string;
  region: string;
  runCount: number;
  distance: number;
  likes: number;
  gradeByUser: number;
}

interface CourseDetailResponse {
  gpsData: unknown;
  distance: number;
  difficulty: number;
  description: string;
  gradeByOfficial: number;
  gradeByUser: number;
}

export interface CourseReview {
  reviewId: number;
  userId: string;
  grade: number;
  content: string | null;
  reviewedDate: string;
}

interface PagedResponse<T> {
  content: T[];
  number: number;
  totalPages: number;
}

export interface CourseDetailData extends Partial<Course> {
  description: string;
  difficulty: number;
  gradeByOfficial: number;
}

function parseGpsData(raw: unknown): { latitude: number; longitude: number }[] {
  if (!raw) return [];
  try {
    // GeoJSON LineString: { type: "LineString", coordinates: [[lng, lat], ...] }
    if (typeof raw === 'object' && raw !== null) {
      const geo = raw as { type?: string; coordinates?: number[][] };
      if (geo.type === 'LineString' && Array.isArray(geo.coordinates)) {
        return geo.coordinates.map(([lng, lat]) => ({ longitude: lng, latitude: lat }));
      }
    }
    // WKT: "LINESTRING(lng lat, lng lat, ...)"
    if (typeof raw === 'string' && raw.startsWith('LINESTRING')) {
      const inner = raw.replace(/LINESTRING\s*\(/, '').replace(')', '');
      return inner.split(',').map((pair) => {
        const [lng, lat] = pair.trim().split(/\s+/).map(Number);
        return { longitude: lng, latitude: lat };
      });
    }
  } catch {
    // fall through to empty
  }
  return [];
}

function mapCourse(raw: CourseFindResponse): Course {
  return {
    id: raw.id,
    name: raw.name ?? '',
    shape: raw.shape ?? '',
    region: raw.region ?? '',
    district: '',
    distance: raw.distance ?? 0,
    difficulty: 0,
    isOfficial: false,
    likes: raw.likes ?? 0,
    shares: 0,
    runCount: raw.runCount ?? 0,
    description: '',
    gradeByOfficial: 0,
    gradeByUser: raw.gradeByUser ?? 0,
    nearbyDistanceKm: 0,
    minLikesForRecommend: 50,
    cautions: [],
    coverColor: '#F2F2F7',
    routeCoordinates: parseGpsData(raw.gpsData),
  };
}

export interface CourseListParams {
  region?: string;
  shape?: string;
  name?: string;
  difficulty?: number;
  distance?: number;
  sort?: 'likes' | 'distance' | 'runCount' | 'latest';
  page?: number;
  size?: number;
}

export async function fetchCourses(params?: CourseListParams): Promise<Course[]> {
  const { data } = await client.get<PagedResponse<CourseFindResponse>>('/api/courses', { params });
  return (data.content ?? []).map(mapCourse);
}

export async function getCourseDetail(id: number): Promise<CourseDetailData> {
  const { data } = await client.get<CourseDetailResponse>(`/api/courses/${id}`);
  return {
    distance: data.distance,
    difficulty: data.difficulty,
    description: data.description ?? '',
    gradeByOfficial: data.gradeByOfficial ?? 0,
    gradeByUser: data.gradeByUser ?? 0,
    routeCoordinates: parseGpsData(data.gpsData),
  };
}

export async function createCourse(req: {
  recordId: number;
  name: string;
  shape: string;
  description: string;
  difficulty: number;
}): Promise<void> {
  const userId = await getStoredUserId();
  await client.post('/api/courses', {
    userId,
    recordId: req.recordId,
    name: req.name,
    shape: req.shape,
    description: req.description,
    difficulty: req.difficulty,
  });
}

export async function deleteCourse(courseId: number): Promise<void> {
  await client.delete(`/api/courses/${courseId}`);
}

export async function likeCourse(courseId: number): Promise<void> {
  const userId = await getStoredUserId();
  await client.post('/api/course-likes', {
    userId,
    courseId,
    likedDate: new Date().toISOString().split('T')[0],
  });
}

export async function unlikeCourse(courseId: number): Promise<void> {
  const userId = await getStoredUserId();
  await client.delete('/api/course-likes', {
    data: { userId, courseId, likedDate: new Date().toISOString().split('T')[0] },
  });
}

export async function getReviews(courseId: number, page = 0, size = 10): Promise<CourseReview[]> {
  const { data } = await client.get<PagedResponse<CourseReview>>(`/api/course-reviews/${courseId}`, {
    params: { page, size },
  });
  return data.content ?? [];
}

export async function createReview(courseId: number, req: { grade: number; content?: string }): Promise<void> {
  const userId = await getStoredUserId();
  await client.post('/api/course-reviews', {
    userId,
    courseId,
    grade: req.grade,
    content: req.content ?? '',
  });
}

export async function updateReview(reviewId: number, req: { grade: number; content?: string }): Promise<void> {
  const userId = await getStoredUserId();
  await client.patch(`/api/course-reviews/${reviewId}`, {
    userId,
    grade: req.grade,
    content: req.content ?? '',
  });
}

export async function deleteReview(reviewId: number): Promise<void> {
  const userId = await getStoredUserId();
  await client.delete(`/api/course-reviews/${reviewId}`, { params: { userId } });
}

export async function reportCourse(courseId: number, reason: string): Promise<void> {
  void courseId;
  void reason;
}
