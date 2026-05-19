import { mockRunRecords as mockRecords } from '../data/mockData';
import type { RunRecord } from '../types';

export async function getRecords(): Promise<RunRecord[]> {
  // TODO: replace with real API call
  // const { data } = await client.get<RunRecord[]>('/records');
  // return data;
  return mockRecords;
}

export async function getRecordById(id: number): Promise<RunRecord | undefined> {
  // TODO: replace with real API call
  // const { data } = await client.get<RunRecord>(`/records/${id}`);
  // return data;
  return mockRecords.find((r) => r.id === id);
}

export async function saveRecord(record: Omit<RunRecord, 'id'>): Promise<RunRecord> {
  // TODO: replace with real API call
  // const { data } = await client.post<RunRecord>('/records', record);
  // return data;

  const newRecord: RunRecord = { ...record, id: Date.now() };
  mockRecords.push(newRecord);
  return newRecord;
}

export async function deleteRecord(id: number): Promise<void> {
  // TODO: replace with real API call
  // await client.delete(`/records/${id}`);
  const idx = mockRecords.findIndex((r) => r.id === id);
  if (idx !== -1) mockRecords.splice(idx, 1);
}
