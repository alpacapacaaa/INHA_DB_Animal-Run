import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getMe, updateProfile, deleteAccount, logout } from '../api/auth';
import { getRecords } from '../api/records';
import { getShoes } from '../api/shoes';
import { fetchCourses, deleteCourse } from '../api/courses';
import { colors } from '../theme';
import { formatDistance, formatDuration, formatPaceSeconds } from '../lib/format';
import { useToast } from '../components/Toast';
import type { RunRecord, RunningShoe, Course } from '../types';
import type { MyPageStackScreenProps } from '../navigation/types';

type Props = MyPageStackScreenProps<'MyPageHome'>;

const LEVELS = [
  { key: 'BEGINNER',     label: '입문 러너',  color: '#34C759', min: 0,    max: 100  },
  { key: 'INTERMEDIATE', label: '중급 러너',  color: '#007AFF', min: 100,  max: 500  },
  { key: 'ADVANCED',     label: '고급 러너',  color: '#FF9500', min: 500,  max: 1000 },
  { key: 'ELITE',        label: '엘리트',     color: '#FF3B30', min: 1000, max: Infinity },
];

function getKmLevel(totalKm: number) {
  const idx = LEVELS.findIndex((l, i) => !LEVELS[i + 1] || totalKm < LEVELS[i + 1].min);
  const level = LEVELS[Math.max(0, idx)];
  const next = LEVELS[idx + 1] ?? null;
  const progress = next ? Math.min((totalKm - level.min) / (next.min - level.min), 1) : 1;
  const remaining = next ? Math.max(next.min - totalKm, 0) : 0;
  return { ...level, next, progress, remaining };
}

function formatRecordDate(startTime: string) {
  const [, month, day] = (startTime.split('T')[0] ?? '').split('-');
  return `${Number(month)}월 ${Number(day)}일`;
}

function getRunType(record: RunRecord) {
  return record.courseName ?? '자유 런';
}

export default function MyPageScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [levelTested, setLevelTested] = useState(false);
  const [records, setRecords] = useState<RunRecord[]>([]);
  const [shoes, setShoes] = useState<RunningShoe[]>([]);
  const [myCourses, setMyCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [editModal, setEditModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [recordModalVisible, setRecordModalVisible] = useState(false);
  const [courseModalVisible, setCourseModalVisible] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      const [profile, { records: recs }, shoeList, courseList] = await Promise.all([
        getMe(), getRecords(0, 200), getShoes(), fetchCourses({ size: 100 }),
      ]);
      setName(profile.name);
      setLevelTested(profile.levelTested);
      setEditName(profile.name);
      setRecords(recs);
      setShoes(shoeList);
      setMyCourses(courseList);
    } catch {
      showToast('프로필을 불러오지 못했어요.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { void loadProfile(); }, [loadProfile]);

  const totalDistance = records.reduce((s, r) => s + r.distance, 0);
  const kmLevel = getKmLevel(totalDistance);
  const sortedRecords = [...records].sort((a, b) => b.startTime.localeCompare(a.startTime));

  async function saveEditName() {
    if (!editName.trim()) { showToast('이름을 입력해주세요.', 'error'); return; }
    try {
      await updateProfile({ userName: editName.trim() });
      setName(editName.trim());
      setEditModal(false);
      showToast('프로필이 업데이트됐어요.');
    } catch {
      showToast('업데이트에 실패했어요.', 'error');
    }
  }

  async function handleLogout() {
    await logout();
    navigation.getParent()?.getParent()?.navigate('Login' as never);
  }

  const menuItems = [
    {
      label: '러닝 테스트',
      value: levelTested ? '완료됨' : '테스트 하기',
      icon: 'timer-outline' as const,
      onPress: () => navigation.navigate('LevelTest'),
    },
    {
      label: '신발 모아보기',
      value: `${shoes.length}개`,
      icon: 'footsteps-outline' as const,
      onPress: () => navigation.navigate('Shoes'),
    },
    {
      label: '기록 모아보기',
      value: `${records.length}개`,
      icon: 'documents-outline' as const,
      onPress: () => setRecordModalVisible(true),
    },
    {
      label: '내가 등록한 코스',
      value: `${myCourses.length}개`,
      icon: 'map-outline' as const,
      onPress: () => setCourseModalVisible(true),
    },
    {
      label: '로그아웃',
      value: '로그아웃',
      icon: 'log-out-outline' as const,
      onPress: handleLogout,
    },
    {
      label: '관리자 문의',
      value: '이메일 문의',
      icon: 'mail-outline' as const,
      onPress: () => Linking.openURL('mailto:support@shaperun.app'),
    },
    {
      label: '탈퇴',
      value: '계정 삭제',
      icon: 'trash-outline' as const,
      danger: true,
      onPress: () =>
        Alert.alert('탈퇴 확인', '정말 탈퇴하시겠어요? 모든 기록이 삭제됩니다.', [
          { text: '취소', style: 'cancel' },
          { text: '탈퇴', style: 'destructive', onPress: async () => {
            try { await deleteAccount(); navigation.getParent()?.getParent()?.navigate('Login' as never); }
            catch { showToast('탈퇴에 실패했어요.', 'error'); }
          }},
        ]),
    },
  ];

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top bar */}
        <View style={styles.topBar}>
          <TouchableOpacity activeOpacity={0.7} onPress={() => showToast('설정은 준비 중이에요.', 'info')}>
            <Ionicons name="settings-outline" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Profile */}
        <View style={styles.profileSection}>
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{name.charAt(0)}</Text>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.statCell}>
                <Text style={styles.statValue}>{formatDistance(totalDistance)}</Text>
                <Text style={styles.statLabel}>km</Text>
              </View>
              <View style={styles.statCell}>
                <Text style={styles.statValue}>{records.length}</Text>
                <Text style={styles.statLabel}>기록</Text>
              </View>
              <View style={styles.statCell}>
                <Text style={styles.statValue}>{myCourses.length}</Text>
                <Text style={styles.statLabel}>코스</Text>
              </View>
              <View style={styles.statCell}>
                <Text style={styles.statValue}>{shoes.length}</Text>
                <Text style={styles.statLabel}>신발</Text>
              </View>
            </View>
          </View>

          <Text style={styles.profileName}>{name}</Text>

          {/* 등급 + 진행바 */}
          <View style={styles.levelBox}>
            <View style={styles.levelRow}>
              <View style={[styles.levelDot, { backgroundColor: kmLevel.color }]} />
              <Text style={styles.levelLabel}>{kmLevel.label}</Text>
              <Text style={styles.levelKm}>{formatDistance(totalDistance)}km</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${kmLevel.progress * 100}%`, backgroundColor: kmLevel.color }]} />
            </View>
            {kmLevel.next ? (
              <Text style={styles.levelNext}>{kmLevel.next.label}까지 {Math.ceil(kmLevel.remaining)}km 남았어요</Text>
            ) : (
              <Text style={styles.levelNext}>최고 등급 달성!</Text>
            )}
          </View>

          <TouchableOpacity style={styles.editBtn} activeOpacity={0.8} onPress={() => { setEditName(name); setEditModal(true); }}>
            <Text style={styles.editBtnText}>프로필 편집</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />

        {/* Menu */}
        <View style={styles.menuPanel}>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={styles.menuItem}
              activeOpacity={0.75}
              onPress={item.onPress}
            >
              <View style={styles.menuLeft}>
                <Ionicons name={item.icon} size={18} color={item.danger ? colors.danger : colors.text} />
                <Text style={[styles.menuTitle, item.danger && styles.menuTitleDanger]}>{item.label}</Text>
              </View>
              <View style={styles.menuRight}>
                <Text style={[styles.menuValue, item.danger && styles.menuTitleDanger]}>{item.value}</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.line} />
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <RecordArchiveModal
        visible={recordModalVisible}
        records={sortedRecords}
        totalCount={records.length}
        onClose={() => setRecordModalVisible(false)}
      />

      <CourseArchiveModal
        visible={courseModalVisible}
        courses={myCourses}
        onClose={() => setCourseModalVisible(false)}
        onPressCourse={(course) => {
          setCourseModalVisible(false);
          navigation.getParent()?.navigate('Course', {
            screen: 'CourseDetail',
            params: { courseId: course.id, course },
          } as never);
        }}
        onDeleteCourse={async (courseId) => {
          try {
            await deleteCourse(courseId);
            setMyCourses((prev) => prev.filter((c) => c.id !== courseId));
            showToast('코스가 삭제됐어요.');
          } catch {
            showToast('삭제에 실패했어요.', 'error');
          }
        }}
      />

      {/* 프로필 편집 모달 */}
      <Modal visible={editModal} transparent animationType="fade" onRequestClose={() => setEditModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setEditModal(false)} />
        <View style={styles.editSheet}>
          <Text style={styles.editSheetTitle}>프로필 편집</Text>
          <Text style={styles.editSheetLabel}>이름</Text>
          <TextInput
            style={styles.editInput}
            value={editName}
            onChangeText={setEditName}
            placeholder="이름을 입력하세요"
            placeholderTextColor={colors.subtext}
            maxLength={20}
            autoFocus
          />
          <View style={styles.editBtnRow}>
            <TouchableOpacity style={styles.editCancelBtn} onPress={() => setEditModal(false)}>
              <Text style={styles.editCancelBtnText}>취소</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.editSaveBtn} onPress={saveEditName}>
              <Text style={styles.editSaveBtnText}>저장</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

function RecordArchiveModal({
  visible,
  records,
  totalCount,
  onClose,
}: {
  visible: boolean;
  records: RunRecord[];
  totalCount: number;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.recordModal, { paddingTop: insets.top + 14 }]}>
        <View style={styles.recordModalTop}>
          <TouchableOpacity style={styles.recordBackButton} activeOpacity={0.72} onPress={onClose}>
            <Ionicons name="chevron-back" size={25} color={colors.text} />
          </TouchableOpacity>
          <View>
            <Text style={styles.recordModalTitle}>기록 모아보기</Text>
            <Text style={styles.recordModalSub}>전체 기록 {totalCount}개</Text>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.recordResults}>
          {records.map((record) => (
            <RecordResultItem key={record.id} record={record} />
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

function CourseArchiveModal({
  visible,
  courses,
  onClose,
  onPressCourse,
  onDeleteCourse,
}: {
  visible: boolean;
  courses: Course[];
  onClose: () => void;
  onPressCourse: (course: Course) => void;
  onDeleteCourse: (courseId: number) => Promise<void>;
}) {
  const insets = useSafeAreaInsets();

  const confirmDelete = (course: Course) => {
    Alert.alert('코스 삭제', `"${course.name}" 코스를 삭제할까요?`, [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: () => void onDeleteCourse(course.id) },
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.recordModal, { paddingTop: insets.top + 14 }]}>
        <View style={styles.recordModalTop}>
          <TouchableOpacity style={styles.recordBackButton} activeOpacity={0.72} onPress={onClose}>
            <Ionicons name="chevron-back" size={25} color={colors.text} />
          </TouchableOpacity>
          <View>
            <Text style={styles.recordModalTitle}>내가 등록한 코스</Text>
            <Text style={styles.recordModalSub}>전체 {courses.length}개</Text>
          </View>
        </View>

        {courses.length === 0 ? (
          <View style={styles.courseEmptyWrap}>
            <Ionicons name="map-outline" size={48} color={colors.line} />
            <Text style={styles.courseEmptyText}>아직 등록한 코스가 없어요</Text>
            <Text style={styles.courseEmptySubText}>달리기 완료 후 코스를 등록해보세요</Text>
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.recordResults}>
            {courses.map((course) => (
              <TouchableOpacity
                key={course.id}
                style={styles.courseResultRow}
                activeOpacity={0.75}
                onPress={() => onPressCourse(course)}
              >
                <View style={styles.courseResultIcon}>
                  <Ionicons name="navigate-outline" size={22} color={colors.primary} />
                </View>
                <View style={styles.courseResultText}>
                  <Text style={styles.courseResultName} numberOfLines={1}>{course.name}</Text>
                  <Text style={styles.courseResultMeta}>
                    {course.region || '위치 미지정'} · {formatDistance(course.distance)}km
                  </Text>
                  <View style={styles.courseResultMetrics}>
                    <View style={styles.recordMetricPill}>
                      <Ionicons name="people-outline" size={12} color={colors.subtext} />
                      <Text style={styles.recordMetricText}>{course.runCount}회 완주</Text>
                    </View>
                    {course.gradeByUser > 0 && (
                      <View style={styles.recordMetricPill}>
                        <Ionicons name="star" size={12} color="#F59E0B" />
                        <Text style={styles.recordMetricText}>{course.gradeByUser.toFixed(1)}</Text>
                      </View>
                    )}
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.courseDeleteBtn}
                  activeOpacity={0.7}
                  onPress={() => confirmDelete(course)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

function RecordResultItem({ record }: { record: RunRecord }) {
  return (
    <View style={styles.recordResultRow}>
      <View style={styles.recordResultFallback}>
        <Ionicons name="walk-outline" size={24} color={colors.subtext} />
      </View>

      <View style={styles.recordResultText}>
        <Text style={styles.recordResultDate}>{formatRecordDate(record.startTime)} {record.startTime.split('T')[1]?.slice(0, 5)}</Text>
        <Text style={styles.recordResultName} numberOfLines={1}>{record.courseName ?? '자유 달리기'}</Text>
        <Text style={styles.recordResultMeta} numberOfLines={1}>
          {getRunType(record)} · {record.district ?? '위치 미지정'} · {formatDuration(record.elapsedTime)}
        </Text>
        <View style={styles.recordResultMetrics}>
          <View style={styles.recordMetricPill}>
            <Ionicons name="walk-outline" size={12} color={colors.subtext} />
            <Text style={styles.recordMetricText}>{formatDistance(record.distance)}km</Text>
          </View>
          <View style={styles.recordMetricPill}>
            <Ionicons name="speedometer-outline" size={12} color={colors.subtext} />
            <Text style={styles.recordMetricText}>{formatPaceSeconds(record.averagePace)}/km</Text>
          </View>
        </View>
      </View>

      <Ionicons name="chevron-forward" size={18} color="#C7CCD1" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.card },
  content: { paddingBottom: 48 },

  topBar: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 20, paddingBottom: 8 },

  profileSection: { paddingHorizontal: 20, paddingBottom: 28 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 20, marginBottom: 16 },
  avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.mutedCard, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 28, fontWeight: '700', color: colors.text },
  statsRow: { flex: 1, flexDirection: 'row' },
  statCell: { flex: 1, alignItems: 'center', gap: 6 },
  statValue: { fontSize: 20, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 12, color: colors.subtext, fontWeight: '500' },

  profileName: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 14 },

  levelBox: { backgroundColor: colors.mutedCard, borderRadius: 16, padding: 14, gap: 8, marginBottom: 18 },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  levelDot: { width: 10, height: 10, borderRadius: 5 },
  levelLabel: { fontSize: 14, fontWeight: '700', color: colors.text, flex: 1 },
  levelKm: { fontSize: 13, fontWeight: '600', color: colors.subtext },
  progressTrack: { height: 6, borderRadius: 999, backgroundColor: colors.line, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 999 },
  levelNext: { fontSize: 12, color: colors.subtext },

  editBtn: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  editBtnText: { fontSize: 15, fontWeight: '600', color: colors.text },

  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginHorizontal: 20, marginBottom: 8 },

  menuPanel: { paddingHorizontal: 20 },
  menuItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingVertical: 18 },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  menuTitle: { fontSize: 15, fontWeight: '500', color: colors.text },
  menuTitleDanger: { color: colors.danger },
  menuRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  menuValue: { fontSize: 14, color: colors.subtext, fontWeight: '500' },

  recordModal: { flex: 1, backgroundColor: colors.card, paddingHorizontal: 20 },
  recordModalTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 18 },
  recordBackButton: { width: 34, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  recordModalTitle: { fontSize: 21, lineHeight: 28, fontWeight: '900', color: colors.text },
  recordModalSub: { marginTop: 2, fontSize: 12, lineHeight: 17, fontWeight: '700', color: colors.subtext },
  recordResults: { paddingBottom: 36, gap: 12 },
  recordResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    padding: 10,
    backgroundColor: colors.card,
  },
  recordResultFallback: { width: 68, height: 68, borderRadius: 12, backgroundColor: colors.mutedCard, alignItems: 'center', justifyContent: 'center' },
  recordResultText: { flex: 1, gap: 3 },
  recordResultDate: { fontSize: 11, lineHeight: 15, fontWeight: '800', color: '#A7ADB4' },
  recordResultName: { fontSize: 15, lineHeight: 20, fontWeight: '900', color: colors.text },
  recordResultMeta: { fontSize: 12, lineHeight: 17, fontWeight: '700', color: colors.subtext },
  recordResultMetrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  recordMetricPill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, backgroundColor: colors.mutedCard, paddingHorizontal: 8, paddingVertical: 5 },
  recordMetricText: { fontSize: 11, lineHeight: 15, fontWeight: '800', color: colors.subtext },

  courseEmptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  courseEmptyText: { fontSize: 16, fontWeight: '700', color: colors.subtext },
  courseEmptySubText: { fontSize: 13, color: colors.subtext },
  courseResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    padding: 14,
    backgroundColor: colors.card,
  },
  courseResultIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.mutedCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  courseResultText: { flex: 1, gap: 3 },
  courseResultName: { fontSize: 15, lineHeight: 20, fontWeight: '800', color: colors.text },
  courseResultMeta: { fontSize: 12, lineHeight: 17, fontWeight: '500', color: colors.subtext },
  courseResultMetrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  courseDeleteBtn: { paddingHorizontal: 4 },

  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  editSheet: {
    position: 'absolute', left: 24, right: 24,
    top: '35%',
    backgroundColor: colors.card, borderRadius: 20, padding: 24, gap: 12,
  },
  editSheetTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  editSheetLabel: { fontSize: 13, fontWeight: '600', color: colors.subtext },
  editInput: { backgroundColor: colors.mutedCard, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, color: colors.text },
  editBtnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  editCancelBtn: { flex: 1, borderRadius: 12, borderWidth: 1, borderColor: colors.line, paddingVertical: 13, alignItems: 'center' },
  editCancelBtnText: { fontSize: 15, fontWeight: '600', color: colors.subtext },
  editSaveBtn: { flex: 1, borderRadius: 12, backgroundColor: colors.primary, paddingVertical: 13, alignItems: 'center' },
  editSaveBtnText: { fontSize: 15, fontWeight: '700', color: colors.card },
});
