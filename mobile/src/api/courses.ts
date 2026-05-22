import client from './client';
import type { Course } from '../types';

interface CourseFindResponse {
  id: number;
  name: string;
  gpsData: { latitude: number; longitude: number }[];
  region: string;
  distance: number;
  likes: number;
  distanceFromUser: number;
  isOfficial: boolean;
  runCount: number;
}

interface CourseDetailResponse {
  id: number;
  gpsData: { latitude: number; longitude: number }[];
  distance: number;
  description: string;
  isOfficial: boolean;
  name: string;
  region: string;
  distanceFromUser: number;
  likes: number;
  runCount: number;
  caution: string | null;
}

export interface CourseReview {
  reviewId: number;
  userId: string;
  gradeByUser: number;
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
  runCount: number;
  caution: string | null;
}

function mapCourse(raw: CourseFindResponse): Course {
  return {
    id: raw.id,
    name: raw.name ?? '',
    shape: '',
    region: raw.region ?? '',
    district: '',
    distance: raw.distance ?? 0,
    difficulty: 0,
    isOfficial: raw.isOfficial ?? false,
    likes: raw.likes ?? 0,
    shares: 0,
    runCount: raw.runCount ?? 0,
    description: '',
    gradeByOfficial: 0,
    gradeByUser: 0,
    nearbyDistanceKm: (raw.distanceFromUser ?? 0) / 1000,
    minLikesForRecommend: 50,
    cautions: [],
    coverColor: '#F2F2F7',
    routeCoordinates: raw.gpsData ?? [],
  };
}

export interface CourseListParams {
  region?: string;
  shape?: string;
  distance?: number;
  likesFilter?: number;
  sort?: 'likes' | 'distance';
  latitude?: number;
  longitude?: number;
  isOfficial?: boolean;
  page?: number;
  size?: number;
}

export async function fetchCourses(params?: CourseListParams): Promise<Course[]> {
  const { data } = await client.get<PagedResponse<CourseFindResponse>>('/api/courses', { params });
  return (data.content ?? []).map(mapCourse);
}

export async function getMyCourses(page = 0, size = 10): Promise<{ courses: Course[]; totalPages: number }> {
  const { data } = await client.get<PagedResponse<CourseFindResponse>>('/api/courses/my', {
    params: { page, size },
  });
  return {
    courses: (data.content ?? []).map(mapCourse),
    totalPages: data.totalPages ?? 0,
  };
}

export async function getCourseDetail(
  id: number,
  userLocation?: { latitude: number; longitude: number },
): Promise<CourseDetailData> {
  const { data } = await client.get<CourseDetailResponse>(`/api/courses/${id}`, {
    params: {
      latitude: userLocation?.latitude ?? 0,
      longitude: userLocation?.longitude ?? 0,
    },
  });
  return {
    id: data.id,
    name: data.name,
    distance: data.distance,
    description: data.description ?? '',
    isOfficial: data.isOfficial,
    region: data.region,
    likes: data.likes,
    runCount: data.runCount,
    caution: data.caution ?? null,
    routeCoordinates: data.gpsData ?? [],
  };
}

export async function createCourse(req: {
  recordId: number;
  name: string;
  shape: string;
  description: string;
  caution?: string;
  isOfficial?: boolean;
}): Promise<void> {
  await client.post('/api/courses', {
    recordId: req.recordId,
    name: req.name,
    shape: req.shape,
    description: req.description,
    caution: req.caution ?? null,
    isOfficial: req.isOfficial ?? false,
  });
}

export async function deleteCourse(courseId: number): Promise<void> {
  await client.delete(`/api/courses/${courseId}`);
}

export async function toggleCourseLike(courseId: number): Promise<void> {
  await client.post(`/api/course-likes/${courseId}`);
}

export async function getReviews(courseId: number, page = 0, size = 10): Promise<CourseReview[]> {
  const { data } = await client.get<PagedResponse<CourseReview>>(`/api/course-reviews/${courseId}`, {
    params: { page, size },
  });
  return data.content ?? [];
}

export async function createReview(courseId: number, req: { gradeByUser: number; content?: string }): Promise<void> {
  await client.post('/api/course-reviews', {
    courseId,
    gradeByUser: req.gradeByUser,
    content: req.content ?? '',
  });
}

export async function updateReview(reviewId: number, req: { gradeByUser: number; content?: string }): Promise<void> {
  await client.patch(`/api/course-reviews/${reviewId}`, {
    gradeByUser: req.gradeByUser,
    content: req.content ?? '',
  });
}

export async function deleteReview(reviewId: number): Promise<void> {
  await client.delete(`/api/course-reviews/${reviewId}`);
}

export async function reportCourse(courseId: number, reason: string): Promise<void> {
  void courseId;
  void reason;
}
