import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, StyleSheet, Text, TouchableOpacity, Vibration, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { saveRecord } from '../api/records';
import { colors } from '../theme';
import { difficultyLabel, formatDistance, formatPaceSeconds } from '../lib/format';
import { GPS_BUFFER_KEY, GpsPoint, LOCATION_TASK } from '../lib/locationTask';
import type { RunRecord } from '../types';
import type { RunStackScreenProps } from '../navigation/types';

type Props = RunStackScreenProps<'RunTracker'>;
type RunState = 'ready' | 'running' | 'paused';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function interpolateElapsed(
  log: { cumDistKm: number; elapsedSec: number }[],
  targetKm: number,
): number {
  if (targetKm <= 0) return log[0]?.elapsedSec ?? 0;
  for (let i = 1; i < log.length; i++) {
    if (log[i].cumDistKm >= targetKm) {
      const prev = log[i - 1];
      const curr = log[i];
      const t = (targetKm - prev.cumDistKm) / (curr.cumDistKm - prev.cumDistKm);
      return prev.elapsedSec + t * (curr.elapsedSec - prev.elapsedSec);
    }
  }
  return log[log.length - 1]?.elapsedSec ?? 0;
}

function calcQuarterSegmentPaces(
  log: { cumDistKm: number; elapsedSec: number }[],
  totalKm: number,
): number[] {
  if (log.length < 2 || totalKm <= 0) return [];
  const quarter = totalKm / 4;
  return [0, 1, 2, 3].map((i) => {
    const startTime = interpolateElapsed(log, i * quarter);
    const endTime = interpolateElapsed(log, (i + 1) * quarter);
    const duration = endTime - startTime;
    return duration > 0 ? Math.round(duration / quarter) : 0;
  });
}

export default function RunScreen({ route, navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { course } = route.params ?? {};

  const [runState, setRunState] = useState<RunState>('ready');
  const [elapsedTime, setElapsedTime] = useState(0);
  const [distance, setDistance] = useState(0);
  const [currentPace, setCurrentPace] = useState(0);
  const [hasForegroundPermission, setHasForegroundPermission] = useState(false);
  const [gpsLabel, setGpsLabel] = useState('GPS 미연결');

  const defaultCoord = course?.routeCoordinates[0] ?? { latitude: 37.5273, longitude: 126.9327 };
  const [currentCoord, setCurrentCoord] = useState(defaultCoord);
  const [trailCoords, setTrailCoords] = useState<{ latitude: number; longitude: number }[]>([]);
  const [offRoute, setOffRoute] = useState(false);
  const { height: screenHeight } = useWindowDimensions();
  const mapRef = useRef<MapView | null>(null);
  const sheetHeightRef = useRef(0);
  const offRouteRef = useRef(false);
  const gpsTrailRef = useRef<{ latitude: number; longitude: number; timestamp: string }[]>([]);
  const distanceRef = useRef(0);
  const elapsedRef = useRef(0);
  const prevCoordRef = useRef<{ latitude: number; longitude: number } | null>(null);
  const distanceLogRef = useRef<{ cumDistKm: number; elapsedSec: number }[]>([]);
  // sheet를 제외한 가시 영역 중앙으로 지도 이동
  const animateToUser = useCallback((coord: { latitude: number; longitude: number }) => {
    const LAT_DELTA = 0.014;
    const latOffset = sheetHeightRef.current > 0
      ? (sheetHeightRef.current / 2) * (LAT_DELTA / screenHeight)
      : 0;
    mapRef.current?.animateToRegion({
      latitude: coord.latitude - latOffset,
      longitude: coord.longitude,
      latitudeDelta: LAT_DELTA,
      longitudeDelta: 0.014,
    }, 600);
  }, [screenHeight]);

  // unmount 시 백그라운드 태스크 정리
  useEffect(() => {
    return () => {
      Location.stopLocationUpdatesAsync(LOCATION_TASK).catch(() => {});
    };
  }, []);

  // 마운트 시 이미 허가된 권한이 있으면 즉시 현재 위치로 이동
  useEffect(() => {
    void (async () => {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') return;
      setHasForegroundPermission(true);
      try {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const coord = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        setCurrentCoord(coord);
        setGpsLabel('GPS 연결됨');
        animateToUser(coord);
      } catch { /* 위치 불러오기 실패 시 기본값 유지 */ }
    })();
  }, [animateToUser]);

  // 벽시계 기반 경과 시간 (백그라운드 복귀 후에도 정확)
  const startTimestampRef = useRef(0);
  const pauseAccumRef = useRef(0);
  const pauseStartRef = useRef(0);
  const lastBgPointTsRef = useRef('');

  // 타이머 (벽시계 기반 — 백그라운드 복귀 후에도 경과 시간 정확)
  useEffect(() => {
    if (runState !== 'running') return;
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTimestampRef.current - pauseAccumRef.current) / 1000);
      elapsedRef.current = elapsed;
      setElapsedTime(elapsed);
      const d = distanceRef.current;
      setDistance(d);
      if (d > 0) setCurrentPace((elapsed / 60) / d);
    }, 1000);
    return () => clearInterval(interval);
  }, [runState]);

  // 백그라운드에서 쌓인 GPS 포인트를 포그라운드 복귀 시 처리
  const flushGpsBuffer = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(GPS_BUFFER_KEY);
      if (!raw) return;
      await AsyncStorage.removeItem(GPS_BUFFER_KEY);
      const points = JSON.parse(raw) as GpsPoint[];
      const lastTs = lastBgPointTsRef.current;
      const newPoints = lastTs ? points.filter((p) => p.timestamp > lastTs) : points;
      if (!newPoints.length) return;
      for (const pt of newPoints) {
        const coord = { latitude: pt.latitude, longitude: pt.longitude };
        gpsTrailRef.current.push({ ...coord, timestamp: pt.timestamp });
        const prev = prevCoordRef.current;
        if (prev) {
          const delta = haversineKm(prev.latitude, prev.longitude, coord.latitude, coord.longitude);
          if (delta > 0.003) {
            distanceRef.current += delta;
            distanceLogRef.current.push({ cumDistKm: distanceRef.current, elapsedSec: elapsedRef.current });
          }
        }
        prevCoordRef.current = coord;
      }
      lastBgPointTsRef.current = newPoints[newPoints.length - 1].timestamp;
      setTrailCoords((prev) => [
        ...prev,
        ...newPoints.map((p) => ({ latitude: p.latitude, longitude: p.longitude })),
      ]);
      const last = newPoints[newPoints.length - 1];
      setCurrentCoord({ latitude: last.latitude, longitude: last.longitude });
    } catch { /* 버퍼 없으면 무시 */ }
  }, []);

  // 포그라운드 복귀 감지
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && runState === 'running') void flushGpsBuffer();
    });
    return () => sub.remove();
  }, [runState, flushGpsBuffer]);

  // 위치 추적 (포그라운드 실시간 + 백그라운드 태스크 병행)
  useEffect(() => {
    if (!hasForegroundPermission || runState !== 'running') return;
    let sub: Location.LocationSubscription | undefined;
    let alive = true;

    // 백그라운드 태스크 시작 (앱 백그라운드 진입 시에도 GPS 수집)
    Location.startLocationUpdatesAsync(LOCATION_TASK, {
      accuracy: Location.Accuracy.High,
      timeInterval: 3000,
      distanceInterval: 5,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: '달리기 기록 중',
        notificationBody: '백그라운드에서 GPS 경로를 기록하고 있어요.',
        notificationColor: '#22C55E',
      },
    }).catch(() => { /* 백그라운드 권한 없으면 무시 */ });

    // 포그라운드 실시간 구독 (맵 업데이트 / 거리 계산)
    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, timeInterval: 2000, distanceInterval: 3 },
      (pos) => {
        if (!alive) return;
        const coord = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        setCurrentCoord(coord);
        const ts = new Date().toISOString().slice(0, 19);
        gpsTrailRef.current.push({ ...coord, timestamp: ts });
        lastBgPointTsRef.current = ts;
        const prev = prevCoordRef.current;
        if (prev) {
          const delta = haversineKm(prev.latitude, prev.longitude, coord.latitude, coord.longitude);
          if (delta > 0.003) {
            distanceRef.current += delta;
            distanceLogRef.current.push({ cumDistKm: distanceRef.current, elapsedSec: elapsedRef.current });
          }
        }
        prevCoordRef.current = coord;
        setTrailCoords((prev) => [...prev, coord]);
        if (course?.routeCoordinates.length) {
          const minDist = course.routeCoordinates.reduce((min, c) => {
            const d = haversineKm(coord.latitude, coord.longitude, c.latitude, c.longitude);
            return d < min ? d : min;
          }, Infinity);
          const isOff = minDist > 0.06;
          if (isOff && !offRouteRef.current) Vibration.vibrate(300);
          offRouteRef.current = isOff;
          setOffRoute(isOff);
        }
        setGpsLabel('GPS 연결됨');
        animateToUser(coord);
      },
    ).then((s) => { sub = s; }).catch(() => setGpsLabel('GPS 오류'));

    return () => {
      alive = false;
      sub?.remove();
    };
  }, [hasForegroundPermission, runState, course?.routeCoordinates, animateToUser]);

  const formatTime = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
  };

  const requestPermission = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') { setGpsLabel('권한 거부됨'); return; }
    setHasForegroundPermission(true);
    await Location.requestBackgroundPermissionsAsync().catch(() => { /* 거부 시 포그라운드만 사용 */ });
    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const coord = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      setCurrentCoord(coord);
      setGpsLabel('GPS 연결됨');
      animateToUser(coord);
    } catch { setGpsLabel('위치 불러오기 실패'); }
  };

  const handleStart = async () => {
    if (!hasForegroundPermission) await requestPermission();
    await AsyncStorage.removeItem(GPS_BUFFER_KEY).catch(() => {});
    gpsTrailRef.current = [];
    distanceRef.current = 0;
    elapsedRef.current = 0;
    prevCoordRef.current = null;
    distanceLogRef.current = [];
    lastBgPointTsRef.current = '';
    startTimestampRef.current = Date.now();
    pauseAccumRef.current = 0;
    pauseStartRef.current = 0;
    setTrailCoords([]);
    setOffRoute(false);
    offRouteRef.current = false;
    setDistance(0);
    setElapsedTime(0);
    setCurrentPace(0);
    setRunState('running');
    setGpsLabel('GPS 추적 중');
  };

  const handleTogglePause = () => {
    setRunState((s) => {
      if (s === 'running') {
        pauseStartRef.current = Date.now();
        return 'paused';
      }
      pauseAccumRef.current += Date.now() - pauseStartRef.current;
      return 'running';
    });
  };

  const handleComplete = () => {
    Alert.alert('기록 완료', '지금까지의 기록을 저장할까요?', [
      { text: '계속 달리기', style: 'cancel' },
      {
        text: '저장',
        onPress: async () => {
          await Location.stopLocationUpdatesAsync(LOCATION_TASK).catch(() => {});
          await flushGpsBuffer();
          const finalDist = distanceRef.current;
          const finalElapsed = elapsedRef.current;
          const now = new Date();
          const isoStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
          const avgPaceSec = finalDist > 0 ? Math.round(finalElapsed / finalDist) : 329;
          const cal = Math.round(finalDist * 67);
          const trail = gpsTrailRef.current;
          if (trail.length < 2) {
            const ts = new Date().toISOString().slice(0, 19);
            trail.push(
              { latitude: currentCoord.latitude, longitude: currentCoord.longitude, timestamp: isoStr },
              { latitude: currentCoord.latitude, longitude: currentCoord.longitude, timestamp: ts },
            );
          }
          const segmentPaces = calcQuarterSegmentPaces(distanceLogRef.current, finalDist);
          const record = {
            courseId: course?.id,
            courseName: course?.name ?? '자유 달리기',
            startTime: isoStr,
            distance: Number(finalDist.toFixed(2)),
            elapsedTime: finalElapsed,
            averagePace: avgPaceSec,
            fastestPace: segmentPaces.length > 0 ? Math.min(...segmentPaces) : Math.round(avgPaceSec * 0.92),
            calories: cal,
            district: course?.district ?? '출발지 자동 기록',
            gpsData: trail,
            segmentPaces: segmentPaces.length > 0 ? segmentPaces : undefined,
          };
          let saved: RunRecord = { ...record, id: Date.now() };
          try {
            saved = await saveRecord(record);
          } catch (e: unknown) {
            const msg = (e as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message
              ?? (e as { message?: string })?.message
              ?? '저장 실패';
            console.error('[saveRecord 실패]', msg, e);
            Alert.alert('저장 실패', msg);
          }
          navigation.replace('RunComplete', { record: saved, course });
        },
      },
    ]);
  };

  const calories = Math.round(distance * 67);
  const courseProgress = course ? Math.min(distance / course.distance, 1) : 0;
  const distToStart = hasForegroundPermission && course?.routeCoordinates.length
    ? haversineKm(currentCoord.latitude, currentCoord.longitude, course.routeCoordinates[0].latitude, course.routeCoordinates[0].longitude)
    : null;

  return (
    <View style={styles.container}>
      {/* 지도 */}
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        initialRegion={{ ...currentCoord, latitudeDelta: 0.018, longitudeDelta: 0.018 }}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {course?.routeCoordinates?.length ? (
          <>
            <Polyline
              coordinates={course.routeCoordinates}
              strokeColor={course.isOfficial ? 'rgba(0,122,255,0.45)' : 'rgba(52,211,153,0.4)'}
              strokeWidth={5}
              lineCap="round"
              lineJoin="round"
            />
            <Marker coordinate={course.routeCoordinates[0]} pinColor={colors.accent} />
          </>
        ) : null}
        {trailCoords.length > 1 && (
          <Polyline
            coordinates={trailCoords}
            strokeColor={colors.accent}
            strokeWidth={4}
            lineCap="round"
            lineJoin="round"
          />
        )}
      </MapView>

      {/* 상단 바 */}
      <View style={[styles.topBar, { top: insets.top + 12 }]}>
        <TouchableOpacity style={styles.topBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.topTitle}>
          <Text numberOfLines={1} style={styles.topTitleText}>
            {course?.name ?? '자유 달리기'}
          </Text>
        </View>

        <TouchableOpacity style={styles.topBtn} onPress={requestPermission}>
          <Ionicons
            name="locate"
            size={20}
            color={hasForegroundPermission ? colors.accent : colors.subtext}
          />
        </TouchableOpacity>
      </View>

      {/* GPS 뱃지 (달리는 중) */}
      {runState === 'running' && (
        <View style={[styles.gpsBadge, { top: insets.top + 70 }]}>
          <View style={styles.gpsDot} />
          <Text style={styles.gpsBadgeText}>{gpsLabel}</Text>
        </View>
      )}

      {/* 경로 이탈 경고 */}
      {offRoute && runState === 'running' && course && (
        <View style={[styles.offRouteBadge, { top: insets.top + 112 }]}>
          <Ionicons name="warning-outline" size={14} color="#FF9500" />
          <Text style={styles.offRouteBadgeText}>경로에서 벗어났어요</Text>
        </View>
      )}

      {/* 하단 시트 */}
      <View
        style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}
        onLayout={(e) => { sheetHeightRef.current = e.nativeEvent.layout.height; }}
      >
        <View style={styles.handle} />

        {runState === 'ready' ? (
          /* ── 시작 전 ── */
          <>
            <Text style={styles.eyebrow}>달리기 준비</Text>

            {course ? (
              <View style={styles.courseCard}>
                <View style={styles.courseCardBody}>
                  <Text style={styles.courseCardName} numberOfLines={1}>{course.name}</Text>
                  <Text style={styles.courseCardMeta}>
                    {course.distance}km · {difficultyLabel(course.difficulty)} · {course.district}
                  </Text>
                </View>
                <View style={[styles.courseTypePill, course.isOfficial ? styles.officialPill : styles.userPill]}>
                  <Text style={[styles.courseTypePillText, course.isOfficial ? styles.officialPillText : styles.userPillText]}>
                    {course.isOfficial ? '공식' : '사용자'}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.freeRunCard}>
                <Ionicons name="navigate-outline" size={22} color={colors.subtext} />
                <View>
                  <Text style={styles.freeRunTitle}>자유 달리기</Text>
                  <Text style={styles.freeRunSub}>GPS로 경로를 자동 기록해요</Text>
                </View>
              </View>
            )}

            {distToStart !== null && (
              <View style={styles.distToStartRow}>
                <Ionicons name="walk-outline" size={14} color={colors.accentDeep} />
                <Text style={styles.distToStartText}>
                  시작점까지{' '}
                  <Text style={styles.distToStartValue}>
                    {distToStart < 1 ? `${Math.round(distToStart * 1000)}m` : `${distToStart.toFixed(1)}km`}
                  </Text>
                </Text>
              </View>
            )}

            {!hasForegroundPermission && (
              <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission} activeOpacity={0.8}>
                <Ionicons name="location-outline" size={16} color={colors.accentDeep} />
                <Text style={styles.permissionBtnText}>GPS 위치 권한 허용하기</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.startBtn} onPress={handleStart} activeOpacity={0.88}>
              <Ionicons name="play" size={20} color={colors.card} />
              <Text style={styles.startBtnText}>러닝 시작</Text>
            </TouchableOpacity>
          </>
        ) : (
          /* ── 달리는 중 / 일시정지 ── */
          <>
            <View style={styles.runHeader}>
              <View style={styles.runStatusRow}>
                <View style={[styles.statusDot, runState === 'paused' && styles.statusDotPaused]} />
                <Text style={styles.runStatusText}>
                  {runState === 'paused' ? '일시 정지' : '기록 중'}
                </Text>
              </View>
              <Text style={styles.gpsStatus}>{gpsLabel}</Text>
            </View>

            <Text style={styles.bigDistance}>{formatDistance(distance)}</Text>
            <Text style={styles.bigDistanceUnit}>킬로미터</Text>

            <View style={styles.metricsRow}>
              <View style={styles.metric}>
                <Text style={styles.metricValue}>{formatTime(elapsedTime)}</Text>
                <Text style={styles.metricLabel}>경과 시간</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metric}>
                <Text style={styles.metricValue}>{formatPaceSeconds(Math.round(currentPace * 60))}</Text>
                <Text style={styles.metricLabel}>현재 페이스</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metric}>
                <Text style={styles.metricValue}>{calories}</Text>
                <Text style={styles.metricLabel}>kcal</Text>
              </View>
            </View>

            {course && (
              <View style={styles.progressSection}>
                <View style={styles.progressLabelRow}>
                  <Text style={styles.progressLabel}>코스 진행률</Text>
                  <Text style={styles.progressValue}>
                    {formatDistance(distance)} / {course.distance}km
                  </Text>
                </View>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${courseProgress * 100}%` }]} />
                </View>
              </View>
            )}

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.pauseBtn, runState === 'paused' && styles.resumeBtn]}
                onPress={handleTogglePause}
                activeOpacity={0.85}
              >
                <Ionicons
                  name={runState === 'paused' ? 'play' : 'pause'}
                  size={20}
                  color={runState === 'paused' ? colors.primary : colors.text}
                />
                <Text style={[styles.pauseBtnText, runState === 'paused' && styles.resumeBtnText]}>
                  {runState === 'paused' ? '다시 시작' : '일시 정지'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.completeBtn} onPress={handleComplete} activeOpacity={0.85}>
                <Ionicons name="checkmark" size={20} color={colors.card} />
                <Text style={styles.completeBtnText}>기록 완료</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // 상단 바
  topBar: { position: 'absolute', left: 16, right: 16, zIndex: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  topBtn: { width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  topTitle: { flex: 1, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.92)', paddingHorizontal: 14, paddingVertical: 11 },
  topTitleText: { fontSize: 14, fontWeight: '800', color: colors.text, textAlign: 'center' },

  // GPS 뱃지
  gpsBadge: { position: 'absolute', left: 16, zIndex: 10, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.92)', paddingHorizontal: 12, paddingVertical: 8 },
  gpsDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
  gpsBadgeText: { fontSize: 12, fontWeight: '700', color: colors.text },
  offRouteBadge: { position: 'absolute', left: 16, zIndex: 10, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, backgroundColor: 'rgba(255,249,235,0.96)', borderWidth: 1, borderColor: '#FFCC00', paddingHorizontal: 12, paddingVertical: 8 },
  offRouteBadgeText: { fontSize: 12, fontWeight: '700', color: '#CC8800' },

  // 시트
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 22, paddingTop: 6 },
  handle: { width: 40, height: 5, borderRadius: 999, backgroundColor: colors.line, alignSelf: 'center', marginBottom: 10 },

  // 시작 전
  eyebrow: { fontSize: 13, fontWeight: '800', color: colors.subtext, marginBottom: 8, letterSpacing: 0.3 },
  courseCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.mutedCard, borderRadius: 16, padding: 14, marginBottom: 8 },
  courseCardBody: { flex: 1, gap: 4 },
  courseCardName: { fontSize: 16, fontWeight: '800', color: colors.text },
  courseCardMeta: { fontSize: 13, color: colors.subtext, fontWeight: '500' },
  courseTypePill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  officialPill: { backgroundColor: '#DBEAFE' },
  userPill: { backgroundColor: '#F3F4F6' },
  courseTypePillText: { fontSize: 12, fontWeight: '700' },
  officialPillText: { color: '#1D4ED8' },
  userPillText: { color: '#6B7280' },
  freeRunCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.mutedCard, borderRadius: 16, padding: 14, marginBottom: 8 },
  freeRunTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  freeRunSub: { fontSize: 12, color: colors.subtext, marginTop: 2 },
  distToStartRow: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#E8F7ED', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, marginBottom: 10 },
  distToStartText: { fontSize: 13, fontWeight: '600', color: colors.accentDeep },
  distToStartValue: { fontWeight: '900' },
  permissionBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#E8F5EC', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 12 },
  permissionBtnText: { fontSize: 14, fontWeight: '700', color: colors.accentDeep },
  startBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 17, backgroundColor: colors.primary, paddingVertical: 13 },
  startBtnText: { fontSize: 14, fontWeight: '900', color: colors.card },

  // 달리는 중
  runHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  runStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
  statusDotPaused: { backgroundColor: '#FF9500' },
  runStatusText: { fontSize: 13, fontWeight: '800', color: colors.subtext },
  gpsStatus: { fontSize: 12, fontWeight: '600', color: colors.accentDeep },
  bigDistance: { fontSize: 46, fontWeight: '900', letterSpacing: -3, color: colors.text, lineHeight: 52 },
  bigDistanceUnit: { fontSize: 12, fontWeight: '600', color: colors.subtext, marginBottom: 8 },
  metricsRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: 9, marginBottom: 9 },
  metric: { flex: 1, alignItems: 'center', gap: 3 },
  metricValue: { fontSize: 17, fontWeight: '900', color: colors.text },
  metricLabel: { fontSize: 11, fontWeight: '600', color: colors.subtext },
  metricDivider: { width: StyleSheet.hairlineWidth, height: 32, backgroundColor: colors.line },
  progressSection: { gap: 8, marginBottom: 16 },
  progressLabelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { fontSize: 12, fontWeight: '700', color: colors.subtext },
  progressValue: { fontSize: 12, fontWeight: '700', color: colors.text },
  progressTrack: { height: 6, borderRadius: 999, backgroundColor: colors.mutedCard, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 999, backgroundColor: colors.accent },
  actionRow: { flexDirection: 'row', gap: 10 },
  pauseBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 17, backgroundColor: '#F0F1F3', paddingVertical: 11 },
  resumeBtn: { backgroundColor: colors.accent },
  pauseBtnText: { fontSize: 13, fontWeight: '900', color: colors.text },
  resumeBtnText: { color: colors.primary },
  completeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 17, backgroundColor: colors.primary, paddingVertical: 11 },
  completeBtnText: { fontSize: 13, fontWeight: '900', color: colors.card },
});
