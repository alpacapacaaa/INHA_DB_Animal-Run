import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Polyline } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getRecordById } from '../api/records';
import { colors } from '../theme';
import { formatDistance, formatDuration, formatPaceSeconds } from '../lib/format';
import type { RunRecord } from '../types';
import type { HistoryStackScreenProps, MainTabParamList } from '../navigation/types';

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

type Props = HistoryStackScreenProps<'RecordDetail'>;

export default function RecordDetailScreen({ route, navigation }: Props) {
  const { record } = route.params;
  const insets = useSafeAreaInsets();
  const parentNavigator = navigation.getParent<BottomTabNavigationProp<MainTabParamList>>();

  const [fullRecord, setFullRecord] = useState<RunRecord>(record);
  const [loading, setLoading] = useState(!record.gpsData);

  useEffect(() => {
    if (record.gpsData) return;
    setLoading(true);
    getRecordById(record.id).then((r) => {
      if (r) setFullRecord(r);
    }).finally(() => setLoading(false));
  }, [record.id]);

  const coords = (fullRecord.gpsData ?? []).map((p) => ({ latitude: p.latitude, longitude: p.longitude }));
  const region = coords.length ? routeRegion(coords) : undefined;
  const maxPace = fullRecord.segmentPaces?.length ? Math.max(...fullRecord.segmentPaces) : 0;
  const minPace = fullRecord.segmentPaces?.length ? Math.min(...fullRecord.segmentPaces) : 0;
  const paceRange = maxPace - minPace || 0.01;

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]} showsVerticalScrollIndicator={false}>
      <View style={styles.topRow}>
        <TouchableOpacity style={styles.iconButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.titlePill}>
          <Text numberOfLines={1} style={styles.titlePillText}>러닝 기록 상세</Text>
        </View>
        <View style={styles.iconButton} />
      </View>

      <View style={styles.heroSummary}>
        <View style={styles.heroMeta}>
          <Text style={styles.heroDate}>{fullRecord.startTime.split('T')[0]}</Text>
          <Text style={styles.heroTime}>{fullRecord.startTime.split('T')[1]?.slice(0, 5)} 출발</Text>
        </View>
        <Text style={styles.heroPrimary}>{formatDistance(fullRecord.distance)}km</Text>
        <Text style={styles.heroSecondary}>
          {formatDuration(fullRecord.elapsedTime)} · 평균 {formatPaceSeconds(fullRecord.averagePace)}
        </Text>
        <View style={styles.heroStatRow}>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>
              {formatPaceSeconds(fullRecord.fastestPace ?? (minPace > 0 ? minPace : 0))}
            </Text>
            <Text style={styles.heroStatLabel}>최고 페이스</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>{fullRecord.calories}</Text>
            <Text style={styles.heroStatLabel}>kcal</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>{fullRecord.district ?? '-'}</Text>
            <Text style={styles.heroStatLabel}>지역</Text>
          </View>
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
              <Polyline
                coordinates={coords}
                strokeColor={colors.accent}
                strokeWidth={5}
                lineCap="round"
                lineJoin="round"
              />
            </MapView>
          ) : (
            <View style={styles.freeRunMap}>
              <Ionicons name="map-outline" size={32} color={colors.line} />
              <Text style={styles.freeRunMapText}>자유 달리기</Text>
            </View>
          )}
          <View style={styles.routeOverlay}>
            <Text style={styles.routeOverlayName} numberOfLines={1}>
              {fullRecord.courseName ?? '자유 달리기'}
            </Text>
            {fullRecord.district ? <Text style={styles.routeOverlayMeta}>{fullRecord.district}</Text> : null}
          </View>
        </View>
      </View>

      {/* 구간별 페이스 */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>구간별 페이스</Text>
          <Text style={styles.sectionCaption}>{fullRecord.segmentPaces?.length ?? 0}개 구간</Text>
        </View>
        <View style={styles.segmentList}>
          {(fullRecord.segmentPaces ?? []).map((pace, index) => {
            const barWidth = 20 + (1 - (pace - minPace) / paceRange) * 80;
            const isFastest = pace === minPace;
            const isSlowest = pace === maxPace;
            return (
              <View key={`seg-${index}`} style={styles.segmentItem}>
                <Text style={styles.segmentLabel}>{index + 1}구간</Text>
                <View style={styles.segmentTrack}>
                  <View style={[
                    styles.segmentFill,
                    { width: `${barWidth}%` },
                    isFastest && styles.segmentFillFastest,
                    isSlowest && styles.segmentFillSlowest,
                  ]} />
                </View>
                <Text style={[
                  styles.segmentPace,
                  isFastest && styles.segmentPaceFastest,
                  isSlowest && styles.segmentPaceSlowest,
                ]}>{formatPaceSeconds(pace)}</Text>
              </View>
            );
          })}
        </View>
      </View>


      {!fullRecord.courseId && (
        <TouchableOpacity
          style={styles.registerBtn}
          activeOpacity={0.85}
          onPress={() =>
            parentNavigator?.navigate('Run', {
              screen: 'CreateCourse',
              params: { record: fullRecord },
            })
          }
        >
          <Ionicons name="add-circle-outline" size={18} color={colors.card} />
          <Text style={styles.registerBtnText}>이 기록으로 코스 등록하기</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.card },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32, gap: 24 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  iconButton: { width: 42, height: 42, borderRadius: 18, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  titlePill: { flex: 1, borderRadius: 18, backgroundColor: colors.card, paddingHorizontal: 18, paddingVertical: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  titlePillText: { fontSize: 15, fontWeight: '600', color: colors.text, textAlign: 'center' },
  heroSummary: { borderRadius: 28, backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 22 },
  heroMeta: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  heroDate: { fontSize: 12, color: 'rgba(255,255,255,0.5)', fontWeight: '600' },
  heroTime: { fontSize: 12, color: 'rgba(255,255,255,0.5)', fontWeight: '600' },
  heroPrimary: { fontSize: 56, fontWeight: '900', letterSpacing: -2.2, color: colors.card },
  heroSecondary: { marginTop: 6, fontSize: 14, color: 'rgba(255,255,255,0.78)', fontWeight: '500' },
  heroStatRow: { marginTop: 20, flexDirection: 'row', justifyContent: 'space-between' },
  heroStat: { flex: 1 },
  heroStatValue: { fontSize: 17, fontWeight: '800', color: colors.card },
  heroStatLabel: { marginTop: 4, fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.48)' },
  heroStatDivider: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.12)', marginHorizontal: 8 },
  section: { gap: 14 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  sectionCaption: { fontSize: 12, color: colors.subtext },
  routeCard: { height: 176, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.mutedCard },
  freeRunMap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  freeRunMapText: { fontSize: 13, color: colors.subtext, fontWeight: '600' },
  routeOverlay: { position: 'absolute', left: 12, right: 12, bottom: 12, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  routeOverlayName: { fontSize: 14, fontWeight: '700', color: colors.text, flex: 1 },
  routeOverlayMeta: { fontSize: 12, color: colors.subtext, marginLeft: 8 },
  segmentList: { gap: 0 },
  segmentItem: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingVertical: 12 },
  segmentLabel: { width: 36, fontSize: 13, fontWeight: '600', color: colors.subtext },
  segmentTrack: { flex: 1, height: 7, borderRadius: 999, backgroundColor: colors.mutedCard, overflow: 'hidden' },
  segmentFill: { height: 7, borderRadius: 999, backgroundColor: colors.primary },
  segmentFillFastest: { backgroundColor: colors.accent },
  segmentFillSlowest: { backgroundColor: '#FF9500' },
  segmentPace: { width: 52, fontSize: 14, fontWeight: '700', color: colors.text, textAlign: 'right' },
  segmentPaceFastest: { color: colors.accentDeep },
  segmentPaceSlowest: { color: '#CC7700' },
  reviewCard: { borderRadius: 16, backgroundColor: colors.card, padding: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  reviewText: { fontSize: 14, lineHeight: 22, color: colors.subtext },
  registerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 17, backgroundColor: colors.primary, paddingVertical: 17 },
  registerBtnText: { fontSize: 15, fontWeight: '800', color: colors.card },
});
