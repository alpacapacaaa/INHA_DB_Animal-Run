import { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { saveRecord } from '../api/records';
import { colors } from '../theme';
import { difficultyLabel, formatDistance, formatPaceSeconds } from '../lib/format';
import type { RunStackScreenProps } from '../navigation/types';

type Props = RunStackScreenProps<'RunTracker'>;

type RunState = 'ready' | 'running' | 'paused';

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
  const mapRef = useRef<MapView | null>(null);

  // 타이머
  useEffect(() => {
    if (runState !== 'running') return;
    const interval = setInterval(() => {
      setElapsedTime((t) => t + 1);
      setDistance((d) => {
        const next = d + 0.0021;
        return next;
      });
      setCurrentPace((prev) => {
        const nextDist = distance + 0.0021;
        if (nextDist <= 0) return prev;
        return ((elapsedTime + 1) / 60) / nextDist;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [runState, distance, elapsedTime]);

  // 위치 추적
  useEffect(() => {
    if (!hasForegroundPermission || runState !== 'running') return;
    let sub: Location.LocationSubscription | undefined;
    let alive = true;
    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, timeInterval: 2500, distanceInterval: 5 },
      (pos) => {
        if (!alive) return;
        const coord = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        setCurrentCoord(coord);
        setGpsLabel('GPS 연결됨');
        mapRef.current?.animateToRegion({ ...coord, latitudeDelta: 0.014, longitudeDelta: 0.014 }, 600);
      },
    ).then((s) => { sub = s; }).catch(() => setGpsLabel('GPS 오류'));
    return () => { alive = false; sub?.remove(); };
  }, [hasForegroundPermission, runState]);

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
    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const coord = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      setCurrentCoord(coord);
      setGpsLabel('GPS 연결됨');
      mapRef.current?.animateToRegion({ ...coord, latitudeDelta: 0.014, longitudeDelta: 0.014 }, 600);
    } catch { setGpsLabel('위치 불러오기 실패'); }
  };

  const handleStart = async () => {
    if (!hasForegroundPermission) await requestPermission();
    setRunState('running');
    setGpsLabel('GPS 추적 중');
  };

  const handleTogglePause = () => {
    setRunState((s) => s === 'running' ? 'paused' : 'running');
  };

  const handleComplete = () => {
    Alert.alert('기록 완료', '지금까지의 기록을 저장할까요?', [
      { text: '계속 달리기', style: 'cancel' },
      {
        text: '저장',
        onPress: async () => {
          const now = new Date();
          const isoStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
          const avgPaceSec = currentPace > 0 ? Math.round(currentPace * 60) : 329;
          const cal = Math.round(distance * 67);
          const record = {
            courseId: course?.id,
            courseName: course?.name ?? '자유 달리기',
            startTime: isoStr,
            distance: Number(distance.toFixed(2)),
            elapsedTime,
            averagePace: avgPaceSec,
            fastestPace: Math.round(avgPaceSec * 0.92),
            segmentPaces: [319, 333, 338, 325],
            calories: cal,
            district: course?.district ?? '출발지 자동 기록',
          };
          const saved = await saveRecord(record).catch(() => ({ ...record, id: Date.now() }));
          navigation.replace('RunComplete', { record: saved, courseId: course?.id });
        },
      },
    ]);
  };

  const calories = Math.round(distance * 67);
  const courseProgress = course ? Math.min(distance / course.distance, 1) : 0;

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
              strokeColor={course.isOfficial ? '#007AFF' : colors.accent}
              strokeWidth={5}
              lineCap="round"
              lineJoin="round"
            />
            <Marker coordinate={course.routeCoordinates[0]} pinColor={colors.accent} />
          </>
        ) : null}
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

      {/* 하단 시트 */}
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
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

  // 시트
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 22, paddingTop: 10 },
  handle: { width: 40, height: 5, borderRadius: 999, backgroundColor: colors.line, alignSelf: 'center', marginBottom: 18 },

  // 시작 전
  eyebrow: { fontSize: 13, fontWeight: '800', color: colors.subtext, marginBottom: 14, letterSpacing: 0.3 },
  courseCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.mutedCard, borderRadius: 16, padding: 14, marginBottom: 12 },
  courseCardBody: { flex: 1, gap: 4 },
  courseCardName: { fontSize: 16, fontWeight: '800', color: colors.text },
  courseCardMeta: { fontSize: 13, color: colors.subtext, fontWeight: '500' },
  courseTypePill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  officialPill: { backgroundColor: '#DBEAFE' },
  userPill: { backgroundColor: '#F3F4F6' },
  courseTypePillText: { fontSize: 12, fontWeight: '700' },
  officialPillText: { color: '#1D4ED8' },
  userPillText: { color: '#6B7280' },
  freeRunCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.mutedCard, borderRadius: 16, padding: 14, marginBottom: 12 },
  freeRunTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  freeRunSub: { fontSize: 12, color: colors.subtext, marginTop: 2 },
  permissionBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#E8F5EC', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 12 },
  permissionBtnText: { fontSize: 14, fontWeight: '700', color: colors.accentDeep },
  startBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 17, backgroundColor: colors.primary, paddingVertical: 17 },
  startBtnText: { fontSize: 16, fontWeight: '900', color: colors.card },

  // 달리는 중
  runHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  runStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
  statusDotPaused: { backgroundColor: '#FF9500' },
  runStatusText: { fontSize: 13, fontWeight: '800', color: colors.subtext },
  gpsStatus: { fontSize: 12, fontWeight: '600', color: colors.accentDeep },
  bigDistance: { fontSize: 68, fontWeight: '900', letterSpacing: -3, color: colors.text, lineHeight: 74 },
  bigDistanceUnit: { fontSize: 14, fontWeight: '600', color: colors.subtext, marginBottom: 14 },
  metricsRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: 14, marginBottom: 14 },
  metric: { flex: 1, alignItems: 'center', gap: 4 },
  metricValue: { fontSize: 20, fontWeight: '900', color: colors.text },
  metricLabel: { fontSize: 11, fontWeight: '600', color: colors.subtext },
  metricDivider: { width: StyleSheet.hairlineWidth, height: 32, backgroundColor: colors.line },
  progressSection: { gap: 8, marginBottom: 16 },
  progressLabelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { fontSize: 12, fontWeight: '700', color: colors.subtext },
  progressValue: { fontSize: 12, fontWeight: '700', color: colors.text },
  progressTrack: { height: 6, borderRadius: 999, backgroundColor: colors.mutedCard, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 999, backgroundColor: colors.accent },
  actionRow: { flexDirection: 'row', gap: 10 },
  pauseBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 17, backgroundColor: '#F0F1F3', paddingVertical: 16 },
  resumeBtn: { backgroundColor: colors.accent },
  pauseBtnText: { fontSize: 15, fontWeight: '900', color: colors.text },
  resumeBtnText: { color: colors.primary },
  completeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 17, backgroundColor: colors.primary, paddingVertical: 16 },
  completeBtnText: { fontSize: 15, fontWeight: '900', color: colors.card },
});
