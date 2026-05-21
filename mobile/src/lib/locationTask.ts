import AsyncStorage from '@react-native-async-storage/async-storage';
import * as TaskManager from 'expo-task-manager';

export const LOCATION_TASK = 'bg-run-location';
export const GPS_BUFFER_KEY = 'run_gps_buffer';

export interface GpsPoint {
  latitude: number;
  longitude: number;
  timestamp: string;
}

TaskManager.defineTask(LOCATION_TASK, async ({ data, error }: TaskManager.TaskManagerTaskBody) => {
  if (error) return;
  const { locations } = data as {
    locations: { coords: { latitude: number; longitude: number }; timestamp: number }[];
  };
  if (!locations?.length) return;
  try {
    const existing = await AsyncStorage.getItem(GPS_BUFFER_KEY);
    const buffer: GpsPoint[] = existing ? (JSON.parse(existing) as GpsPoint[]) : [];
    const newPoints: GpsPoint[] = locations.map((loc) => ({
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      timestamp: new Date(loc.timestamp).toISOString().slice(0, 19),
    }));
    await AsyncStorage.setItem(GPS_BUFFER_KEY, JSON.stringify([...buffer, ...newPoints]));
  } catch { /* storage 오류 무시 */ }
});
