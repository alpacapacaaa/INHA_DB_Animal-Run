export function formatDistance(distance: number) {
  return distance.toFixed(2);
}

export function formatPaceSeconds(totalSeconds: number) {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '--';
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}'${seconds}"`;
}

export function formatDuration(seconds: number) {
  const totalMinutes = Math.floor(seconds / 60);
  const remainSeconds = seconds % 60;
  const hours = Math.floor(totalMinutes / 60);
  const remainMinutes = totalMinutes % 60;

  if (hours > 0) {
    return `${hours}시간 ${remainMinutes}분 ${remainSeconds}초`;
  }

  return `${totalMinutes}분 ${remainSeconds}초`;
}

export function difficultyLabel(difficulty: number) {
  if (difficulty <= 1) return '매우 쉬움';
  if (difficulty <= 2) return '쉬움';
  if (difficulty <= 3) return '보통';
  if (difficulty <= 4) return '어려움';
  return '매우 어려움';
}

export function parseRecordDateTime(startTime: string): { date: string; time: string } {
  const [datePart, timePart] = startTime.split('T');
  return { date: datePart ?? '', time: timePart?.slice(0, 5) ?? '' };
}
