import client from './client';
import type { RunningShoe } from '../types';

interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}

interface ShoeItem {
  shoeId: number;
  shoeName: string;
  brand: string;
  totalDistance: number;
  goalDistance: number;
}

interface ShoeListResponse {
  shoes: ShoeItem[];
}

function mapShoe(item: ShoeItem): RunningShoe {
  return {
    id: item.shoeId,
    shoeName: item.shoeName,
    brand: item.brand,
    totalDistance: item.totalDistance,
    goalDistance: item.goalDistance,
  };
}

export async function getShoes(): Promise<RunningShoe[]> {
  const { data } = await client.get<ApiResponse<ShoeListResponse>>('/api/shoes');
  return (data.data.shoes ?? []).map(mapShoe);
}

export async function addShoe(req: { shoeName: string; brand: string; goalDistance: number }): Promise<void> {
  await client.post('/api/shoes', req);
}

export async function addShoeDistance(shoeId: number, distance: number): Promise<void> {
  await client.patch(`/api/shoes/${shoeId}/distance`, { distance });
}

export async function deleteShoe(shoeId: number): Promise<void> {
  await client.delete(`/api/shoes/${shoeId}`);
}
