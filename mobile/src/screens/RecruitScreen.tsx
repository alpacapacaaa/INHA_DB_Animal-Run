import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getRooms, joinRoom, requestJoin } from '../api/rooms';
import { getStoredUserId } from '../api/auth';
import type { Room } from '../types';
import { colors } from '../theme';
import { useToast } from '../components/Toast';
import type { RecruitStackScreenProps } from '../navigation/types';

type Props = RecruitStackScreenProps<'RecruitHome'>;


function formatPace(pace: number): string {
  if (!pace || pace <= 0) return '--';
  const min = Math.floor(pace / 60);
  const sec = String(pace % 60).padStart(2, '0');
  return `${min}'${sec}"`;
}

function MemberDots({ count, max }: { count: number; max: number }) {
  return (
    <View style={dotStyles.row}>
      {Array.from({ length: max }).map((_, i) => (
        <View
          key={i}
          style={[dotStyles.dot, i < count ? dotStyles.dotFilled : dotStyles.dotEmpty]}
        />
      ))}
    </View>
  );
}

const dotStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4, flexWrap: 'wrap', maxWidth: 120 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotFilled: { backgroundColor: colors.accent },
  dotEmpty: { backgroundColor: '#E5E5EA' },
});

function InviteCodeChip({ code }: { code: string }) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await Clipboard.setStringAsync(code);
    setCopied(true);
    showToast('초대 코드를 복사했어요.');
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <TouchableOpacity style={styles.inviteChip} onPress={handleCopy} activeOpacity={0.75}>
      <Ionicons name="key-outline" size={13} color={copied ? colors.accentDeep : colors.subtext} />
      <Text style={[styles.inviteCode, copied && { color: colors.accentDeep }]}>{code}</Text>
      <Ionicons
        name={copied ? 'checkmark' : 'copy-outline'}
        size={13}
        color={copied ? colors.accentDeep : colors.subtext}
      />
    </TouchableOpacity>
  );
}

function RoomCard({ room, onPress, myId }: { room: Room; onPress: () => void; myId: string }) {
  const isHost = room.members.find((m) => m.id === myId)?.role === 'host';
  const hostMember = room.members.find((m) => m.role === 'host');
  const hasPending = isHost && room.pendingRequests.length > 0;

  return (
    <TouchableOpacity style={[styles.card, isHost && styles.cardHost]} onPress={onPress} activeOpacity={0.87}>
      {/* 상단 행: 제목 + 참가 방식 아이콘 */}
      <View style={styles.cardTop}>
        <View style={{ flex: 1, gap: 3 }}>
          <View style={styles.titleRow}>
            {isHost && (
              <View style={styles.hostBadge}>
                <Text style={styles.hostBadgeText}>방장</Text>
              </View>
            )}
            <Text style={styles.cardTitle} numberOfLines={1}>{room.title}</Text>
          </View>
          <Text style={styles.hostName}>
            {hostMember?.name} · {room.scheduleDays}
          </Text>
        </View>
        <View style={styles.joinTypeBadge}>
          <Ionicons
            name={room.joinType === 'password' ? 'lock-closed' : 'people'}
            size={13}
            color={colors.subtext}
          />
          <Text style={styles.joinTypeBadgeText}>
            {room.joinType === 'password' ? '비번' : '수락'}
          </Text>
        </View>
      </View>

      {/* 중간: 페이스 + 인원 도트 */}
      <View style={styles.cardMid}>
        <View style={styles.metaItem}>
          <Ionicons name="speedometer-outline" size={13} color={colors.subtext} />
          <Text style={styles.metaText}>{formatPace(room.pace)}/km</Text>
        </View>
        {room.courseName && (
          <View style={styles.metaItem}>
            <Ionicons name="map-outline" size={13} color={colors.subtext} />
            <Text style={styles.metaText}>{room.courseName}</Text>
          </View>
        )}
      </View>

      <View style={styles.cardBottom}>
        <View style={styles.memberInfo}>
          <MemberDots count={room.members.length} max={room.maxParticipants} />
          <Text style={styles.memberCount}>{room.members.length}/{room.maxParticipants}명</Text>
        </View>
        {hasPending && (
          <View style={styles.pendingBadge}>
            <Ionicons name="person-add-outline" size={12} color="#92400E" />
            <Text style={styles.pendingBadgeText}>요청 {room.pendingRequests.length}건</Text>
          </View>
        )}
      </View>

      {/* 입장 버튼 */}
      <View style={styles.enterRow}>
        <TouchableOpacity style={styles.enterBtn} onPress={onPress}>
          <Text style={styles.enterBtnText}>입장하기</Text>
          <Ionicons name="chevron-forward" size={15} color="#fff" />
        </TouchableOpacity>
        {isHost && <InviteCodeChip code={room.inviteCode} />}
      </View>
    </TouchableOpacity>
  );
}

export default function RecruitScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [myId, setMyId] = useState('');

  const loadRooms = useCallback(async () => {
    try {
      setLoading(true);
      const [data, userId] = await Promise.all([getRooms(), getStoredUserId()]);
      setRooms(data);
      setMyId(userId);
    } catch {
      showToast('방 목록을 불러오지 못했어요.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { void loadRooms(); }, [loadRooms]);

  // 방 참가 모달
  const [joinModal, setJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinPw, setJoinPw] = useState('');
  const [joinStep, setJoinStep] = useState<'code' | 'password' | 'pending'>('code');
  const [foundRoom, setFoundRoom] = useState<Room | null>(null);

  function resetJoinModal() {
    setJoinModal(false);
    setJoinCode('');
    setJoinPw('');
    setJoinStep('code');
    setFoundRoom(null);
  }

  function handleCodeSubmit() {
    const code = joinCode.trim().toUpperCase();
    const room = rooms.find((r) => r.inviteCode === code);
    if (!room) {
      showToast('초대 코드를 찾을 수 없어요.', 'error');
      return;
    }
    if (room.members.some((m) => m.id === myId)) {
      showToast('이미 참가 중인 방이에요.');
      resetJoinModal();
      return;
    }
    setFoundRoom(room);
    if (room.joinType === 'password') {
      setJoinStep('password');
    } else {
      void requestJoin(room.id)
        .then(() => { setJoinStep('pending'); })
        .catch(() => showToast('참가 신청에 실패했어요.', 'error'));
    }
  }

  function handlePasswordSubmit() {
    if (!foundRoom) return;
    void joinRoom(foundRoom.id, joinPw)
      .then(() => {
        showToast('참가했어요!');
        resetJoinModal();
        void loadRooms();
      })
      .catch(() => showToast('비밀번호가 틀렸어요.', 'error'));
  }

  const myRooms = rooms.filter((r) => r.members.some((m) => m.id === myId));

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 헤더 */}
        <View style={styles.header}>
          <View>
            <Text style={styles.pageTitle}>모집</Text>
          </View>
          <TouchableOpacity
            style={styles.createBtn}
            onPress={() => navigation.navigate('CreateRoom')}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.createBtnText}>방 만들기</Text>
          </TouchableOpacity>
        </View>

        {/* 방 참가하기 CTA */}
        <TouchableOpacity style={styles.joinCTA} onPress={() => setJoinModal(true)} activeOpacity={0.88}>
          <View style={styles.joinCTALeft}>
            <View style={styles.joinCTAIcon}>
              <Ionicons name="enter-outline" size={20} color={colors.text} />
            </View>
            <View>
              <Text style={styles.joinCTATitle}>초대 코드로 방 참가하기</Text>
              <Text style={styles.joinCTADesc}>방장에게 코드를 받아 입장하세요</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
        </TouchableOpacity>

        {/* 내 방 목록 */}
        {myRooms.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Ionicons name="people-outline" size={48} color="#D1D1D6" />
            <Text style={styles.emptyTitle}>참가 중인 방이 없어요</Text>
            <Text style={styles.emptyDesc}>방을 만들거나 초대 코드로 참가해보세요.</Text>
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>내 방</Text>
            {myRooms.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                onPress={() => navigation.navigate('RoomDetail', { roomId: room.id })}
                myId={myId}
              />
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* 방 참가 모달 */}
      <Modal visible={joinModal} transparent animationType="slide" onRequestClose={resetJoinModal}>
        <Pressable style={styles.backdrop} onPress={resetJoinModal} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 32 }]}>
          <View style={styles.sheetHandle} />

          {joinStep === 'code' && (
            <>
              <Text style={styles.sheetTitle}>방 참가하기</Text>
              <Text style={styles.sheetDesc}>방장에게 받은 초대 코드를 입력하세요.</Text>
              <TextInput
                style={styles.sheetInput}
                placeholder="초대 코드 (예: FIRE)"
                placeholderTextColor="#C7C7CC"
                value={joinCode}
                onChangeText={setJoinCode}
                autoCapitalize="characters"
                returnKeyType="next"
                onSubmitEditing={handleCodeSubmit}
              />
              <TouchableOpacity style={styles.sheetPrimaryBtn} onPress={handleCodeSubmit}>
                <Text style={styles.sheetPrimaryBtnText}>다음</Text>
              </TouchableOpacity>
            </>
          )}

          {joinStep === 'password' && foundRoom && (
            <>
              <Text style={styles.sheetTitle}>비밀번호 입력</Text>
              <Text style={styles.sheetDesc}>{foundRoom.title}</Text>
              <TextInput
                style={styles.sheetInput}
                placeholder="비밀번호"
                placeholderTextColor="#C7C7CC"
                value={joinPw}
                onChangeText={setJoinPw}
                secureTextEntry
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handlePasswordSubmit}
              />
              <TouchableOpacity style={styles.sheetPrimaryBtn} onPress={handlePasswordSubmit}>
                <Text style={styles.sheetPrimaryBtnText}>입장</Text>
              </TouchableOpacity>
            </>
          )}

          {joinStep === 'pending' && foundRoom && (
            <>
              <View style={styles.pendingResult}>
                <Ionicons name="hourglass-outline" size={44} color={colors.subtext} />
                <Text style={styles.sheetTitle}>{foundRoom.title}</Text>
                <Text style={styles.sheetDesc}>
                  방장에게 참가 신청을 보냈어요.{'\n'}수락되면 방에 입장할 수 있어요.
                </Text>
              </View>
              <TouchableOpacity style={styles.sheetPrimaryBtn} onPress={resetJoinModal}>
                <Text style={styles.sheetPrimaryBtnText}>확인</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, gap: 28 },

  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  pageTitle: { fontSize: 36, fontFamily: 'Pretendard-Bold', color: colors.text, letterSpacing: -0.8, lineHeight: 44 },
  createBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.text, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 9, marginBottom: 4,
  },
  createBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },

  // 방 참가 CTA
  joinCTA: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderWidth: 1.5, borderColor: '#E5E5EA', borderRadius: 16,
    paddingHorizontal: 16, paddingVertical: 14,
  },
  joinCTALeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  joinCTAIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#F2F2F7', justifyContent: 'center', alignItems: 'center',
  },
  joinCTATitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  joinCTADesc: { fontSize: 12, color: colors.subtext, marginTop: 2 },

  section: { gap: 14 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: colors.subtext, letterSpacing: 0.3 },

  // 방 카드
  card: {
    borderRadius: 18, borderWidth: 1, borderColor: '#E5E5EA',
    backgroundColor: '#fff', padding: 18, gap: 14,
  },
  cardHost: { borderColor: colors.accent, borderWidth: 1.5 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  hostBadge: {
    backgroundColor: colors.accent + '22', borderRadius: 6,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  hostBadgeText: { fontSize: 11, fontWeight: '700', color: colors.accentDeep },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text, flex: 1 },
  hostName: { fontSize: 13, color: colors.subtext },
  joinTypeBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: '#F2F2F7', borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  joinTypeBadgeText: { fontSize: 11, fontWeight: '600', color: colors.subtext },

  cardMid: { flexDirection: 'row', gap: 16 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, color: colors.subtext },

  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  memberInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  memberCount: { fontSize: 12, color: colors.subtext, fontWeight: '600' },
  pendingBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#FFFBEB', borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  pendingBadgeText: { fontSize: 11, fontWeight: '700', color: '#92400E' },

  enterRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  enterBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 4, backgroundColor: colors.text, borderRadius: 13, paddingVertical: 13,
  },
  enterBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  inviteChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#F2F2F7', borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 8,
  },
  inviteCode: { fontSize: 13, fontWeight: '800', color: colors.subtext, letterSpacing: 1.5 },

  // 빈 상태
  emptyWrap: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#1C1C1E' },
  emptyDesc: { fontSize: 14, color: colors.subtext, textAlign: 'center', lineHeight: 20 },

  // 모달 시트
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 24, paddingTop: 16, gap: 16,
  },
  sheetHandle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: '#E5E5EA', alignSelf: 'center', marginBottom: 8,
  },
  sheetTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  sheetDesc: { fontSize: 14, color: colors.subtext, lineHeight: 20, marginTop: -8 },
  sheetInput: {
    backgroundColor: '#F2F2F7', borderRadius: 13,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 16, color: colors.text,
  },
  sheetPrimaryBtn: {
    backgroundColor: colors.text, borderRadius: 14,
    paddingVertical: 16, alignItems: 'center',
  },
  sheetPrimaryBtnText: { fontSize: 16, fontWeight: '800', color: '#fff' },
  pendingResult: { alignItems: 'center', gap: 10, paddingVertical: 20 },
});
