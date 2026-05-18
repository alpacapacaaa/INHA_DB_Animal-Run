import { mockCourses, getCourseById as getMockCourseById } from '../data/mockData';
import type { Course } from '../types';

interface CourseListParams {
  district?: string;
  difficulty?: number;
  sortBy?: 'likes' | 'distance' | 'runCount';
  page?: number;
  limit?: number;
}

interface CourseCreateRequest {
  name: string;
  shape: string;
  region: string;
  district: string;
  distance: number;
  difficulty: number;
  description: string;
  cautions: string[];
  recordId: number;
}

interface ReviewRequest {
  grade: number;
  content?: string;
}

export async function fetchCourses(params?: CourseListParams): Promise<Course[]> {
  // TODO: replace with real API call
  // const { data } = await client.get<Course[]>('/courses', { params });
  // return data;

  void params;
  return mockCourses;
}

export async function getCourseById(id: number): Promise<Course | undefined> {
  // TODO: replace with real API call
  // const { data } = await client.get<Course>(`/courses/${id}`);
  // return data;

  return getMockCourseById(id);
}

export async function createCourse(req: CourseCreateRequest): Promise<Course> {
  // TODO: replace with real API call
  // const { data } = await client.post<Course>('/courses', req);
  // return data;

  const newCourse: Course = {
    ...req,
    id: Date.now(),
    isOfficial: false,
    likes: 0,
    shares: 0,
    runCount: 1,
    gradeByOfficial: 0,
    gradeByUser: 0,
    nearbyDistanceKm: 0,
    minLikesForRecommend: 50,
    coverColor: '#F2F2F7',
    routeCoordinates: [],
  };
  mockCourses.push(newCourse);
  return newCourse;
}

export async function createReview(courseId: number, req: ReviewRequest): Promise<void> {
  // TODO: replace with real API call
  // await client.post(`/api/courses/${courseId}/review`, req);
  const course = getMockCourseById(courseId);
  if (course) course.gradeByUser = req.grade;
}

export async function updateReview(courseId: number, req: ReviewRequest): Promise<void> {
  // TODO: replace with real API call
  // await client.patch(`/api/courses/${courseId}/review`, req);
  const course = getMockCourseById(courseId);
  if (course) course.gradeByUser = req.grade;
}

export async function deleteReview(courseId: number): Promise<void> {
  // TODO: replace with real API call
  // await client.delete(`/api/courses/${courseId}/review`);
  const course = getMockCourseById(courseId);
  if (course) course.gradeByUser = 0;
}

export async function reportCourse(courseId: number, reason: string): Promise<void> {
  // TODO: replace with real API call
  // await client.post(`/courses/${courseId}/report`, { reason });
  void courseId;
  void reason;
}

export async function likeCourse(courseId: number): Promise<void> {
  // TODO: replace with real API call
  // await client.post(`/courses/${courseId}/like`);
  const course = getMockCourseById(courseId);
  if (course) course.likes += 1;
}
