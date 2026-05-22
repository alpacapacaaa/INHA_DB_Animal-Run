import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import MapView, { Polyline } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import EmptyState from '../components/EmptyState';
import { createReview, deleteReview, getCourseDetail, getReviews, toggleCourseLike, updateReview } from '../api/courses';
import { getStoredUserId } from '../api/auth';
import { useToast } from '../components/Toast';
import { formatDistance } from '../lib/format';
import { colors } from '../theme';
import type { Course } from '../types';
import type { CourseStackScreenProps } from '../navigation/types';

function routeRegion(coords: { latitude: number; longitude: number }[]) {
  if (!coords?.length) return undefined;
  const lats = coords.map((c) => c.latitude);
  const lngs = coords.map((c) => c.longitude);
  const pad = 0.006;
  return {
    latitude: (Math.min(...lats) + Math.max(...lats)) / 2,
    longitude: (Math.min(...lngs) + Math.max(...lngs)) / 2,
    latitudeDelta: Math.max(...lats) - Math.min(...lats) + pad,
    longitudeDelta: Math.max(...lngs) - Math.min(...lngs) + pad,
  };
}

type Props = CourseStackScreenProps<'CourseDetail'>;

function getCourseMeta(course: Course) {
  return `${course.region} ${course.district} · 내 위치 ${course.nearbyDistanceKm.toFixed(1)}km`;
}

function compactNumber(value: number) {
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return value.toLocaleString();
}

export default function CourseDetailScreen({ route, navigation }: Props) {
  const { courseId, course: initialCourse } = route.params;
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const [course, setCourse] = useState<Course | undefined>(initialCourse);
  const [liked, setLiked] = useState(false);
  const [loading, setLoading] = useState(!initialCourse);
  const [myReviewId, setMyReviewId] = useState<number | null>(null);
  const [introExpanded, setIntroExpanded] = useState(false);
  const [routeModalVisible, setRouteModalVisible] = useState(false);
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [myGrade, setMyGrade] = useState(0);
  const [myGradeDraft, setMyGradeDraft] = useState(0);
  const [myContent, setMyContent] = useState('');
  const [myContentDraft, setMyContentDraft] = useState('');

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [detail, reviewList, userId] = await Promise.all([
          getCourseDetail(courseId),
          getReviews(courseId),
          getStoredUserId(),
        ]);
        setCourse((prev) => prev
          ? { ...prev, description: detail.description, runCount: detail.runCount ?? prev.runCount, routeCoordinates: detail.routeCoordinates?.length ? detail.routeCoordinates : prev.routeCoordinates }
          : undefined);
        const mine = reviewList.find((r) => r.userId === userId);
        if (mine) {
          setMyReviewId(mine.reviewId);
          setMyGrade(mine.gradeByUser);
          setMyContent(mine.content ?? '');
        }
      } catch {
        // use initialCourse data as-is on error
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [courseId]);

  const region = course ? routeRegion(course.routeCoordinates) : undefined;

  if (loading && !course) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  if (!course) {
    return <EmptyState icon="map-outline" title="코스를 찾을 수 없어요" />;
  }

  const handleToggleLike = async () => {
    const newLiked = !liked;
    setLiked(newLiked);
    setCourse((prev) => prev ? { ...prev, likes: prev.likes + (newLiked ? 1 : -1) } : prev);
    try {
      await toggleCourseLike(courseId);
    } catch {
      setLiked(!newLiked);
      setCourse((prev) => prev ? { ...prev, likes: prev.likes + (newLiked ? -1 : 1) } : prev);
      showToast('좋아요 처리에 실패했어요.', 'error');
    }
  };

  const handleReport = () => {
    Alert.alert('코스 정보 신고', '이 코스의 잘못된 정보를 신고할까요?', [
      { text: '취소', style: 'cancel' },
      { text: '신고', style: 'destructive', onPress: () => Alert.alert('신고 접수', '신고가 접수되었습니다. 검토 후 처리할게요.') },
    ]);
  };

  const handleStartRun = () => {
    navigation.getParent()?.navigate('Run', {
      screen: 'RunTracker',
      params: { courseId: course.id, course },
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 112 }]}
      >
        <View style={styles.hero}>
          {course.routeCoordinates.length > 1 ? (
            <MapView
              style={styles.heroImage}
              region={routeRegion(course.routeCoordinates)}
              scrollEnabled={false}
              zoomEnabled={false}
              pitchEnabled={false}
              rotateEnabled={false}
              pointerEvents="none"
              mapType="mutedStandard"
            >
              <Polyline
                coordinates={course.routeCoordinates}
                strokeColor={course.isOfficial ? '#007AFF' : '#34D399'}
                strokeWidth={5}
                lineCap="round"
                lineJoin="round"
              />
            </MapView>
          ) : (
            <View style={[styles.heroImage, { backgroundColor: course.coverColor }]} />
          )}
          <View style={styles.heroShade} />

          <TouchableOpacity
            style={[styles.backButton, { top: insets.top + 10 }]}
            onPress={() => navigation.goBack()}
            activeOpacity={0.75}
          >
            <Ionicons name="chevron-back" size={28} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.heroReportBtn, { top: insets.top + 14 }]}
            activeOpacity={0.76}
            onPress={handleReport}
          >
            <Ionicons name="flag-outline" size={14} color="#FFFFFF" />
            <Text style={styles.heroReportBtnText}>신고</Text>
          </TouchableOpacity>

          <View style={styles.heroBottom}>
            <View style={styles.ownerBadge}>
              <Ionicons name={course.isOfficial ? 'shield-checkmark-outline' : 'person-outline'} size={13} color="#FFFFFF" />
              <Text style={styles.ownerBadgeText}>{course.isOfficial ? '관리자 코스' : '유저 코스'}</Text>
            </View>
            <Text style={styles.heroTitle}>{course.name}</Text>
            <Text style={styles.heroMeta}>{getCourseMeta(course)}</Text>
          </View>
        </View>

        <View style={styles.sheet}>
          <View style={styles.summaryRow}>
            <SummaryMetric icon="walk-outline" label="거리" value={`${formatDistance(course.distance)}km`} />
            <SummaryMetric
              icon={liked ? 'heart' : 'heart-outline'}
              label="좋아요"
              value={course.likes.toLocaleString()}
              accentColor="#FF6384"
              onPress={handleToggleLike}
            />
            <SummaryMetric icon="people-outline" label="완주" value={compactNumber(course.runCount)} accentColor="#5C76FF" />
          </View>

          <View style={styles.introSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>한줄소개</Text>
            </View>
            <TouchableOpacity style={styles.introCard} activeOpacity={0.82} onPress={() => setIntroExpanded((value) => !value)}>
              <View style={styles.introAccent} />
              <Text style={styles.introKicker}>코스 소개</Text>
              <Text style={styles.description} numberOfLines={introExpanded ? undefined : 3}>
                {course.description}
              </Text>
              <View style={styles.expandRow}>
                <Text style={styles.expandText}>{introExpanded ? '접기' : '전체보기'}</Text>
                <Ionicons name={introExpanded ? 'chevron-up' : 'chevron-down'} size={14} color={colors.accentDeep} />
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <View style={styles.routeHeader}>
              <Text style={styles.sectionTitle}>경로 미리보기</Text>
              <TouchableOpacity style={styles.expandBtn} onPress={() => setRouteModalVisible(true)}>
                <Ionicons name="expand-outline" size={16} color={colors.subtext} />
                <Text style={styles.expandBtnText}>크게 보기</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.routeMapWrap} activeOpacity={0.92} onPress={() => setRouteModalVisible(true)}>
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
                    coordinates={course.routeCoordinates}
                    strokeColor={course.isOfficial ? '#007AFF' : colors.accent}
                    strokeWidth={5}
                    lineCap="round"
                    lineJoin="round"
                  />
                </MapView>
              ) : (
                <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.mutedCard, alignItems: 'center', justifyContent: 'center' }]}>
                  <Ionicons name="map-outline" size={36} color={colors.line} />
                </View>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>내 리뷰</Text>
              <TouchableOpacity
                style={styles.reviewBtn}
                activeOpacity={0.78}
                onPress={() => { setMyGradeDraft(myGrade); setMyContentDraft(myContent); setReviewModalVisible(true); }}
              >
                <Ionicons name={myGrade > 0 ? 'create-outline' : 'add-outline'} size={15} color={colors.accentDeep} />
                <Text style={styles.reviewBtnText}>{myGrade > 0 ? '수정' : '작성'}</Text>
              </TouchableOpacity>
            </View>
            {myGrade > 0 ? (
              <View style={styles.myReviewCard}>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Ionicons key={s} name={s <= myGrade ? 'star' : 'star-outline'} size={18} color="#FF9500" />
                  ))}
                  <Text style={styles.gradeText}>{myGrade}.0</Text>
                </View>
                {myContent ? <Text style={styles.myReviewText}>{myContent}</Text> : null}
                <TouchableOpacity
                  style={styles.deleteReviewBtn}
                  activeOpacity={0.75}
                  onPress={() => Alert.alert('리뷰 삭제', '리뷰를 삭제할까요?', [
                    { text: '취소', style: 'cancel' },
                    { text: '삭제', style: 'destructive', onPress: async () => { if (myReviewId) await deleteReview(myReviewId); setMyGrade(0); setMyContent(''); setMyReviewId(null); } },
                  ])}
                >
                  <Text style={styles.deleteReviewBtnText}>삭제</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.noReviewCard}>
                <Text style={styles.noReviewText}>아직 작성한 리뷰가 없어요</Text>
              </View>
            )}
          </View>

          {course.cautions.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>코스에서 주의할 점</Text>
              <View style={styles.cautionItem}>
                <View style={styles.cautionIcon}>
                  <Ionicons name="alert-circle-outline" size={19} color="#FF9500" />
                </View>
                <Text style={styles.cautionText}>{course.cautions[0]}</Text>
              </View>
            </View>
          )}

        </View>
      </ScrollView>

      <Modal visible={routeModalVisible} transparent animationType="fade" presentationStyle="overFullScreen" statusBarTranslucent onRequestClose={() => setRouteModalVisible(false)}>
        <Pressable style={styles.routeModalBackdrop} onPress={() => setRouteModalVisible(false)} />
        <View style={[styles.routeModalSheet, { paddingBottom: insets.bottom + 18 }]}>
          <View style={styles.routeModalHeader}>
            <View>
              <Text style={styles.routeModalTitle}>경로 미리보기</Text>
              <Text style={styles.routeModalSub}>{course.name}</Text>
            </View>
            <TouchableOpacity style={styles.routeModalClose} activeOpacity={0.72} onPress={() => setRouteModalVisible(false)}>
              <Ionicons name="close" size={23} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View style={styles.routeMapWrapLarge}>
            {region ? (
              <MapView
                style={StyleSheet.absoluteFill}
                initialRegion={region}
                mapType="mutedStandard"
                scrollEnabled
                zoomEnabled
                pitchEnabled={false}
                rotateEnabled={false}
              >
                <Polyline
                  coordinates={course.routeCoordinates}
                  strokeColor={course.isOfficial ? '#007AFF' : colors.accent}
                  strokeWidth={6}
                  lineCap="round"
                  lineJoin="round"
                />
              </MapView>
            ) : null}
          </View>
        </View>
      </Modal>

      <Modal visible={reviewModalVisible} transparent animationType="slide" onRequestClose={() => setReviewModalVisible(false)}>
        <Pressable style={styles.reviewModalBackdrop} onPress={() => setReviewModalVisible(false)} />
        <View style={[styles.reviewModalSheet, { paddingBottom: insets.bottom + 18 }]}>
          <Text style={styles.reviewModalTitle}>리뷰 {myGrade > 0 ? '수정' : '작성'}</Text>
          <View style={styles.starsRowLarge}>
            {[1, 2, 3, 4, 5].map((s) => (
              <TouchableOpacity key={s} activeOpacity={0.7} onPress={() => setMyGradeDraft(s)}>
                <Ionicons name={s <= myGradeDraft ? 'star' : 'star-outline'} size={36} color="#FF9500" />
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            value={myContentDraft}
            onChangeText={setMyContentDraft}
            placeholder="코스에 대한 솔직한 의견을 남겨주세요 (선택)"
            placeholderTextColor={colors.subtext}
            style={styles.reviewInput}
            multiline
            maxLength={300}
          />
          <TouchableOpacity
            style={[styles.reviewSubmitBtn, myGradeDraft === 0 && { opacity: 0.4 }]}
            disabled={myGradeDraft === 0}
            activeOpacity={0.85}
            onPress={async () => {
              try {
                if (myReviewId) {
                  await updateReview(myReviewId, { gradeByUser: myGradeDraft, content: myContentDraft });
                } else {
                  await createReview(courseId, { gradeByUser: myGradeDraft, content: myContentDraft });
                  const updated = await getReviews(courseId);
                  const userId = await getStoredUserId();
                  const mine = updated.find((r) => r.userId === userId);
                  if (mine) setMyReviewId(mine.reviewId);
                }
                setMyGrade(myGradeDraft);
                setMyContent(myContentDraft);
                setReviewModalVisible(false);
              } catch {
                Alert.alert('오류', '리뷰 저장에 실패했어요.');
              }
            }}
          >
            <Text style={styles.reviewSubmitBtnText}>저장</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity style={styles.primaryButton} activeOpacity={0.86} onPress={handleStartRun}>
          <Ionicons name="play" size={19} color="#FFFFFF" />
          <Text style={styles.primaryButtonText}>이 코스로 달리기</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function SummaryMetric({
  icon,
  label,
  value,
  accentColor = colors.text,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  accentColor?: string;
  onPress?: () => void;
}) {
  const inner = (
    <>
      <Ionicons name={icon} size={25} color={accentColor} />
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, { color: accentColor }]} numberOfLines={1}>{value}</Text>
    </>
  );
  if (onPress) {
    return (
      <TouchableOpacity style={styles.summaryMetric} activeOpacity={0.75} onPress={onPress}>
        {inner}
      </TouchableOpacity>
    );
  }
  return <View style={styles.summaryMetric}>{inner}</View>;
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.card,
  },
  content: {
    backgroundColor: colors.card,
  },
  hero: {
    height: 360,
    backgroundColor: '#E9ECEF',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  backButton: {
    position: 'absolute',
    left: 16,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0,0,0,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroReportBtn: {
    position: 'absolute',
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.32)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  heroReportBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroBottom: {
    position: 'absolute',
    left: 22,
    right: 22,
    bottom: 42,
    gap: 8,
  },
  ownerBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  ownerBadgeText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroTitle: {
    fontSize: 31,
    lineHeight: 38,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  heroMeta: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.82)',
  },
  sheet: {
    marginTop: -24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.card,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  summaryMetric: {
    flex: 1,
    height: 86,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    paddingVertical: 12,
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    color: colors.subtext,
  },
  summaryValue: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
  },
  introSection: {
    marginBottom: 26,
  },
  section: {
    marginBottom: 28,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 21,
    lineHeight: 28,
    fontWeight: '800',
    color: colors.text,
  },
  introCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    paddingHorizontal: 17,
    paddingVertical: 16,
    overflow: 'hidden',
  },
  introAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: colors.accent,
  },
  introKicker: {
    marginBottom: 7,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    color: colors.accentDeep,
  },
  description: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '500',
    color: colors.text,
  },
  expandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 3,
    marginTop: 10,
  },
  expandText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    color: colors.accentDeep,
  },
  routeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  expandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.mutedCard,
  },
  expandBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.subtext,
  },
  routeMapWrap: {
    height: 200,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: colors.mutedCard,
  },
  routeMapWrapLarge: {
    height: 320,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.mutedCard,
  },
  cautionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    padding: 14,
  },
  cautionIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.softWarn,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cautionText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '600',
    color: colors.text,
  },
  routeModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.42)',
  },
  routeModalSheet: {
    position: 'absolute',
    left: 18,
    right: 18,
    top: '22%',
    borderRadius: 24,
    backgroundColor: colors.card,
    padding: 18,
    gap: 15,
  },
  routeModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  routeModalTitle: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '800',
    color: colors.text,
  },
  routeModalSub: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    color: colors.subtext,
  },
  routeModalClose: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.mutedCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: '#F1FCF5' },
  reviewBtnText: { fontSize: 13, fontWeight: '700', color: colors.accentDeep },
  myReviewCard: { borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 14, gap: 8 },
  starsRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  gradeText: { marginLeft: 4, fontSize: 14, fontWeight: '700', color: colors.text },
  myReviewText: { fontSize: 14, lineHeight: 22, color: colors.text },
  deleteReviewBtn: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: '#FFF0F0' },
  deleteReviewBtnText: { fontSize: 12, fontWeight: '700', color: colors.danger },
  noReviewCard: { borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 16, alignItems: 'center' },
  noReviewText: { fontSize: 13, color: colors.subtext },
  reviewModalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.42)' },
  reviewModalSheet: { position: 'absolute', left: 18, right: 18, bottom: 0, borderRadius: 24, backgroundColor: colors.card, padding: 22, gap: 16 },
  reviewModalTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  starsRowLarge: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  reviewInput: { backgroundColor: colors.mutedCard, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: colors.text, minHeight: 80, textAlignVertical: 'top', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  reviewSubmitBtn: { borderRadius: 16, backgroundColor: colors.primary, paddingVertical: 15, alignItems: 'center' },
  reviewSubmitBtnText: { fontSize: 16, fontWeight: '800', color: colors.card },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  primaryButton: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.text,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  primaryButtonText: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
