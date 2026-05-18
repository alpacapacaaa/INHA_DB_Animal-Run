import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { difficultyLabel, formatDistance } from '../lib/format';
import { mockCourses } from '../data/mockData';
import { useToast } from '../components/Toast';
import type { RunStackScreenProps } from '../navigation/types';

type Props = RunStackScreenProps<'CreateCourse'>;

const DIFFICULTY_OPTIONS: { value: number; color: string }[] = [
  { value: 2, color: '#34C759' },
  { value: 3, color: '#FF9500' },
  { value: 5, color: '#FF3B30' },
];

export default function CreateCourseScreen({ route, navigation }: Props) {
  const { record } = route.params;
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState('');
  const [shape, setShape] = useState('');
  const [description, setDescription] = useState('');
  const [caution, setCaution] = useState('');
  const [difficulty, setDifficulty] = useState(3);

  const canSave = name.trim().length > 0 && shape.trim().length > 0;

  const handleSave = () => {
    mockCourses.push({
      id: Date.now(),
      name: name.trim(),
      shape: shape.trim(),
      region: '서울',
      district: record.district ?? '미확인',
      distance: record.distance,
      difficulty,
      isOfficial: false,
      likes: 0,
      shares: 0,
      runCount: 1,
      description: description.trim() || '사용자가 직접 달리고 등록한 코스예요.',
      gradeByOfficial: 0,
      gradeByUser: 0,
      nearbyDistanceKm: 0,
      minLikesForRecommend: 50,
      cautions: caution.trim() ? [caution.trim()] : [],
      coverColor: '#F2F2F7',
      routeCoordinates: [],
    });

    showToast('코스가 등록됐어요!');
    navigation.getParent()?.navigate('Course' as never);
  };

  const startTime = record.startTime.split('T')[1]?.slice(0, 5) ?? '';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* 헤더 */}
      <View style={styles.topRow}>
        <TouchableOpacity style={styles.topBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>코스 등록하기</Text>
        <TouchableOpacity
          style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={!canSave}
          activeOpacity={0.85}
        >
          <Text style={[styles.saveBtnText, !canSave && styles.saveBtnTextDisabled]}>저장</Text>
        </TouchableOpacity>
      </View>

      {/* GPS 요약 카드 */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Ionicons name="navigate" size={18} color={colors.accent} />
          <Text style={styles.summaryTitle}>방금 달린 기록</Text>
        </View>
        <View style={styles.summaryStats}>
          <View style={styles.summaryStat}>
            <Text style={styles.summaryStatValue}>{formatDistance(record.distance)}</Text>
            <Text style={styles.summaryStatLabel}>km</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryStat}>
            <Text style={styles.summaryStatValue}>{record.district ?? '서울'}</Text>
            <Text style={styles.summaryStatLabel}>출발 지역</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryStat}>
            <Text style={styles.summaryStatValue}>{startTime}</Text>
            <Text style={styles.summaryStatLabel}>출발 시간</Text>
          </View>
        </View>
        <View style={styles.gpsNote}>
          <Ionicons name="information-circle-outline" size={14} color={colors.subtext} />
          <Text style={styles.gpsNoteText}>GPS 경로는 백엔드 연동 후 자동 저장돼요</Text>
        </View>
      </View>

      {/* 코스 이름 */}
      <View style={styles.fieldSection}>
        <Text style={styles.fieldLabel}>코스 이름 <Text style={styles.required}>*</Text></Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="예: 여의도 고구마런"
          placeholderTextColor={colors.subtext}
          style={styles.input}
          maxLength={30}
        />
        <Text style={styles.fieldHint}>{name.length}/30</Text>
      </View>

      {/* 코스 모양 */}
      <View style={styles.fieldSection}>
        <Text style={styles.fieldLabel}>코스 모양 <Text style={styles.required}>*</Text></Text>
        <TextInput
          value={shape}
          onChangeText={setShape}
          placeholder="예: 고구마, 강아지, 하트"
          placeholderTextColor={colors.subtext}
          style={styles.input}
          maxLength={10}
        />
        <Text style={styles.fieldHint}>지도에서 봤을 때 어떤 모양인지 적어주세요</Text>
      </View>

      {/* 난이도 */}
      <View style={styles.fieldSection}>
        <Text style={styles.fieldLabel}>난이도</Text>
        <View style={styles.difficultyRow}>
          {DIFFICULTY_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[
                styles.difficultyBtn,
                difficulty === opt.value && { backgroundColor: opt.color, borderColor: opt.color },
              ]}
              onPress={() => setDifficulty(opt.value)}
              activeOpacity={0.8}
            >
              <Text style={[styles.difficultyBtnText, difficulty === opt.value && styles.difficultyBtnTextActive]}>
                {difficultyLabel(opt.value)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* 한줄 소개 */}
      <View style={styles.fieldSection}>
        <Text style={styles.fieldLabel}>한줄 소개</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="이 코스의 매력을 한 줄로 소개해주세요"
          placeholderTextColor={colors.subtext}
          style={[styles.input, styles.textarea]}
          multiline
          maxLength={200}
        />
      </View>

      {/* 주의사항 */}
      <View style={styles.fieldSection}>
        <Text style={styles.fieldLabel}>주의사항</Text>
        <TextInput
          value={caution}
          onChangeText={setCaution}
          placeholder="보행자, 신호 대기, 야간 구간 등 주의할 점"
          placeholderTextColor="#C27B4E"
          style={[styles.input, styles.textarea, styles.cautionInput]}
          multiline
          maxLength={200}
        />
      </View>

      {/* 저장 버튼 */}
      <TouchableOpacity
        style={[styles.primaryBtn, !canSave && styles.primaryBtnDisabled]}
        onPress={handleSave}
        disabled={!canSave}
        activeOpacity={0.88}
      >
        <Ionicons name="checkmark-circle" size={20} color={canSave ? colors.card : colors.subtext} />
        <Text style={[styles.primaryBtnText, !canSave && styles.primaryBtnTextDisabled]}>코스 등록 완료</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { paddingHorizontal: 20, paddingBottom: 40, gap: 24 },

  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topBtn: { width: 40, height: 40, borderRadius: 13, backgroundColor: '#F0F1F3', alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  saveBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.primary },
  saveBtnDisabled: { backgroundColor: '#F0F1F3' },
  saveBtnText: { fontSize: 14, fontWeight: '800', color: colors.card },
  saveBtnTextDisabled: { color: colors.subtext },

  summaryCard: { backgroundColor: colors.mutedCard, borderRadius: 18, padding: 16, gap: 14 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  summaryStats: { flexDirection: 'row', alignItems: 'center' },
  summaryStat: { flex: 1, alignItems: 'center', gap: 4 },
  summaryStatValue: { fontSize: 18, fontWeight: '900', color: colors.text },
  summaryStatLabel: { fontSize: 11, color: colors.subtext, fontWeight: '600' },
  summaryDivider: { width: StyleSheet.hairlineWidth, height: 30, backgroundColor: colors.line },
  gpsNote: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  gpsNoteText: { fontSize: 12, color: colors.subtext },

  fieldSection: { gap: 8 },
  fieldLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
  required: { color: colors.danger },
  fieldHint: { fontSize: 12, color: colors.subtext },
  input: { backgroundColor: colors.mutedCard, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: colors.text, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  textarea: { minHeight: 96, textAlignVertical: 'top' },
  cautionInput: { backgroundColor: colors.softWarn, borderColor: '#FFDAB9' },

  difficultyRow: { flexDirection: 'row', gap: 10 },
  difficultyBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', backgroundColor: '#fff' },
  difficultyBtnText: { fontSize: 14, fontWeight: '700', color: colors.subtext },
  difficultyBtnTextActive: { color: '#fff' },

  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 17, backgroundColor: colors.primary, paddingVertical: 17 },
  primaryBtnDisabled: { backgroundColor: '#F0F1F3' },
  primaryBtnText: { fontSize: 16, fontWeight: '900', color: colors.card },
  primaryBtnTextDisabled: { color: colors.subtext },
});
