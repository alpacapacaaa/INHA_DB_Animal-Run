import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
  type DimensionValue,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  getRoomById, leaveRoom, handleJoinRequest, kickMember,
  getNotices, createNotice, deleteNotice as apiDeleteNotice,
  getVotes, createVote, deleteVote as apiDeleteVote,
  castVote as apiCastVote, closeVote as apiCloseVote,
  deleteRoom as apiDeleteRoom,
} from '../api/rooms';
import { getStoredUserId } from '../api/auth';
import type { Room, RoomVote } from '../types';
import { colors } from '../theme';
import { useToast } from '../components/Toast';
import type { RecruitStackScreenProps } from '../navigation/types';

type Props = RecruitStackScreenProps<'RoomDetail'>;
type Tab = '공지' | '투표' | '멤버';

function initials(name: string): string {
  return name.slice(-1);
}

export default function RoomDetailScreen({ route, navigation }: Props) {
  const { roomId } = route.params;
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const [room, setRoom] = useState<Room | null>(null);
  const [myId, setMyId] = useState('');
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<Tab>('공지');
  const [noticeInput, setNoticeInput] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  const [showNewVoteModal, setShowNewVoteModal] = useState(false);
  const [newVoteQuestion, setNewVoteQuestion] = useState('');
  const [newVoteOptions, setNewVoteOptions] = useState(['', '']);

  useEffect(() => {
    async function load() {
      try {
        const [data, userId, notices, votes] = await Promise.all([
          getRoomById(roomId),
          getStoredUserId(),
          getNotices(roomId),
          getVotes(roomId),
        ]);
        if (data) {
          setRoom({ ...data, notices, votes });
        }
        setMyId(userId);
      } catch {
        showToast('방 정보를 불러오지 못했어요.', 'error');
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [roomId, showToast]);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!room) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.subtext }}>방을 찾을 수 없어요.</Text>
      </View>
    );
  }

  const isHost = room.members.find((m) => m.id === myId)?.role === 'host';

  // ── 공지 ──
  async function postNotice() {
    const text = noticeInput.trim();
    if (!text) return;
    try {
      const notice = await createNotice(roomId, text);
      setRoom((prev) => prev ? { ...prev, notices: [...prev.notices, notice] } : prev);
      setNoticeInput('');
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch {
      showToast('공지 등록에 실패했어요.', 'error');
    }
  }

  function handleDeleteNotice(noticeId: string) {
    Alert.alert('공지 삭제', '이 공지를 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiDeleteNotice(roomId, noticeId);
            setRoom((prev) => prev ? { ...prev, notices: prev.notices.filter((n) => n.id !== noticeId) } : prev);
          } catch {
            showToast('공지 삭제에 실패했어요.', 'error');
          }
        },
      },
    ]);
  }

  // ── 투표 ──
  function castVote(voteId: string, optionId: string) {
    void apiCastVote(roomId, voteId, optionId)
      .then((updated) => {
        setRoom((prev) => prev
          ? { ...prev, votes: prev.votes.map((v) => (v.id === voteId ? updated : v)) }
          : prev);
      })
      .catch(() => showToast('투표에 실패했어요.', 'error'));
  }

  function closeVote(voteId: string) {
    void apiCloseVote(roomId, voteId)
      .then(() => {
        setRoom((prev) => prev
          ? { ...prev, votes: prev.votes.map((v) => (v.id === voteId ? { ...v, closed: true } : v)) }
          : prev);
        showToast('투표를 종료했어요.');
      })
      .catch(() => showToast('투표 종료에 실패했어요.', 'error'));
  }

  function deleteVote(voteId: string) {
    Alert.alert('투표 삭제', '이 투표를 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiDeleteVote(roomId, voteId);
            setRoom((prev) => prev ? { ...prev, votes: prev.votes.filter((v) => v.id !== voteId) } : prev);
            showToast('투표가 삭제됐어요.');
          } catch {
            showToast('투표 삭제에 실패했어요.', 'error');
          }
        },
      },
    ]);
  }

  function addNewVote() {
    const question = newVoteQuestion.trim();
    const validOptions = newVoteOptions.map((o) => o.trim()).filter(Boolean);
    if (!question || validOptions.length < 2) {
      showToast('질문과 최소 2개의 선택지를 입력해주세요.');
      return;
    }
    void createVote(roomId, question, validOptions)
      .then((newVote: RoomVote) => {
        setRoom((prev) => prev ? { ...prev, votes: [...prev.votes, newVote] } : prev);
        setShowNewVoteModal(false);
        setNewVoteQuestion('');
        setNewVoteOptions(['', '']);
        showToast('투표가 생성됐어요.');
      })
      .catch(() => showToast('투표 생성에 실패했어요.', 'error'));
  }

  // ── 멤버 ──
  function handleKickMember(memberId: string, memberName: string) {
    Alert.alert('멤버 강퇴', `${memberName}님을 강퇴할까요?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '강퇴',
        style: 'destructive',
        onPress: async () => {
          try {
            await kickMember(roomId, memberId);
            setRoom((prev) => prev ? { ...prev, members: prev.members.filter((m) => m.id !== memberId) } : prev);
            showToast(`${memberName}님이 강퇴됐어요.`);
          } catch {
            showToast('강퇴에 실패했어요.', 'error');
          }
        },
      },
    ]);
  }

  function handleLeaveRoom() {
    Alert.alert('방 나가기', '정말 이 방에서 나갈까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '나가기',
        style: 'destructive',
        onPress: async () => {
          try {
            await leaveRoom(roomId);
            navigation.goBack();
          } catch {
            showToast('방 나가기에 실패했어요.', 'error');
          }
        },
      },
    ]);
  }

  function handleDeleteRoom() {
    Alert.alert('방 해체', '방을 해체하면 모든 데이터가 삭제되고 복구할 수 없어요. 계속할까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '해체',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiDeleteRoom(roomId);
            navigation.goBack();
          } catch {
            showToast('방 해체에 실패했어요.', 'error');
          }
        },
      },
    ]);
  }

  function handleAcceptRequest(requestId: string, userName: string) {
    void handleJoinRequest(roomId, requestId, true)
      .then(() => {
        setRoom((prev) => prev ? { ...prev, pendingRequests: prev.pendingRequests.filter((r) => r.id !== requestId) } : prev);
        showToast(`${userName}님의 신청을 수락했어요.`);
      })
      .catch(() => showToast('처리에 실패했어요.', 'error'));
  }

  function handleRejectRequest(requestId: string, userName: string) {
    void handleJoinRequest(roomId, requestId, false)
      .then(() => {
        setRoom((prev) => prev ? { ...prev, pendingRequests: prev.pendingRequests.filter((r) => r.id !== requestId) } : prev);
        showToast(`${userName}님의 신청을 거절했어요.`);
      })
      .catch(() => showToast('처리에 실패했어요.', 'error'));
  }

  function reportMember(memberName: string) {
    Alert.alert('신고', `${memberName}님을 신고할까요?`, [
      { text: '취소', style: 'cancel' },
      { text: '신고', style: 'destructive', onPress: () => showToast('신고가 접수됐어요.') },
    ]);
  }

  const totalVotes = (vote: RoomVote) => vote.options.reduce((s, o) => s + o.count, 0);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#fff' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* 헤더 */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{room.title}</Text>
          <Text style={styles.headerSub}>{room.members.length}명 참가 중</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* 탭 바 */}
      <View style={styles.tabRow}>
        {(['공지', '투표', '멤버'] as Tab[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabBtn, activeTab === tab && styles.tabBtnActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabLabel, activeTab === tab && styles.tabLabelActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ─── 공지 ─── */}
      {activeTab === '공지' && (
        <>
          <ScrollView
            ref={scrollRef}
            style={{ flex: 1 }}
            contentContainerStyle={styles.noticeList}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
          >
            {room.notices.length === 0 && (
              <View style={styles.emptyNotice}>
                <Ionicons name="megaphone-outline" size={40} color="#D1D1D6" />
                <Text style={styles.emptyNoticeText}>
                  {isHost ? '첫 번째 공지를 작성해보세요.' : '아직 공지가 없어요.'}
                </Text>
              </View>
            )}
            {room.notices.map((notice) => {
              if (notice.isSystem) {
                return (
                  <View key={notice.id} style={styles.systemRow}>
                    <Text style={styles.systemText}>{notice.text}</Text>
                  </View>
                );
              }
              return (
                <View key={notice.id} style={styles.noticeCard}>
                  <View style={styles.noticeCardHeader}>
                    <View style={styles.noticeHostIcon}>
                      <Ionicons name="megaphone" size={13} color={colors.accentDeep} />
                    </View>
                    <Text style={styles.noticeAuthor}>방장 공지</Text>
                    <Text style={styles.noticeTime}>{notice.sentAt}</Text>
                    {isHost && (
                      <TouchableOpacity
                        onPress={() => handleDeleteNotice(notice.id)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="trash-outline" size={15} color={colors.danger} />
                      </TouchableOpacity>
                    )}
                  </View>
                  <Text style={styles.noticeBody}>{notice.text}</Text>
                </View>
              );
            })}
          </ScrollView>

          {/* 공지 입력 — 방장만 */}
          {isHost ? (
            <View style={[styles.inputRow, { paddingBottom: insets.bottom + 10 }]}>
              <TextInput
                style={styles.noticeInput}
                placeholder="공지 내용을 입력하세요..."
                placeholderTextColor="#C7C7CC"
                value={noticeInput}
                onChangeText={setNoticeInput}
                multiline
                returnKeyType="send"
                onSubmitEditing={postNotice}
              />
              <TouchableOpacity
                style={[styles.postBtn, !noticeInput.trim() && styles.postBtnDisabled]}
                onPress={postNotice}
                disabled={!noticeInput.trim()}
              >
                <Ionicons name="megaphone" size={18} color="#fff" />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={[styles.readOnlyBar, { paddingBottom: insets.bottom + 10 }]}>
              <Ionicons name="lock-closed-outline" size={14} color="#AEAEB2" />
              <Text style={styles.readOnlyText}>공지는 방장만 작성할 수 있어요</Text>
            </View>
          )}
        </>
      )}

      {/* ─── 투표 ─── */}
      {activeTab === '투표' && (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.voteList}>
          {room.votes.length === 0 && (
            <View style={styles.emptyNotice}>
              <Ionicons name="bar-chart-outline" size={40} color="#D1D1D6" />
              <Text style={styles.emptyNoticeText}>
                {isHost ? '투표를 만들어보세요.' : '아직 투표가 없어요.'}
              </Text>
            </View>
          )}
          {room.votes.map((vote) => {
            const total = totalVotes(vote);
            return (
              <View key={vote.id} style={styles.voteCard}>
                <View style={styles.voteCardHeader}>
                  <Text style={styles.voteQuestion}>{vote.question}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    {vote.closed ? (
                      <View style={styles.closedPill}>
                        <Text style={styles.closedPillText}>종료</Text>
                      </View>
                    ) : isHost ? (
                      <TouchableOpacity onPress={() => closeVote(vote.id)}>
                        <Text style={styles.closeVoteBtn}>종료</Text>
                      </TouchableOpacity>
                    ) : null}
                    {isHost && (
                      <TouchableOpacity onPress={() => deleteVote(vote.id)}>
                        <Ionicons name="trash-outline" size={16} color={colors.danger} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
                {vote.options.map((option) => {
                  const pct = total > 0 ? Math.round((option.count / total) * 100) : 0;
                  const isSelected = vote.myVoteId === option.id;
                  return (
                    <TouchableOpacity
                      key={option.id}
                      style={[styles.voteOption, isSelected && styles.voteOptionSelected]}
                      onPress={() => !vote.closed && castVote(vote.id, option.id)}
                      activeOpacity={vote.closed ? 1 : 0.75}
                    >
                      <View style={[styles.voteBar, { width: `${pct}%` as DimensionValue }]} />
                      <View style={styles.voteOptionContent}>
                        <Text style={[styles.voteOptionLabel, isSelected && { color: colors.accentDeep, fontWeight: '700' }]}>
                          {option.label}
                        </Text>
                        <Text style={styles.votePct}>{pct}% ({option.count}표)</Text>
                      </View>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={18} color={colors.accent} style={{ marginRight: 10 }} />
                      )}
                    </TouchableOpacity>
                  );
                })}
                <Text style={styles.voteTotal}>총 {total}표</Text>
              </View>
            );
          })}

          {isHost && (
            <TouchableOpacity style={styles.newVoteBtn} onPress={() => setShowNewVoteModal(true)}>
              <Ionicons name="add-circle-outline" size={20} color={colors.text} />
              <Text style={styles.newVoteBtnText}>투표 만들기</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      )}

      {/* ─── 멤버 ─── */}
      {activeTab === '멤버' && (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.memberList}>
          {/* 수락 대기 (방장만) */}
          {isHost && room.pendingRequests.length > 0 && (
            <View style={styles.pendingSection}>
              <Text style={styles.pendingSectionLabel}>
                참가 요청 {room.pendingRequests.length}건
              </Text>
              {room.pendingRequests.map((req) => (
                <View key={req.id} style={styles.pendingRow}>
                  <View style={styles.memberAvatar}>
                    <Text style={styles.memberAvatarText}>{req.userName.slice(-1)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.memberName}>{req.userName}</Text>
                    <Text style={styles.memberRole}>{req.requestedAt} 신청</Text>
                  </View>
                  <View style={styles.memberActions}>
                    <TouchableOpacity
                      style={styles.rejectBtn}
                      onPress={() => handleRejectRequest(req.id, req.userName)}
                    >
                      <Text style={styles.rejectBtnText}>거절</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => handleAcceptRequest(req.id, req.userName)}
                    >
                      <Text style={styles.approveBtnText}>수락</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
              <View style={styles.pendingDivider} />
            </View>
          )}

          {/* 현재 멤버 */}
          {room.members.map((member) => {
            const isMe = member.id === myId;
            const canKick = isHost && !isMe && member.role !== 'host';
            return (
              <View key={member.id} style={styles.memberRow}>
                <View style={[styles.memberAvatar, member.role === 'host' && styles.memberAvatarHost]}>
                  <Text style={[styles.memberAvatarText, member.role === 'host' && { color: '#fff' }]}>
                    {initials(member.name)}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.memberName}>{member.name}{isMe ? ' (나)' : ''}</Text>
                  <Text style={styles.memberRole}>{member.role === 'host' ? '방장' : '멤버'}</Text>
                </View>
                {!isMe && (
                  <View style={styles.memberActions}>
                    {canKick && (
                      <TouchableOpacity style={styles.kickBtn} onPress={() => handleKickMember(member.id, member.name)}>
                        <Text style={styles.kickBtnText}>강퇴</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity style={styles.reportBtn} onPress={() => reportMember(member.name)}>
                      <Text style={styles.reportBtnText}>신고</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })}
        {isHost ? (
          <TouchableOpacity
            style={{ margin: 16, padding: 14, borderRadius: 12, backgroundColor: '#FFF2F2', alignItems: 'center' }}
            onPress={handleDeleteRoom}
          >
            <Text style={{ color: '#FF3B30', fontWeight: '700', fontSize: 15 }}>방 해체하기</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={{ margin: 16, padding: 14, borderRadius: 12, backgroundColor: '#FFF2F2', alignItems: 'center' }}
            onPress={handleLeaveRoom}
          >
            <Text style={{ color: '#FF3B30', fontWeight: '700', fontSize: 15 }}>방 나가기</Text>
          </TouchableOpacity>
        )}
        </ScrollView>
      )}

      {/* 새 투표 모달 */}
      <Modal visible={showNewVoteModal} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setShowNewVoteModal(false)} />
        <View style={[styles.newVoteSheet, { paddingBottom: insets.bottom + 24 }]}>
          <Text style={styles.sheetTitle}>투표 만들기</Text>
          <TextInput
            style={styles.sheetInput}
            placeholder="투표 질문을 입력하세요"
            placeholderTextColor="#C7C7CC"
            value={newVoteQuestion}
            onChangeText={setNewVoteQuestion}
          />
          {newVoteOptions.map((opt, i) => (
            <TextInput
              key={i}
              style={styles.sheetInput}
              placeholder={`선택지 ${i + 1}`}
              placeholderTextColor="#C7C7CC"
              value={opt}
              onChangeText={(v) => setNewVoteOptions((prev) => prev.map((o, j) => (j === i ? v : o)))}
            />
          ))}
          {newVoteOptions.length < 4 && (
            <TouchableOpacity onPress={() => setNewVoteOptions((prev) => [...prev, ''])}>
              <Text style={styles.addOptionText}>+ 선택지 추가</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.sheetPrimaryBtn} onPress={addNewVote}>
            <Text style={styles.sheetPrimaryBtnText}>투표 생성</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E5E5EA',
    backgroundColor: '#fff',
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  headerSub: { fontSize: 12, color: colors.subtext, marginTop: 2 },

  tabRow: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E5E5EA',
    backgroundColor: '#fff',
  },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabBtnActive: { borderBottomWidth: 2, borderBottomColor: colors.text },
  tabLabel: { fontSize: 14, fontWeight: '500', color: colors.subtext },
  tabLabelActive: { color: colors.text, fontWeight: '700' },

  // 공지
  noticeList: { padding: 20, gap: 12, paddingBottom: 40 },
  emptyNotice: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyNoticeText: { fontSize: 14, color: colors.subtext },
  systemRow: { alignItems: 'center', marginVertical: 4 },
  systemText: {
    fontSize: 11, color: '#AEAEB2',
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10,
  },
  noticeCard: {
    backgroundColor: '#F8F9FA', borderRadius: 16,
    padding: 16, gap: 10,
    borderLeftWidth: 3, borderLeftColor: colors.accent,
  },
  noticeCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  noticeHostIcon: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.accent + '22',
    justifyContent: 'center', alignItems: 'center',
  },
  noticeAuthor: { fontSize: 12, fontWeight: '700', color: colors.accentDeep, flex: 1 },
  noticeTime: { fontSize: 11, color: '#AEAEB2' },
  noticeBody: { fontSize: 15, color: colors.text, lineHeight: 22 },

  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: 16, paddingTop: 12, gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#E5E5EA',
    backgroundColor: '#fff',
  },
  noticeInput: {
    flex: 1, minHeight: 42, maxHeight: 100,
    backgroundColor: '#F2F2F7', borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 11,
    fontSize: 14, color: colors.text,
  },
  postBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: colors.accent, justifyContent: 'center', alignItems: 'center',
  },
  postBtnDisabled: { backgroundColor: '#D1D1D6' },
  readOnlyBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#E5E5EA',
    backgroundColor: '#FAFAFA',
  },
  readOnlyText: { fontSize: 13, color: '#AEAEB2' },

  // 투표
  voteList: { padding: 16, gap: 16, paddingBottom: 40 },
  voteCard: { backgroundColor: '#F8F8FB', borderRadius: 16, padding: 16 },
  voteCardHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 14,
  },
  voteQuestion: { fontSize: 15, fontWeight: '700', color: colors.text, flex: 1, marginRight: 8 },
  closedPill: { backgroundColor: '#E5E5EA', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  closedPillText: { fontSize: 11, color: colors.subtext, fontWeight: '600' },
  closeVoteBtn: { fontSize: 12, color: colors.danger, fontWeight: '600' },
  voteOption: {
    borderRadius: 12, overflow: 'hidden', marginBottom: 8,
    backgroundColor: '#EFEFF4', flexDirection: 'row',
    alignItems: 'center', minHeight: 46, position: 'relative',
  },
  voteOptionSelected: { backgroundColor: '#E8F5EC' },
  voteBar: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: colors.accent + '33' },
  voteOptionContent: {
    flex: 1, flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 12, paddingVertical: 10,
  },
  voteOptionLabel: { fontSize: 14, color: colors.text, fontWeight: '500' },
  votePct: { fontSize: 12, color: colors.subtext },
  voteTotal: { fontSize: 11, color: '#AEAEB2', marginTop: 4, textAlign: 'right' },
  newVoteBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 16,
    borderWidth: 1.5, borderColor: '#E5E5EA', borderRadius: 14, marginTop: 4,
  },
  newVoteBtnText: { fontSize: 15, color: colors.text, fontWeight: '600' },

  // 멤버
  memberList: { padding: 16, gap: 4, paddingBottom: 40 },
  pendingSection: { gap: 4, marginBottom: 4 },
  pendingSectionLabel: { fontSize: 13, fontWeight: '700', color: '#92400E', marginBottom: 8, paddingHorizontal: 4 },
  pendingRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10, backgroundColor: '#FFFBEB',
    borderRadius: 12, paddingHorizontal: 10, marginBottom: 6, gap: 12,
  },
  pendingDivider: { height: StyleSheet.hairlineWidth, backgroundColor: '#E5E5EA', marginVertical: 8 },
  memberRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#F2F2F7',
    gap: 12,
  },
  memberAvatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: '#E5E5EA', justifyContent: 'center', alignItems: 'center',
  },
  memberAvatarHost: { backgroundColor: colors.text },
  memberAvatarText: { fontSize: 16, fontWeight: '700', color: colors.text },
  memberName: { fontSize: 15, fontWeight: '600', color: colors.text },
  memberRole: { fontSize: 12, color: colors.subtext, marginTop: 2 },
  memberActions: { flexDirection: 'row', gap: 8 },
  kickBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: '#FFF0F0' },
  kickBtnText: { fontSize: 12, color: colors.danger, fontWeight: '600' },
  reportBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: '#F2F2F7' },
  reportBtnText: { fontSize: 12, color: colors.subtext, fontWeight: '600' },
  rejectBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: '#F2F2F7' },
  rejectBtnText: { fontSize: 12, color: colors.subtext, fontWeight: '600' },
  approveBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: colors.text },
  approveBtnText: { fontSize: 12, color: '#fff', fontWeight: '700' },

  // 투표 모달
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  newVoteSheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, gap: 12,
  },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 4 },
  sheetInput: {
    backgroundColor: '#F2F2F7', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 12,
    fontSize: 14, color: colors.text,
  },
  addOptionText: { fontSize: 14, color: colors.accentDeep, fontWeight: '600', paddingVertical: 4 },
  sheetPrimaryBtn: {
    backgroundColor: colors.text, borderRadius: 14,
    paddingVertical: 14, alignItems: 'center', marginTop: 8,
  },
  sheetPrimaryBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
