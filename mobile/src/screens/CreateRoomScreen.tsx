import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { mockCourses } from '../data/mockData';
import type { Room } from '../types';
import { colors } from '../theme';
import { useToast } from '../components/Toast';
import type { RecruitStackScreenProps } from '../navigation/types';

type Props = RecruitStackScreenProps<'CreateRoom'>;
type JoinType = 'password' | 'approval';

const MY_ID = 'user1';
const MY_NAME = '백선웅';

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];

export default function CreateRoomScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [paceMin, setPaceMin] = useState('5');
  const [paceSec, setPaceSec] = useState('30');
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [meetTime, setMeetTime] = useState('07:00');
  const [maxParticipants, setMaxParticipants] = useState('6');
  const [joinType, setJoinType] = useState<JoinType>('password');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [courseModal, setCourseModal] = useState(false);
  const [courseSearch, setCourseSearch] = useState('');

  const selectedCourse = mockCourses.find((c) => c.id === selectedCourseId);

  function toggleDay(day: string) {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  }

  function incrementMax() {
    const n = parseInt(maxParticipants) || 2;
    if (n < 20) setMaxParticipants(String(n + 1));
  }
  function decrementMax() {
    const n = parseInt(maxParticipants) || 2;
    if (n > 2) setMaxParticipants(String(n - 1));
  }

  function validate(): string | null {
    if (!title.trim()) return '방 이름을 입력해주세요.';
    if (joinType === 'password' && !password.trim()) return '비밀번호를 입력해주세요.';
    if (selectedDays.length === 0) return '만남 요일을 하나 이상 선택해주세요.';
    const min = parseInt(paceMin);
    const sec = parseInt(paceSec);
    if (isNaN(min) || min < 3 || min > 12) return '페이스 분을 3~12 사이로 입력해주세요.';
    if (isNaN(sec) || sec < 0 || sec > 59) return '페이스 초를 0~59 사이로 입력해주세요.';
    return null;
  }

  function handleCreate() {
    const err = validate();
    if (err) { showToast(err); return; }

    const paceNum = parseInt(paceMin) + parseInt(paceSec) / 60;
    const scheduleLabel = `${selectedDays.join('·')}요일 ${meetTime}`;

    const newRoom: Room = {
      id: `room-${Date.now()}`,
      inviteCode: Math.random().toString(36).slice(2, 6).toUpperCase(),
      title: title.trim(),
      courseId: selectedCourseId ?? undefined,
      courseName: selectedCourse?.name,
      pace: paceNum,
      scheduleDays: scheduleLabel,
      maxParticipants: parseInt(maxParticipants) || 6,
      joinType,
      password: joinType === 'password' ? password.trim() : undefined,
      pendingRequests: [],
      createdAt: new Date().toISOString().slice(0, 10),
      members: [{ id: MY_ID, name: MY_NAME, role: 'host' }],
      notices: [
        {
          id: `n-${Date.now()}`,
          senderId: 'system',
          senderName: '',
          text: '방이 개설됐어요.',
          sentAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
          isSystem: true,
        },
      ],
      votes: [],
    };

    // In a real app, push to server. Here just go back with the new room passed via navigation or global state.
    void newRoom;
    showToast('방이 생성됐어요!');
    navigation.goBack();
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#fff' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={26} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>번개런 방 만들기</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}>
        {/* 방 이름 */}
        <Section label="방 이름">
          <TextInput
            style={styles.input}
            placeholder="방 이름을 입력하세요"
            placeholderTextColor="#C7C7CC"
            value={title}
            onChangeText={setTitle}
            maxLength={30}
          />
        </Section>

        {/* 코스 선택 */}
        <Section label="코스 선택 (선택)">
          <TouchableOpacity style={styles.coursePickerBtn} onPress={() => setCourseModal(true)} activeOpacity={0.75}>
            <Ionicons name="map-outline" size={18} color={selectedCourse ? colors.primary : '#8E8E93'} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.coursePickerText, selectedCourse && styles.coursePickerTextSelected]}>
                {selectedCourse ? selectedCourse.name : '코스를 검색해서 선택하세요'}
              </Text>
              {selectedCourse && (
                <Text style={styles.coursePickerSub}>
                  {selectedCourse.district} · {selectedCourse.distance}km
                </Text>
              )}
            </View>
            {selectedCourse ? (
              <TouchableOpacity onPress={() => setSelectedCourseId(null)} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color="#C7C7CC" />
              </TouchableOpacity>
            ) : (
              <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
            )}
          </TouchableOpacity>
        </Section>

        {/* 목표 페이스 */}
        <Section label="목표 페이스">
          <View style={styles.paceRow}>
            <TextInput
              style={[styles.input, styles.paceInput]}
              placeholder="5"
              placeholderTextColor="#C7C7CC"
              keyboardType="number-pad"
              value={paceMin}
              onChangeText={setPaceMin}
              maxLength={2}
            />
            <Text style={styles.paceSep}>분</Text>
            <TextInput
              style={[styles.input, styles.paceInput]}
              placeholder="30"
              placeholderTextColor="#C7C7CC"
              keyboardType="number-pad"
              value={paceSec}
              onChangeText={setPaceSec}
              maxLength={2}
            />
            <Text style={styles.paceSep}>초 /km</Text>
          </View>
        </Section>

        {/* 만남 요일 */}
        <Section label="만남 요일">
          <View style={styles.dayRow}>
            {WEEKDAYS.map((day) => (
              <TouchableOpacity
                key={day}
                style={[styles.dayBtn, selectedDays.includes(day) && styles.dayBtnSelected]}
                onPress={() => toggleDay(day)}
              >
                <Text style={[styles.dayBtnText, selectedDays.includes(day) && styles.dayBtnTextSelected]}>
                  {day}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Section>

        {/* 만남 시간 */}
        <Section label="만남 시간">
          <TextInput
            style={styles.input}
            placeholder="07:00"
            placeholderTextColor="#C7C7CC"
            value={meetTime}
            onChangeText={setMeetTime}
            keyboardType="numbers-and-punctuation"
            maxLength={5}
          />
        </Section>

        {/* 최대 인원 */}
        <Section label="최대 인원">
          <View style={styles.stepperRow}>
            <TouchableOpacity style={styles.stepperBtn} onPress={decrementMax}>
              <Ionicons name="remove" size={20} color={colors.primary} />
            </TouchableOpacity>
            <Text style={styles.stepperValue}>{maxParticipants}명</Text>
            <TouchableOpacity style={styles.stepperBtn} onPress={incrementMax}>
              <Ionicons name="add" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </Section>

        {/* 참가 방식 */}
        <Section label="참가 방식">
          <View style={styles.joinTypeRow}>
            <TouchableOpacity
              style={[styles.joinTypeBtn, joinType === 'password' && styles.joinTypeBtnActive]}
              onPress={() => setJoinType('password')}
            >
              <Ionicons
                name="lock-closed-outline"
                size={16}
                color={joinType === 'password' ? '#fff' : '#8E8E93'}
              />
              <Text style={[styles.joinTypeBtnText, joinType === 'password' && styles.joinTypeBtnTextActive]}>
                비밀번호
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.joinTypeBtn, joinType === 'approval' && styles.joinTypeBtnActive]}
              onPress={() => setJoinType('approval')}
            >
              <Ionicons
                name="person-add-outline"
                size={16}
                color={joinType === 'approval' ? '#fff' : '#8E8E93'}
              />
              <Text style={[styles.joinTypeBtnText, joinType === 'approval' && styles.joinTypeBtnTextActive]}>
                방장 수락
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.hint}>
            {joinType === 'password'
              ? '비밀번호를 알고 있으면 즉시 입장해요.'
              : '참가 신청 후 방장이 수락하면 입장할 수 있어요.'}
          </Text>
        </Section>

        {/* 비밀번호 (비밀번호 방일 때만) */}
        {joinType === 'password' && (
        <Section label="비밀번호">
          <View style={styles.passwordRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="비밀번호를 설정하세요"
              placeholderTextColor="#C7C7CC"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              maxLength={20}
            />
            <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword((p) => !p)}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#8E8E93" />
            </TouchableOpacity>
          </View>
          <Text style={styles.hint}>함께 달릴 지인에게만 비밀번호를 공유하세요.</Text>
        </Section>
        )}

        {/* Create button */}
        <TouchableOpacity style={styles.createBtn} onPress={handleCreate}>
          <Text style={styles.createBtnText}>방 만들기</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* 코스 검색 모달 */}
      <Modal
        visible={courseModal}
        transparent
        animationType="slide"
        presentationStyle="overFullScreen"
        statusBarTranslucent
        onRequestClose={() => setCourseModal(false)}
      >
        <View style={styles.modalContainer}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setCourseModal(false)} />
          <View style={[styles.courseSheetInner, { paddingBottom: insets.bottom + 8 }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>코스 선택</Text>

            {/* 검색창 */}
            <View style={styles.searchBar}>
              <Ionicons name="search" size={16} color="#8E8E93" />
              <TextInput
                style={styles.searchInput}
                placeholder="코스 이름 또는 지역 검색"
                placeholderTextColor="#C7C7CC"
                value={courseSearch}
                onChangeText={setCourseSearch}
                autoFocus
                returnKeyType="search"
              />
              {courseSearch.length > 0 && (
                <TouchableOpacity onPress={() => setCourseSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#C7C7CC" />
                </TouchableOpacity>
              )}
            </View>

            {/* 없음 옵션 */}
            <TouchableOpacity
              style={[styles.courseRow, !selectedCourseId && styles.courseRowSelected]}
              onPress={() => { setSelectedCourseId(null); setCourseSearch(''); setCourseModal(false); }}
            >
              <View style={styles.courseRowInfo}>
                <Text style={styles.courseRowName}>선택 안 함</Text>
                <Text style={styles.courseRowMeta}>코스 없이 자유롭게 달려요</Text>
              </View>
              {!selectedCourseId && <Ionicons name="checkmark" size={18} color={colors.primary} />}
            </TouchableOpacity>

            {/* 코스 목록 */}
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {mockCourses
                .filter((c) => {
                  const q = courseSearch.toLowerCase();
                  return q === '' || c.name.toLowerCase().includes(q) || c.district.toLowerCase().includes(q) || c.region.toLowerCase().includes(q);
                })
                .map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.courseRow, selectedCourseId === c.id && styles.courseRowSelected]}
                    onPress={() => { setSelectedCourseId(c.id); setCourseSearch(''); setCourseModal(false); }}
                  >
                    <View style={styles.courseRowInfo}>
                      <Text style={styles.courseRowName}>{c.name}</Text>
                      <Text style={styles.courseRowMeta}>{c.district} · {c.distance}km · {c.difficulty}</Text>
                    </View>
                    {selectedCourseId === c.id && <Ionicons name="checkmark" size={18} color={colors.primary} />}
                  </TouchableOpacity>
                ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={sectionStyles.wrap}>
      <Text style={sectionStyles.label}>{label}</Text>
      {children}
    </View>
  );
}

const sectionStyles = StyleSheet.create({
  wrap: { gap: 10, marginBottom: 28 },
  label: { fontSize: 13, fontWeight: '700', color: '#8E8E93', letterSpacing: 0.4, textTransform: 'uppercase' },
});

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
    backgroundColor: '#fff',
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: '#1A1A1A' },
  content: { padding: 24 },

  input: {
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    color: '#1A1A1A',
  },

  coursePickerBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#F2F2F7', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 13,
  },
  coursePickerText: { fontSize: 15, color: '#8E8E93' },
  coursePickerTextSelected: { color: '#1A1A1A', fontWeight: '600' },
  coursePickerSub: { fontSize: 12, color: '#AEAEB2', marginTop: 2 },

  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  courseSheetInner: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 14,
    maxHeight: '90%',
  },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#E5E5EA', alignSelf: 'center', marginBottom: 16 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: '#1A1A1A', marginBottom: 14 },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#F2F2F7', borderRadius: 12,
    paddingHorizontal: 12, paddingVertical: 11, marginBottom: 8,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#1A1A1A' },
  courseRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#F2F2F7',
  },
  courseRowSelected: { backgroundColor: '#F6FEF8', borderRadius: 10, paddingHorizontal: 8 },
  courseRowInfo: { flex: 1 },
  courseRowName: { fontSize: 15, fontWeight: '600', color: '#1A1A1A' },
  courseRowMeta: { fontSize: 12, color: '#8E8E93', marginTop: 2 },

  paceRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  paceInput: { flex: 1, textAlign: 'center' },
  paceSep: { fontSize: 15, color: '#1A1A1A', fontWeight: '500' },

  dayRow: { flexDirection: 'row', gap: 8 },
  dayBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
  },
  dayBtnSelected: { backgroundColor: colors.primary },
  dayBtnText: { fontSize: 13, fontWeight: '700', color: '#8E8E93' },
  dayBtnTextSelected: { color: '#fff' },

  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  stepperBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E8F5EC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperValue: { fontSize: 18, fontWeight: '800', color: '#1A1A1A', minWidth: 48, textAlign: 'center' },

  joinTypeRow: { flexDirection: 'row', gap: 10 },
  joinTypeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: '#E5E5EA',
  },
  joinTypeBtnActive: { backgroundColor: '#1C1C1E', borderColor: '#1C1C1E' },
  joinTypeBtnText: { fontSize: 14, fontWeight: '600', color: '#8E8E93' },
  joinTypeBtnTextActive: { color: '#fff' },
  passwordRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  eyeBtn: { padding: 10 },
  hint: { fontSize: 12, color: '#AEAEB2' },

  createBtn: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: 'center',
    marginTop: 8,
  },
  createBtnText: { fontSize: 17, fontWeight: '800', color: '#fff' },
});
