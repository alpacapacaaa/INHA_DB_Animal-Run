import { useEffect, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Polyline } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addShoeDistance, getShoes } from '../api/shoes';
import { colors } from '../theme';
import { formatDistance, formatDuration, formatPaceSeconds, parseRecordDateTime } from '../lib/format';
import type { RunningShoe } from '../types';
import type { RunStackScreenProps } from '../navigation/types';

type Props = RunStackScreenProps<'RunComplete'>;

const SHOE_ACCENTS = ['#2563EB', '#FB7185', '#059669', '#F59E0B', '#8B5CF6'];

function routeRegion(coords: { latitude: number; longitude: number }[]) {
  if (!coords.length) return undefined;
  const lats = coords.map((c) => c.latitude);
  const lngs = coords.map((c) => c.longitude);
  const pad = 0.008;
  return {
    latitude: (Math.min(...lats) + Math.max(...lats)) / 2,
    longitude: (Math.min(...lngs) + Math.max(...lngs)) / 2,
    latitudeDelta: Math.max(...lats) - Math.min(...lats) + pad,
    longitudeDelta: Math.max(...lngs) - Math.min(...lngs) + pad,
  };
}

export default function RunCompleteScreen({ route, navigation }: Props) {
  const { record, course } = route.params;
  const [shoes, setShoes] = useState<RunningShoe[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [shoe, setShoe] = useState<RunningShoe | undefined>(undefined);
  const [shoeAccent, setShoeAccent] = useState(SHOE_ACCENTS[0]);
  const [shoeApplied, setShoeApplied] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    getShoes().then((list) => {
      if (list.length > 0) {
        setShoes(list);
        setShoe(list[0]);
        setShoeAccent(SHOE_ACCENTS[0]);
      }
    }).catch(() => { /* no shoes */ });
  }, []);

  const cycleShoe = () => {
    const nextIdx = (selectedIdx + 1) % shoes.length;
    setSelectedIdx(nextIdx);
    setShoe(shoes[nextIdx]);
    setShoeAccent(SHOE_ACCENTS[nextIdx % SHOE_ACCENTS.length]);
  };

  const handleApplyShoe = () => {
    if (!shoe || shoeApplied) return;
    void addShoeDistance(shoe.id, record.distance)
      .then(() => setShoeApplied(true))
      .catch(() => { /* no-op */ });
  };

  const trailCoords = (record.gpsData ?? []).map((p) => ({ latitude: p.latitude, longitude: p.longitude }));
  const guideCoords = course?.routeCoordinates ?? [];
  const displayCoords = trailCoords.length > 0 ? trailCoords : guideCoords;
  const region = displayCoords.length ? routeRegion(displayCoords) : undefined;
  const { date: recordDate, time: recordTime } = parseRecordDateTime(record.startTime);

  const validPaces = (record.segmentPaces ?? []).filter((p) => p > 0);
  const maxPace = validPaces.length ? Math.max(...validPaces) : 0;
  const minPace = validPaces.length ? Math.min(...validPaces) : 0;
  const paceRange = maxPace - minPace || 0.01;

  const handleShare = async () => {
    try {
      await Share.share({
        message: `오늘 ${formatDistance(record.distance)}km를 달렸어요! 평균 페이스 ${formatPaceSeconds(record.averagePace)}/km · Shape Run`,
      });
    } catch { /* share cancelled */ }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* 상단 */}
      <View style={styles.topRow}>
        <TouchableOpacity style={styles.topBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.topBtn} onPress={handleShare}>
          <Ionicons name="share-outline" size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* 히어로 */}
      <View style={styles.hero}>
        <View style={styles.dateRow}>
          <Ionicons name="calendar-outline" size={13} color={colors.subtext} />
          <Text style={styles.dateText}>{recordDate.replace(/-/g, '.')} {recordTime}</Text>
        </View>
        <Text style={styles.heroEyebrow}>러닝 완료</Text>
        <View style={styles.heroDistRow}>
          <Text style={styles.heroDistance}>{formatDistance(record.distance)}</Text>
          <Text style={styles.heroDistUnit}>km</Text>
        </View>
        <Text style={styles.heroSummary}>
          {formatDuration(record.elapsedTime)} · 평균 {formatPaceSeconds(record.averagePace)}/km
        </Text>
      </View>

      {/* 주요 지표 */}
      <View style={styles.statsCard}>
        <View style={styles.statCell}>
          <Text style={styles.statValue}>{formatPaceSeconds(record.fastestPace ?? 0)}</Text>
          <Text style={styles.statLabel}>최고 페이스</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statCell}>
          <Text style={styles.statValue}>{record.calories}</Text>
          <Text style={styles.statLabel}>칼로리 (kcal)</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statCell}>
          <Text style={styles.statValue}>{formatDistance(record.distance)}</Text>
          <Text style={styles.statLabel}>총 거리 (km)</Text>
        </View>
      </View>

      {/* 경로 미리보기 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>경로</Text>
        <View style={styles.routeCard}>
          {region ? (
            <MapView
              style={StyleSheet.absoluteFill}
              initialRegion={region}
              mapType="mutedStandard"
              scrollEnabled={false}
              zoomEnabled={false}
              pitchEnabled={false}
              rotateEnabled={false}
              pointerEvents="none"
            >
              {guideCoords.length > 1 && trailCoords.length > 0 && (
                <Polyline
                  coordinates={guideCoords}
                  strokeColor={course?.isOfficial ? 'rgba(0,122,255,0.3)' : 'rgba(52,211,153,0.3)'}
                  strokeWidth={5}
                  lineCap="round"
                  lineJoin="round"
                />
              )}
              <Polyline
                coordinates={displayCoords}
                strokeColor={course?.isOfficial ? '#007AFF' : colors.accent}
                strokeWidth={4}
                lineCap="round"
                lineJoin="round"
              />
            </MapView>
          ) : (
            <View style={styles.freeRunMap}>
              <Ionicons name="map-outline" size={36} color={colors.line} />
              <Text style={styles.freeRunMapText}>자유 달리기</Text>
            </View>
          )}
          <View style={styles.routeLabel}>
            <Text style={styles.routeLabelName} numberOfLines={1}>
              {record.courseName ?? '자유 달리기'}
            </Text>
            {record.district ? (
              <Text style={styles.routeLabelMeta}>{record.district}</Text>
            ) : null}
          </View>
        </View>
      </View>

      {/* 신발 정보 */}
      {shoe && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>함께한 러닝화</Text>
          <View style={styles.shoeCard}>
            <View style={[styles.shoeBadge, { backgroundColor: shoeAccent }]}>
              <Ionicons name="footsteps-outline" size={22} color="#fff" />
            </View>
            <View style={styles.shoeInfo}>
              <Text style={styles.shoeName}>{shoe.brand} {shoe.shoeName}</Text>
              <Text style={styles.shoeMeta}>
                이번 달리기 후 누적{' '}
                <Text style={styles.shoeHighlight}>
                  {formatDistance(shoe.totalDistance + record.distance)}km
                </Text>
              </Text>
            </View>
            {shoeApplied ? (
              <View style={styles.shoeDistBadge}>
                <Text style={styles.shoeDistText}>+{formatDistance(record.distance)}km</Text>
              </View>
            ) : shoes.length > 1 ? (
              <TouchableOpacity style={styles.shoeSwapBtn} onPress={cycleShoe}>
                <Ionicons name="swap-horizontal-outline" size={18} color={colors.text} />
              </TouchableOpacity>
            ) : null}
          </View>
          {!shoeApplied && (
            <TouchableOpacity style={styles.applyShoeBtn} onPress={handleApplyShoe}>
              <Text style={styles.applyShoeBtnText}>이 신발로 기록</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* 구간 페이스 */}
      <View style={styles.section}>
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>구간 페이스</Text>
          <Text style={styles.sectionCaption}>{validPaces.length}개 구간</Text>
        </View>
        <View style={styles.segmentList}>
          {validPaces.map((pace, i) => {
            const barWidth = 20 + (1 - (pace - minPace) / paceRange) * 80;
            const isFastest = pace === minPace;
            const isSlowest = pace === maxPace;
            return (
              <View key={`seg-${i}`} style={styles.segmentItem}>
                <Text style={styles.segmentLabel}>{i + 1}구간</Text>
                <View style={styles.segmentTrack}>
                  <View
                    style={[
                      styles.segmentFill,
                      { width: `${barWidth}%` },
                      isFastest && styles.segmentFillFastest,
                      isSlowest && styles.segmentFillSlowest,
                    ]}
                  />
                </View>
                <Text style={[
                  styles.segmentPace,
                  isFastest && styles.segmentPaceFastest,
                  isSlowest && styles.segmentPaceSlowest,
                ]}>
                  {formatPaceSeconds(pace)}
                </Text>
              </View>
            );
          })}
          <View style={styles.segmentLegend}>
            <View style={[styles.legendDot, styles.segmentFillFastest]} />
            <Text style={styles.legendText}>최고 구간</Text>
          </View>
        </View>
      </View>

      {/* 액션 */}
      <View style={styles.actionArea}>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => {
            navigation.getParent()?.navigate('History' as never);
            navigation.replace('RunTracker', {});
          }}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryBtnText}>기록 확인하기</Text>
        </TouchableOpacity>
        <View style={styles.actionRow}>
          {course ? (
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => {
                navigation.getParent()?.navigate('Course', {
                  screen: 'CourseDetail',
                  params: { courseId: course.id, course },
                } as never);
                navigation.replace('RunTracker', {});
              }}
              activeOpacity={0.82}
            >
              <Ionicons name="star-outline" size={18} color={colors.text} />
              <Text style={styles.secondaryBtnText}>리뷰 남기기</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => navigation.navigate('CreateCourse', { record })}
              activeOpacity={0.82}
            >
              <Ionicons name="add-circle-outline" size={18} color={colors.text} />
              <Text style={styles.secondaryBtnText}>코스 등록</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => navigation.replace('RunTracker', {})}
            activeOpacity={0.82}
          >
            <Ionicons name="play-outline" size={18} color={colors.text} />
            <Text style={styles.secondaryBtnText}>새로 달리기</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { paddingHorizontal: 20, paddingBottom: 36 },

  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 28 },
  topBtn: { width: 40, height: 40, borderRadius: 13, backgroundColor: '#F0F1F3', alignItems: 'center', justifyContent: 'center' },

  // 히어로
  hero: { alignItems: 'center', marginBottom: 24 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 10 },
  dateText: { fontSize: 13, fontWeight: '600', color: colors.subtext },
  heroEyebrow: { fontSize: 13, fontWeight: '800', color: colors.subtext, letterSpacing: 0.5, marginBottom: 4 },
  heroDistRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  heroDistance: { fontSize: 72, fontWeight: '900', letterSpacing: -3, color: colors.text, lineHeight: 78 },
  heroDistUnit: { fontSize: 22, fontWeight: '700', color: colors.subtext, marginBottom: 10 },
  heroSummary: { fontSize: 15, fontWeight: '600', color: colors.subtext, marginTop: 4 },

  // 지표
  statsCard: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: 18, marginBottom: 28 },
  statCell: { flex: 1, alignItems: 'center', gap: 5 },
  statValue: { fontSize: 20, fontWeight: '900', color: colors.text },
  statLabel: { fontSize: 11, fontWeight: '600', color: colors.subtext },
  statDivider: { width: StyleSheet.hairlineWidth, height: 34, backgroundColor: colors.line },

  // 섹션 공통
  section: { marginBottom: 28 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 12 },
  sectionCaption: { fontSize: 13, color: colors.subtext },

  // 경로
  routeCard: { height: 186, borderRadius: 18, overflow: 'hidden', backgroundColor: '#F0F1F3' },
  freeRunMap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  freeRunMapText: { fontSize: 13, color: colors.subtext, fontWeight: '600' },
  routeLabel: { position: 'absolute', left: 12, right: 12, bottom: 12, backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  routeLabelName: { fontSize: 14, fontWeight: '700', color: colors.text, flex: 1 },
  routeLabelMeta: { fontSize: 12, color: colors.subtext, fontWeight: '500', marginLeft: 8 },

  // 신발
  shoeCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.mutedCard, borderRadius: 18, padding: 16 },
  shoeBadge: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  shoeInfo: { flex: 1, gap: 4 },
  shoeName: { fontSize: 15, fontWeight: '700', color: colors.text },
  shoeMeta: { fontSize: 13, color: colors.subtext },
  shoeHighlight: { fontWeight: '800', color: colors.text },
  shoeDistBadge: { backgroundColor: '#E8F5EC', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  shoeDistText: { fontSize: 13, fontWeight: '800', color: colors.accentDeep },
  shoeSwapBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.mutedCard, alignItems: 'center', justifyContent: 'center' },
  applyShoeBtn: { marginTop: 10, borderRadius: 14, backgroundColor: colors.primary, paddingVertical: 13, alignItems: 'center' },
  applyShoeBtnText: { fontSize: 14, fontWeight: '800', color: colors.card },

  // 구간 페이스
  segmentList: { gap: 0 },
  segmentItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  segmentLabel: { width: 36, fontSize: 13, fontWeight: '600', color: colors.subtext },
  segmentTrack: { flex: 1, height: 7, borderRadius: 999, backgroundColor: colors.mutedCard, overflow: 'hidden' },
  segmentFill: { height: 7, borderRadius: 999, backgroundColor: colors.primary },
  segmentFillFastest: { backgroundColor: colors.accent },
  segmentFillSlowest: { backgroundColor: '#FF9500' },
  segmentPace: { width: 52, fontSize: 14, fontWeight: '700', color: colors.text, textAlign: 'right' },
  segmentPaceFastest: { color: colors.accentDeep },
  segmentPaceSlowest: { color: '#CC7700' },
  segmentLegend: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, color: colors.subtext, fontWeight: '600' },

  // 액션
  actionArea: { gap: 10, marginTop: 4 },
  actionRow: { flexDirection: 'row', gap: 10 },
  primaryBtn: { borderRadius: 17, backgroundColor: colors.primary, paddingVertical: 17, alignItems: 'center' },
  primaryBtnText: { fontSize: 15, fontWeight: '900', color: colors.card },
  secondaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 17, backgroundColor: colors.mutedCard, paddingVertical: 17, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  secondaryBtnText: { fontSize: 15, fontWeight: '700', color: colors.text },
});
