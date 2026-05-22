import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { useToast } from '../components/Toast';
import { updateLevel } from '../api/auth';
import type { RunLevel } from '../types';
import type { MyPageStackScreenProps } from '../navigation/types';

type Props = MyPageStackScreenProps<'LevelTest'>;
type Step = 'intro' | 'input' | 'result';

interface LevelResult {
  label: string;
  description: string;
  color: string;
  vo2max: number;
  distance: number;
  runLevel: RunLevel;
}

const TIPS = [
  { icon: 'walk-outline' as const,       text: '테스트 전 5분 이상 준비 운동을 하세요' },
  { icon: 'map-outline' as const,        text: '최대한 평탄한 코스나 트랙에서 달리세요' },
  { icon: 'flash-outline' as const,      text: '12분 내내 최대한 빠른 페이스를 유지하세요' },
  { icon: 'timer-outline' as const,      text: '타이머를 켜고 정확히 12분을 측정하세요' },
];

function cooperLevel(km: number): LevelResult {
  const vo2max = Math.round(22.351 * km - 11.288);
  const distance = km;
  if (km < 1.6) return { label: '입문 러너', description: '아직 기초 체력을 키우는 단계예요. 꾸준한 달리기로 실력을 쌓아가세요!', color: '#34C759', vo2max, distance, runLevel: 'BEGINNER' };
  if (km < 2.0) return { label: '아마추어',  description: '기본기가 잡히기 시작했어요. 조금 더 페이스를 올려볼 준비가 됐어요!', color: '#007AFF', vo2max, distance, runLevel: 'BEGINNER' };
  if (km < 2.6) return { label: '중급 러너', description: '탄탄한 유산소 능력을 갖춘 러너예요. 레이스 도전을 추천해요!', color: '#FF9500', vo2max, distance, runLevel: 'INTERMEDIATE' };
  return { label: '고급 러너', description: '최상위 수준의 체력이에요. 대회 입상도 노려볼 수 있는 실력이에요!', color: '#FF3B30', vo2max, distance, runLevel: 'ADVANCED' };
}

export default function LevelTestScreen({ navigation }: Props) {
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('intro');
  const [distanceInput, setDistanceInput] = useState('');
  const [result, setResult] = useState<LevelResult | null>(null);

  function handleCalc() {
    const km = parseFloat(distanceInput);
    if (isNaN(km) || km <= 0 || km > 10) {
      showToast('올바른 거리를 입력해주세요. (0.1~10km)', 'error');
      return;
    }
    setResult(cooperLevel(km));
    setStep('result');
  }

  async function handleSave() {
    if (!result) return;
    try {
      await updateLevel(result.runLevel);
      showToast('테스트 결과가 저장됐어요!');
      navigation.goBack();
    } catch {
      showToast('저장에 실패했어요.', 'error');
    }
  }

  function handleReset() {
    setDistanceInput('');
    setResult(null);
    setStep('intro');
  }

  // ── 소개 화면 ──────────────────────────────────────────────
  if (step === 'intro') {
    return (
      <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <TouchableOpacity style={styles.iconButton} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.titlePill}>
            <Text style={styles.titlePillText}>러닝 테스트</Text>
          </View>
          <View style={styles.iconButton} />
        </View>

        <View style={styles.heroBadge}>
          <Ionicons name="stopwatch-outline" size={44} color={colors.card} />
        </View>

        <View style={styles.intro}>
          <Text style={styles.introTitle}>쿠퍼 테스트</Text>
          <Text style={styles.introSubtitle}>12-Minute Run Test</Text>
          <Text style={styles.introDesc}>
            12분 동안 최대한 멀리 달린 뒤 거리를 입력하면{'\n'}현재 체력 수준과 VO₂max를 측정해드려요.
          </Text>
        </View>

        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>테스트 전 준비사항</Text>
          {TIPS.map((tip) => (
            <View key={tip.text} style={styles.tipRow}>
              <View style={styles.tipIcon}>
                <Ionicons name={tip.icon} size={16} color={colors.primary} />
              </View>
              <Text style={styles.tipText}>{tip.text}</Text>
            </View>
          ))}
        </View>

        <View style={styles.gradeCard}>
          <Text style={styles.tipsTitle}>등급 기준</Text>
          {[
            { label: '입문 러너', range: '1.6km 미만', color: '#34C759' },
            { label: '아마추어',  range: '1.6 ~ 2.0km', color: '#007AFF' },
            { label: '중급 러너', range: '2.0 ~ 2.6km', color: '#FF9500' },
            { label: '고급 러너', range: '2.6km 이상', color: '#FF3B30' },
          ].map((g) => (
            <View key={g.label} style={styles.gradeRow}>
              <View style={[styles.gradeDot, { backgroundColor: g.color }]} />
              <Text style={styles.gradeLabel}>{g.label}</Text>
              <Text style={styles.gradeRange}>{g.range}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep('input')} activeOpacity={0.88}>
          <Text style={styles.primaryBtnText}>달리고 왔어요 →</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // ── 거리 입력 화면 ─────────────────────────────────────────
  if (step === 'input') {
    return (
      <View style={[styles.container, { paddingTop: insets.top + 18 }]}>
        <View style={[styles.topRow, styles.topRowPad]}>
          <TouchableOpacity style={styles.iconButton} onPress={() => setStep('intro')}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.titlePill}>
            <Text style={styles.titlePillText}>거리 입력</Text>
          </View>
          <View style={styles.iconButton} />
        </View>

        <View style={styles.inputSection}>
          <Text style={styles.inputTitle}>12분 동안 달린 거리를</Text>
          <Text style={styles.inputTitle}>입력해주세요</Text>
          <Text style={styles.inputDesc}>트랙이나 GPS 기록을 확인하세요</Text>

          <View style={styles.inputRow}>
            <TextInput
              style={styles.distanceInput}
              value={distanceInput}
              onChangeText={setDistanceInput}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={colors.subtext}
              autoFocus
            />
            <Text style={styles.distanceUnit}>km</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.primaryBtn, styles.primaryBtnBottom, !distanceInput && styles.primaryBtnDisabled]}
          onPress={handleCalc}
          disabled={!distanceInput}
          activeOpacity={0.88}
        >
          <Text style={styles.primaryBtnText}>결과 보기</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── 결과 화면 ──────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <View style={styles.resultInner}>
        <TouchableOpacity style={[styles.iconButton, styles.closeBtn]} onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={22} color={colors.text} />
        </TouchableOpacity>

        <View style={[styles.resultBadge, { backgroundColor: result!.color }]}>
          <Ionicons name="trophy" size={40} color="#FFFFFF" />
        </View>

        <Text style={styles.resultLabel}>{result!.label}</Text>
        <Text style={styles.resultDesc}>{result!.description}</Text>

        <View style={styles.resultStats}>
          <View style={styles.resultStat}>
            <Text style={styles.resultStatValue}>{result!.distance.toFixed(2)}</Text>
            <Text style={styles.resultStatLabel}>달린 거리 (km)</Text>
          </View>
          <View style={styles.resultStatDivider} />
          <View style={styles.resultStat}>
            <Text style={styles.resultStatValue}>{result!.vo2max}</Text>
            <Text style={styles.resultStatLabel}>VO₂max 추정치</Text>
          </View>
        </View>

        <View style={styles.resultActions}>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => { void handleSave(); }}>
            <Text style={styles.primaryBtnText}>저장하기</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleReset}>
            <Text style={styles.secondaryBtnText}>다시 테스트</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.card },
  content: { paddingHorizontal: 20, paddingBottom: 36, gap: 20 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  topRowPad: { paddingHorizontal: 20 },
  iconButton: { width: 42, height: 42, borderRadius: 18, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  titlePill: { flex: 1, borderRadius: 18, backgroundColor: colors.card, paddingHorizontal: 18, paddingVertical: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  titlePillText: { fontSize: 15, fontWeight: '600', color: colors.text, textAlign: 'center' },

  heroBadge: { width: 88, height: 88, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },

  intro: { gap: 6, alignItems: 'center' },
  introTitle: { fontSize: 28, fontWeight: '900', color: colors.text, letterSpacing: -0.5 },
  introSubtitle: { fontSize: 13, fontWeight: '600', color: colors.subtext, letterSpacing: 0.5 },
  introDesc: { fontSize: 14, color: colors.subtext, lineHeight: 22, textAlign: 'center', marginTop: 6 },

  tipsCard: { backgroundColor: colors.mutedCard, borderRadius: 20, padding: 18, gap: 12 },
  tipsTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 2 },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tipIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  tipText: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 19 },

  gradeCard: { backgroundColor: colors.mutedCard, borderRadius: 20, padding: 18, gap: 10 },
  gradeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  gradeDot: { width: 10, height: 10, borderRadius: 5 },
  gradeLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
  gradeRange: { fontSize: 13, color: colors.subtext },

  primaryBtn: { marginHorizontal: 20, borderRadius: 22, backgroundColor: colors.primary, paddingVertical: 17, alignItems: 'center' },
  primaryBtnBottom: { position: 'absolute', bottom: 36, left: 0, right: 0 },
  primaryBtnDisabled: { backgroundColor: colors.subtext },
  primaryBtnText: { fontSize: 16, fontWeight: '800', color: colors.card },
  secondaryBtn: { marginHorizontal: 20, borderRadius: 22, backgroundColor: colors.mutedCard, paddingVertical: 17, alignItems: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  secondaryBtnText: { fontSize: 16, fontWeight: '700', color: colors.text },

  inputSection: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 20 },
  inputTitle: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.4, textAlign: 'center' },
  inputDesc: { fontSize: 14, color: colors.subtext, marginBottom: 20 },
  inputRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  distanceInput: { fontSize: 64, fontWeight: '900', color: colors.text, letterSpacing: -2, minWidth: 160, textAlign: 'center' },
  distanceUnit: { fontSize: 24, fontWeight: '700', color: colors.subtext },

  resultInner: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, gap: 14 },
  closeBtn: { position: 'absolute', top: 60, right: 24 },
  resultBadge: { width: 96, height: 96, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  resultLabel: { fontSize: 30, fontWeight: '900', color: colors.text, letterSpacing: -0.5 },
  resultDesc: { fontSize: 15, color: colors.subtext, textAlign: 'center', lineHeight: 22 },
  resultStats: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.mutedCard, borderRadius: 18, paddingVertical: 18, paddingHorizontal: 24, gap: 24, marginVertical: 6 },
  resultStat: { flex: 1, alignItems: 'center', gap: 4 },
  resultStatValue: { fontSize: 26, fontWeight: '800', color: colors.text },
  resultStatLabel: { fontSize: 11, color: colors.subtext, fontWeight: '600' },
  resultStatDivider: { width: 1, height: 36, backgroundColor: colors.line },
  resultActions: { width: '100%', gap: 10 },
});
