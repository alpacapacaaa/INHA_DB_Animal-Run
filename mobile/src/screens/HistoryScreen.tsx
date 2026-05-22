import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View, type DimensionValue } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getRecords } from '../api/records';
import { colors } from '../theme';
import { formatPaceSeconds } from '../lib/format';
import { RunRecord } from '../types';
import type { HistoryStackScreenProps } from '../navigation/types';

type Props = HistoryStackScreenProps<'HistoryHome'>;
type ViewMode = 'calendar' | 'stats';
type StatPeriod = 'week' | 'month' | 'year';

const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];
const WEEK_SHORT = ['일', '월', '화', '수', '목', '금', '토'];
const MONTH_LABELS = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
const STICKER_COLORS = ['#55B86A', '#A7E64E', '#F4775A', '#4C82B8'];
const EMPTY_SHAPES = [
  { width: 36, height: 28, radius: 14, rotate: '-2deg' },
  { width: 34, height: 31, radius: 16, rotate: '-15deg' },
  { width: 37, height: 27, radius: 18, rotate: '-11deg' },
  { width: 35, height: 30, radius: 13, rotate: '6deg' },
];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function buildCaption(record: RunRecord): string {
  const name = record.courseName ?? '자유 달리기';
  return name.length > 5 ? `${name.slice(0, 5)}...` : name;
}

function toKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function calcStreak(records: RunRecord[]): { current: number; longest: number; recentDays: boolean[] } {
  const dateSet = new Set(records.map((r) => r.startTime.split('T')[0]));
  const now = new Date();

  let current = 0;
  const d = new Date(now);
  if (!dateSet.has(toKey(d))) d.setDate(d.getDate() - 1);
  while (dateSet.has(toKey(d))) {
    current++;
    d.setDate(d.getDate() - 1);
  }

  const sorted = [...dateSet].sort();
  let longest = 0, streak = 0;
  let prev: Date | null = null;
  for (const s of sorted) {
    const curr = new Date(s);
    if (prev) {
      const diff = Math.round((curr.getTime() - prev.getTime()) / 86400000);
      streak = diff === 1 ? streak + 1 : 1;
    } else {
      streak = 1;
    }
    longest = Math.max(longest, streak);
    prev = curr;
  }

  const recentDays = Array.from({ length: 14 }, (_, i) => {
    const day = new Date(now);
    day.setDate(now.getDate() - (13 - i));
    return dateSet.has(toKey(day));
  });

  return { current, longest, recentDays };
}

// ── 스트릭 모달 ───────────────────────────────────────────────
function StreakModal({ visible, onClose, records }: { visible: boolean; onClose: () => void; records: RunRecord[] }) {
  const { current, longest, recentDays } = useMemo(() => calcStreak(records), [records]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={modalStyles.backdrop} onPress={onClose}>
        <Pressable style={modalStyles.card} onPress={() => {}}>
          <View style={modalStyles.flameBadge}>
            <Ionicons name="flame" size={30} color="#FF6B35" />
          </View>
          <Text style={modalStyles.streakNum}>{current}</Text>
          <Text style={modalStyles.streakLabel}>일 연속 달리기</Text>

          <View style={modalStyles.dotsWrap}>
            {recentDays.map((ran, i) => (
              <View key={i} style={[modalStyles.dot, ran && modalStyles.dotActive]} />
            ))}
          </View>
          <Text style={modalStyles.dotsCaption}>최근 14일</Text>

          <View style={modalStyles.streakStatRow}>
            <View style={modalStyles.streakStatItem}>
              <Text style={modalStyles.streakStatVal}>{longest}</Text>
              <Text style={modalStyles.streakStatSub}>최장 연속</Text>
            </View>
            <View style={modalStyles.streakStatDivider} />
            <View style={modalStyles.streakStatItem}>
              <Text style={modalStyles.streakStatVal}>{records.length}</Text>
              <Text style={modalStyles.streakStatSub}>총 달리기</Text>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ── 목표 모달 ─────────────────────────────────────────────────
function GoalModal({
  visible,
  onClose,
  period,
  currentKm,
  goal,
  onGoalChange,
}: {
  visible: boolean;
  onClose: () => void;
  period: StatPeriod;
  currentKm: number;
  goal: number;
  onGoalChange: (v: number) => void;
}) {
  const step = period === 'week' ? 5 : period === 'month' ? 10 : 50;
  const min = step;
  const progress = Math.min(currentKm / goal, 1);
  const periodLabel = period === 'week' ? '이번 주' : period === 'month' ? '이번 달' : '올해';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={modalStyles.backdrop} onPress={onClose}>
        <Pressable style={modalStyles.card} onPress={() => {}}>
          <Text style={modalStyles.goalTitle}>{periodLabel} 목표 거리</Text>

          <View style={modalStyles.goalAdjust}>
            <TouchableOpacity
              style={modalStyles.adjustBtn}
              activeOpacity={0.7}
              onPress={() => onGoalChange(Math.max(min, goal - step))}
            >
              <Ionicons name="remove" size={22} color="#000000" />
            </TouchableOpacity>
            <View style={modalStyles.goalValWrap}>
              <Text style={modalStyles.goalVal}>{goal}</Text>
              <Text style={modalStyles.goalUnit}>km</Text>
            </View>
            <TouchableOpacity
              style={modalStyles.adjustBtn}
              activeOpacity={0.7}
              onPress={() => onGoalChange(goal + step)}
            >
              <Ionicons name="add" size={22} color="#000000" />
            </TouchableOpacity>
          </View>

          <View style={modalStyles.progressTrack}>
            <View style={[modalStyles.progressFill, { width: `${progress * 100}%` as DimensionValue }]} />
          </View>
          <Text style={modalStyles.progressLabel}>
            {currentKm.toFixed(1)} / {goal} km · {Math.round(progress * 100)}%
          </Text>

          <TouchableOpacity style={modalStyles.doneBtn} activeOpacity={0.8} onPress={onClose}>
            <Text style={modalStyles.doneBtnText}>완료</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ── 달력 스티커 ──────────────────────────────────────────────
function ActivitySticker({
  day,
  record,
  faded,
}: {
  day: number;
  record?: RunRecord;
  faded?: boolean;
}) {
  const shape = EMPTY_SHAPES[day % EMPTY_SHAPES.length];
  const color = record ? STICKER_COLORS[day % STICKER_COLORS.length] : '#F2F3F5';

  return (
    <View style={calStyles.stickerWrap}>
      <View
        style={[
          calStyles.sticker,
          {
            width: shape.width,
            height: shape.height,
            borderRadius: shape.radius,
            backgroundColor: color,
            opacity: record ? 1 : faded ? 0.42 : 0.7,
            transform: [{ rotate: shape.rotate }],
          },
        ]}
      >
        <View style={calStyles.face}>
          <View style={[calStyles.eye, record && calStyles.eyeActive]} />
          <View style={[calStyles.eye, record && calStyles.eyeActive]} />
        </View>
        {record ? <View style={calStyles.mouth} /> : null}
      </View>
      {record ? <Text numberOfLines={1} style={calStyles.stickerLabel}>{buildCaption(record)}</Text> : null}
    </View>
  );
}

// ── 막대 그래프 ───────────────────────────────────────────────
function BarChart({
  data,
  highlightIndex,
}: {
  data: { label: string; value: number; isHighlight?: boolean }[];
  highlightIndex?: number;
}) {
  const maxVal = Math.max(...data.map((d) => d.value), 0.01);
  const BAR_H = 110;

  return (
    <View style={statStyles.chartWrap}>
      {data.map((item, i) => {
        const h = Math.max(item.value === 0 ? 0 : 6, (item.value / maxVal) * BAR_H);
        const active = highlightIndex !== undefined ? i === highlightIndex : item.value > 0;
        return (
          <View key={i} style={statStyles.barCol}>
            <View style={[statStyles.barTrack, { height: BAR_H }]}>
              <View
                style={[
                  statStyles.bar,
                  {
                    height: h,
                    backgroundColor: active ? '#55B86A' : '#EFEFEF',
                  },
                ]}
              />
            </View>
            <Text style={[statStyles.barLabel, active && statStyles.barLabelActive]}>
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// ── 통계 뷰 ────────────────────────────────────────────────────
const DEFAULT_GOALS: Record<StatPeriod, number> = { week: 30, month: 100, year: 600 };

function StatsView({
  onOpenRecord,
  showGoal,
  onGoalClose,
  goals,
  onGoalsChange,
  period,
  onPeriodChange,
  allRecords,
  onLoadMore,
  loadingMore,
  hasMore,
}: {
  onOpenRecord: (r: RunRecord) => void;
  showGoal: boolean;
  onGoalClose: () => void;
  goals: Record<StatPeriod, number>;
  onGoalsChange: (g: Record<StatPeriod, number>) => void;
  period: StatPeriod;
  onPeriodChange: (p: StatPeriod) => void;
  allRecords: RunRecord[];
  onLoadMore: () => void;
  loadingMore: boolean;
  hasMore: boolean;
}) {
  const now = useMemo(() => new Date(), []);
  const [statYear, setStatYear] = useState(now.getFullYear());
  const [statMonth, setStatMonth] = useState(now.getMonth());
  const [statWeekOffset, setStatWeekOffset] = useState(0); // 0 = 이번 주, -1 = 저번 주, ...
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerYear, setPickerYear] = useState(now.getFullYear());

  const handlePeriodChange = (p: StatPeriod) => {
    setStatYear(now.getFullYear());
    setStatMonth(now.getMonth());
    setStatWeekOffset(0);
    onPeriodChange(p);
  };

  const isCurrentPeriod =
    (period === 'week' && statWeekOffset === 0) ||
    (period === 'month' && statYear === now.getFullYear() && statMonth === now.getMonth()) ||
    (period === 'year' && statYear === now.getFullYear());

  const prevPeriod = () => {
    if (period === 'week') setStatWeekOffset((o) => o - 1);
    else if (period === 'month') {
      if (statMonth === 0) { setStatYear((y) => y - 1); setStatMonth(11); }
      else setStatMonth((m) => m - 1);
    } else {
      setStatYear((y) => y - 1);
    }
  };

  const nextPeriod = () => {
    if (isCurrentPeriod) return;
    if (period === 'week') setStatWeekOffset((o) => o + 1);
    else if (period === 'month') {
      if (statMonth === 11) { setStatYear((y) => y + 1); setStatMonth(0); }
      else setStatMonth((m) => m + 1);
    } else {
      setStatYear((y) => y + 1);
    }
  };

  // 주 시작일(일요일) 계산
  const weekSunday = useMemo(() => {
    const d = new Date(now);
    d.setDate(now.getDate() - now.getDay() + statWeekOffset * 7);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [now, statWeekOffset]);

  const weekSaturday = useMemo(() => {
    const d = new Date(weekSunday);
    d.setDate(weekSunday.getDate() + 6);
    d.setHours(23, 59, 59, 999);
    return d;
  }, [weekSunday]);

  // 선택된 기간의 기록
  const periodRecords = useMemo(() => {
    if (period === 'week') {
      return allRecords.filter((r) => {
        const d = new Date(r.startTime.split('T')[0]);
        return d >= weekSunday && d <= weekSaturday;
      });
    }
    if (period === 'month') {
      return allRecords.filter((r) => {
        const [y, m] = r.startTime.split('T')[0].split('-').map(Number);
        return y === statYear && m - 1 === statMonth;
      });
    }
    return allRecords.filter((r) => {
      const [y] = r.startTime.split('T')[0].split('-').map(Number);
      return y === statYear;
    });
  }, [allRecords, period, statYear, statMonth, weekSunday, weekSaturday]);

  // 막대 그래프 데이터
  const chartData = useMemo(() => {
    if (period === 'week') {
      return WEEK_SHORT.map((label, i) => {
        const d = new Date(weekSunday);
        d.setDate(weekSunday.getDate() + i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const recs = allRecords.filter((r) => r.startTime.split('T')[0] === key);
        return { label, value: recs.reduce((s, r) => s + r.distance, 0) };
      });
    }
    if (period === 'month') {
      const totalDays = getDaysInMonth(statYear, statMonth);
      const weeks: { label: string; value: number }[] = [];
      let weekStart = 1;
      while (weekStart <= totalDays) {
        const weekEnd = Math.min(weekStart + 6, totalDays);
        const recs = allRecords.filter((r) => {
          const [y, m, d] = r.startTime.split('T')[0].split('-').map(Number);
          return y === statYear && m - 1 === statMonth && d >= weekStart && d <= weekEnd;
        });
        weeks.push({ label: `${weekStart}일`, value: recs.reduce((s, r) => s + r.distance, 0) });
        weekStart += 7;
      }
      return weeks;
    }
    return MONTH_LABELS.map((label, i) => {
      const recs = allRecords.filter((r) => {
        const [y, m] = r.startTime.split('T')[0].split('-').map(Number);
        return y === statYear && m - 1 === i;
      });
      return { label: label.replace('월', ''), value: recs.reduce((s, r) => s + r.distance, 0) };
    });
  }, [allRecords, period, statYear, statMonth, weekSunday]);

  const totalDist = chartData.reduce((s, d) => s + d.value, 0);
  const avgPace = periodRecords.length > 0
    ? periodRecords.reduce((s, r) => s + r.averagePace, 0) / periodRecords.length
    : 0;
  const todayIdx = (period === 'week' && statWeekOffset === 0) ? now.getDay() : undefined;
  const goalProgress = Math.min(totalDist / goals[period], 1);

  const fmtDate = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;
  const periodLabel =
    period === 'week'
      ? `${weekSunday.getFullYear()}. ${fmtDate(weekSunday)} ~ ${fmtDate(weekSaturday)}`
      : period === 'month' ? `${statYear}년 ${statMonth + 1}월`
      : `${statYear}년`;
  const navLabel =
    period === 'week'
      ? `${fmtDate(weekSunday)} ~ ${fmtDate(weekSaturday)}`
      : period === 'month' ? `${statYear}.${String(statMonth + 1).padStart(2, '0')}`
      : String(statYear);

  return (
    <>
    <ScrollView style={statStyles.root} showsVerticalScrollIndicator={false}>
      {/* 기간 탭 + 탐색 */}
      <View style={statStyles.periodRow}>
        <View style={statStyles.periodBtns}>
          {(['week', 'month', 'year'] as StatPeriod[]).map((p) => (
            <TouchableOpacity
              key={p}
              style={[statStyles.periodBtn, period === p && statStyles.periodBtnActive]}
              onPress={() => handlePeriodChange(p)}
              activeOpacity={0.7}
            >
              <Text style={[statStyles.periodBtnText, period === p && statStyles.periodBtnTextActive]}>
                {p === 'week' ? '주' : p === 'month' ? '월' : '년'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={statStyles.periodNav}>
          <TouchableOpacity style={statStyles.periodNavBtn} onPress={prevPeriod} activeOpacity={0.7}>
            <Ionicons name="chevron-back" size={18} color="#000000" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={period === 'month' ? () => { setPickerYear(statYear); setPickerVisible(true); } : undefined}
            activeOpacity={period === 'month' ? 0.65 : 1}
          >
            <Text style={statStyles.periodNavLabel}>{navLabel}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={statStyles.periodNavBtn}
            onPress={nextPeriod}
            activeOpacity={isCurrentPeriod ? 1 : 0.7}
          >
            <Ionicons name="chevron-forward" size={18} color={isCurrentPeriod ? '#C4C4C6' : '#000000'} />
          </TouchableOpacity>
        </View>
      </View>

      {/* 메인 숫자 */}
      <View style={statStyles.heroSection}>
        <Text style={statStyles.heroPeriod}>{periodLabel}</Text>
        <View style={statStyles.heroRow}>
          <Text style={statStyles.heroNum}>{totalDist.toFixed(1)}</Text>
          <Text style={statStyles.heroUnit}>km</Text>
        </View>
        <Text style={statStyles.heroSub}>
          {periodRecords.length}회의 달리기
        </Text>
      </View>

      {/* 목표 진행 바 */}
      <View style={statStyles.goalBar}>
        <View style={statStyles.goalBarTrack}>
          <View style={[statStyles.goalBarFill, { width: `${goalProgress * 100}%` as DimensionValue }]} />
        </View>
        <View style={statStyles.goalBarMeta}>
          <Text style={statStyles.goalBarText}>
            {totalDist.toFixed(1)} / {goals[period]} km
          </Text>
          <Text style={statStyles.goalBarPct}>{Math.round(goalProgress * 100)}%</Text>
        </View>
      </View>

      {/* 막대 그래프 */}
      <View style={statStyles.chartCard}>
        <Text style={statStyles.chartTitle}>거리 (km)</Text>
        <BarChart data={chartData} highlightIndex={todayIdx} />
      </View>

      {/* 요약 카드 */}
      <View style={statStyles.summaryRow}>
        <View style={statStyles.summaryCard}>
          <Text style={statStyles.summaryLabel}>총 거리</Text>
          <Text style={statStyles.summaryVal}>{totalDist.toFixed(1)}</Text>
          <Text style={statStyles.summaryUnit}>km</Text>
        </View>
        <View style={[statStyles.summaryCard, statStyles.summaryCardMid]}>
          <Text style={statStyles.summaryLabel}>평균 페이스</Text>
          <Text style={statStyles.summaryVal}>{avgPace > 0 ? formatPaceSeconds(Math.round(avgPace)) : '--'}</Text>
          <Text style={statStyles.summaryUnit}>/km</Text>
        </View>
        <View style={statStyles.summaryCard}>
          <Text style={statStyles.summaryLabel}>달리기</Text>
          <Text style={statStyles.summaryVal}>{periodRecords.length}</Text>
          <Text style={statStyles.summaryUnit}>회</Text>
        </View>
      </View>

      {/* 기록 리스트 */}
      <View style={statStyles.recentSection}>
        <Text style={statStyles.recentTitle}>기록 목록</Text>
        {periodRecords.length === 0 ? (
          <View style={statStyles.emptyBox}>
            <Text style={statStyles.emptyText}>이 기간에 달린 기록이 없어요</Text>
          </View>
        ) : (
          periodRecords.map((r) => (
            <TouchableOpacity key={r.id} style={statStyles.recentRow} activeOpacity={0.7} onPress={() => onOpenRecord(r)}>
              <View style={statStyles.recentDot} />
              <View style={statStyles.recentInfo}>
                <Text style={statStyles.recentName}>{r.courseName ?? '자유 달리기'}</Text>
                <Text style={statStyles.recentDate}>{r.startTime.slice(5, 10).replace('-', '/')} · {r.startTime.split('T')[1]?.slice(0, 5)}</Text>
              </View>
              <View style={statStyles.recentRight}>
                <Text style={statStyles.recentDist}>{r.distance.toFixed(1)} km</Text>
                <Text style={statStyles.recentPace}>{formatPaceSeconds(r.averagePace)}/km</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      {hasMore && (
        <TouchableOpacity style={statStyles.loadMoreBtn} onPress={onLoadMore} activeOpacity={0.75} disabled={loadingMore}>
          {loadingMore
            ? <ActivityIndicator size="small" color={colors.primary} />
            : <Text style={statStyles.loadMoreText}>이전 기록 더 보기</Text>
          }
        </TouchableOpacity>
      )}

      <View style={{ height: 48 }} />
    </ScrollView>

    <GoalModal
      visible={showGoal}
      onClose={onGoalClose}
      period={period}
      currentKm={totalDist}
      goal={goals[period]}
      onGoalChange={(v) => onGoalsChange({ ...goals, [period]: v })}
    />

    {/* 월 선택 피커 */}
    <Modal visible={pickerVisible} transparent animationType="fade" onRequestClose={() => setPickerVisible(false)}>
      <Pressable style={modalStyles.backdrop} onPress={() => setPickerVisible(false)}>
        <Pressable style={statStyles.statsPickerCard} onPress={() => {}}>
          <View style={statStyles.statsPickerYearRow}>
            <TouchableOpacity
              style={statStyles.statsPickerArrow}
              activeOpacity={0.7}
              onPress={() => setPickerYear((y) => y - 1)}
            >
              <Ionicons name="chevron-back" size={20} color="#000000" />
            </TouchableOpacity>
            <Text style={statStyles.statsPickerYearText}>{pickerYear}</Text>
            <TouchableOpacity
              style={statStyles.statsPickerArrow}
              activeOpacity={pickerYear >= now.getFullYear() ? 1 : 0.7}
              onPress={() => pickerYear < now.getFullYear() && setPickerYear((y) => y + 1)}
            >
              <Ionicons name="chevron-forward" size={20} color={pickerYear >= now.getFullYear() ? '#C4C4C6' : '#000000'} />
            </TouchableOpacity>
          </View>
          <View style={statStyles.statsPickerMonthGrid}>
            {Array.from({ length: 12 }, (_, i) => {
              const isAfter = pickerYear > now.getFullYear() || (pickerYear === now.getFullYear() && i > now.getMonth());
              const isSelected = pickerYear === statYear && i === statMonth;
              const isNowMonth = pickerYear === now.getFullYear() && i === now.getMonth();
              return (
                <TouchableOpacity
                  key={i}
                  style={[
                    statStyles.statsPickerMonthBtn,
                    isSelected && statStyles.statsPickerMonthBtnSelected,
                    isAfter && statStyles.statsPickerMonthBtnDisabled,
                  ]}
                  activeOpacity={isAfter ? 1 : 0.75}
                  onPress={() => {
                    if (isAfter) return;
                    setStatYear(pickerYear);
                    setStatMonth(i);
                    setPickerVisible(false);
                  }}
                >
                  <Text
                    style={[
                      statStyles.statsPickerMonthText,
                      isSelected && statStyles.statsPickerMonthTextSelected,
                      isNowMonth && !isSelected && statStyles.statsPickerMonthTextNow,
                      isAfter && statStyles.statsPickerMonthTextDisabled,
                    ]}
                  >
                    {i + 1}월
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
    </>
  );
}

// ── 메인 ───────────────────────────────────────────────────────
export default function HistoryScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const now = new Date();
  const [records, setRecords] = useState<RunRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [statPeriod, setStatPeriod] = useState<StatPeriod>('week');
  const [goals, setGoals] = useState<Record<StatPeriod, number>>(DEFAULT_GOALS);
  const [showGoal, setShowGoal] = useState(false);

  const loadRecords = useCallback(async (pg = 0, append = false) => {
    try {
      if (pg === 0) setLoadingRecords(true);
      else setLoadingMore(true);
      const { records: newRecs, totalPages: tp } = await getRecords(pg, 10);
      setTotalPages(tp);
      setPage(pg);
      setRecords((prev) => append ? [...prev, ...newRecs] : newRecs);
    } catch {
      // keep empty records on error
    } finally {
      setLoadingRecords(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => { void loadRecords(0); }, [loadRecords]);

  const loadMore = useCallback(() => {
    if (page + 1 < totalPages && !loadingMore) {
      void loadRecords(page + 1, true);
    }
  }, [page, totalPages, loadingMore, loadRecords]);

  const streakInfo = useMemo(() => calcStreak(records), [records]);

  const todayStr = toDateKey(now.getFullYear(), now.getMonth(), now.getDate());

  const recordsByDate = useMemo(
    () =>
      records.reduce<Record<string, RunRecord[]>>((acc, record) => {
        const dateKey = record.startTime.split('T')[0];
        if (!acc[dateKey]) acc[dateKey] = [];
        acc[dateKey].push(record);
        return acc;
      }, {}),
    [records],
  );

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const weeks = useMemo(() => {
    const cells: (number | null)[] = [
      ...Array.from({ length: firstDay }, () => null),
      ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
    ];
    while (cells.length < 42) cells.push(null);
    const rows: (number | null)[][] = [];
    for (let index = 0; index < cells.length; index += 7) {
      rows.push(cells.slice(index, index + 7));
    }
    return rows;
  }, [daysInMonth, firstDay]);

  const prevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
    if (isCurrentMonth) return;
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();

  const [streakVisible, setStreakVisible] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerYear, setPickerYear] = useState(year);

  const openPicker = () => {
    setPickerYear(year);
    setPickerVisible(true);
  };

  const selectMonth = (m: number) => {
    const isAfterNow = pickerYear > now.getFullYear() || (pickerYear === now.getFullYear() && m > now.getMonth());
    if (isAfterNow) return;
    setYear(pickerYear);
    setMonth(m);
    setPickerVisible(false);
  };

  const openRecord = (record?: RunRecord) => {
    if (!record) return;
    navigation.navigate('RecordDetail', { record });
  };

  if (loadingRecords) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* ── 공통 헤더 ── */}
      <View style={[styles.headerOuter, { paddingTop: insets.top + 14 }]}>
        {viewMode === 'calendar' ? (
          <View style={styles.header}>
            <View style={styles.monthNav}>
              <TouchableOpacity style={styles.navArrow} activeOpacity={0.7} onPress={prevMonth}>
                <Ionicons name="chevron-back" size={22} color="#000000" />
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.7} onPress={openPicker}>
                <Text style={styles.monthTitle}>{year}. {month + 1}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.navArrow}
                activeOpacity={isCurrentMonth ? 1 : 0.7}
                onPress={nextMonth}
              >
                <Ionicons name="chevron-forward" size={22} color={isCurrentMonth ? '#C4C4C6' : '#000000'} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.streakPill} activeOpacity={0.8} onPress={() => setStreakVisible(true)}>
              <Ionicons name="flame" size={14} color="#FF6B35" />
              <Text style={styles.streakPillText}>{streakInfo.current}일</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.statsHeader}>
            <Text style={styles.statsLabel}>기록</Text>
            <TouchableOpacity style={styles.headerIcon} activeOpacity={0.7} onPress={() => setShowGoal(true)}>
              <Ionicons name="flag-outline" size={23} color="#000000" />
            </TouchableOpacity>
          </View>
        )}

        {/* ── 뷰 전환 토글 ── */}
        <View style={styles.toggleWrap}>
          <TouchableOpacity
            style={[styles.toggleBtn, viewMode === 'calendar' && styles.toggleBtnActive]}
            onPress={() => setViewMode('calendar')}
            activeOpacity={0.75}
          >
            <Text style={[styles.toggleText, viewMode === 'calendar' && styles.toggleTextActive]}>달력</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, viewMode === 'stats' && styles.toggleBtnActive]}
            onPress={() => setViewMode('stats')}
            activeOpacity={0.75}
          >
            <Text style={[styles.toggleText, viewMode === 'stats' && styles.toggleTextActive]}>통계</Text>
          </TouchableOpacity>
        </View>

      </View>

      {/* ── 컨텐츠 ── */}
      {viewMode === 'calendar' ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.calContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.weekdayRow}>
            {DAY_LABELS.map((label) => (
              <Text key={label} style={styles.weekdayText}>{label}</Text>
            ))}
          </View>

          <View style={styles.calendar}>
            {weeks.map((week, weekIndex) => (
              <View key={weekIndex} style={styles.weekRow}>
                {week.map((day, dayIndex) => {
                  if (!day) return <View key={dayIndex} style={styles.dayCell} />;
                  const dateKey = toDateKey(year, month, day);
                  const record = recordsByDate[dateKey]?.[0];
                  const isToday = dateKey === todayStr;
                  return (
                    <TouchableOpacity
                      key={dayIndex}
                      style={styles.dayCell}
                      activeOpacity={record ? 0.75 : 1}
                      onPress={() => openRecord(record)}
                    >
                      {isToday ? (
                        <View style={styles.todayBadge}>
                          <Text style={styles.todayText}>오늘</Text>
                        </View>
                      ) : (
                        <Text style={styles.dayNumber}>{day}</Text>
                      )}
                      <ActivitySticker day={day} record={record} faded={!record} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>

          {page + 1 < totalPages && (
            <TouchableOpacity
              style={styles.loadMoreBtn}
              onPress={loadMore}
              activeOpacity={0.75}
              disabled={loadingMore}
            >
              {loadingMore
                ? <ActivityIndicator size="small" color={colors.primary} />
                : <Text style={styles.loadMoreText}>이전 기록 더 보기</Text>
              }
            </TouchableOpacity>
          )}
        </ScrollView>
      ) : (
        <StatsView
          onOpenRecord={openRecord}
          showGoal={showGoal}
          onGoalClose={() => setShowGoal(false)}
          goals={goals}
          onGoalsChange={setGoals}
          period={statPeriod}
          onPeriodChange={setStatPeriod}
          allRecords={records}
          onLoadMore={loadMore}
          loadingMore={loadingMore}
          hasMore={page + 1 < totalPages}
        />
      )}

      <StreakModal visible={streakVisible} onClose={() => setStreakVisible(false)} records={records} />

      {/* ── 연/월 피커 모달 ── */}
      <Modal visible={pickerVisible} transparent animationType="fade" onRequestClose={() => setPickerVisible(false)}>
        <Pressable style={styles.pickerBackdrop} onPress={() => setPickerVisible(false)}>
          <Pressable style={styles.pickerCard} onPress={() => {}}>
            {/* 연도 선택 */}
            <View style={styles.pickerYearRow}>
              <TouchableOpacity
                style={styles.pickerArrow}
                activeOpacity={0.7}
                onPress={() => setPickerYear((y) => y - 1)}
              >
                <Ionicons name="chevron-back" size={20} color="#000000" />
              </TouchableOpacity>
              <Text style={styles.pickerYearText}>{pickerYear}</Text>
              <TouchableOpacity
                style={styles.pickerArrow}
                activeOpacity={pickerYear >= now.getFullYear() ? 1 : 0.7}
                onPress={() => pickerYear < now.getFullYear() && setPickerYear((y) => y + 1)}
              >
                <Ionicons name="chevron-forward" size={20} color={pickerYear >= now.getFullYear() ? '#C4C4C6' : '#000000'} />
              </TouchableOpacity>
            </View>

            {/* 월 그리드 */}
            <View style={styles.pickerMonthGrid}>
              {Array.from({ length: 12 }, (_, i) => {
                const isAfter = pickerYear > now.getFullYear() || (pickerYear === now.getFullYear() && i > now.getMonth());
                const isSelected = pickerYear === year && i === month;
                const isToday = pickerYear === now.getFullYear() && i === now.getMonth();
                return (
                  <TouchableOpacity
                    key={i}
                    style={[
                      styles.pickerMonthBtn,
                      isSelected && styles.pickerMonthBtnSelected,
                      isAfter && styles.pickerMonthBtnDisabled,
                    ]}
                    activeOpacity={isAfter ? 1 : 0.75}
                    onPress={() => selectMonth(i)}
                  >
                    <Text
                      style={[
                        styles.pickerMonthText,
                        isSelected && styles.pickerMonthTextSelected,
                        isToday && !isSelected && styles.pickerMonthTextToday,
                        isAfter && styles.pickerMonthTextDisabled,
                      ]}
                    >
                      {i + 1}월
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

// ── 공통 스타일 ────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  headerOuter: {
    paddingHorizontal: 24,
    backgroundColor: '#FFFFFF',
    paddingBottom: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  navArrow: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 36,
    lineHeight: 44,
    fontWeight: '900',
    letterSpacing: -0.8,
    color: '#000000',
  },
  statsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  statsLabel: {
    fontSize: 36,
    lineHeight: 44,
    fontFamily: 'Pretendard-Bold',
    letterSpacing: -0.8,
    color: '#000000',
  },
  headerIcon: {
    width: 29,
    height: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 토글
  toggleWrap: {
    flexDirection: 'row',
    backgroundColor: '#F2F3F5',
    borderRadius: 12,
    padding: 3,
    marginBottom: 14,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  toggleBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E8E93',
  },
  toggleTextActive: {
    color: '#000000',
  },
  // 달력
  scroll: {
    flex: 1,
  },
  calContent: {
    paddingHorizontal: 24,
    paddingBottom: 56,
    paddingTop: 4,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '600',
    color: '#8E8E93',
  },
  calendar: {
    gap: 20,
  },
  weekRow: {
    flexDirection: 'row',
  },
  dayCell: {
    flex: 1,
    minHeight: 98,
    alignItems: 'center',
  },
  dayNumber: {
    height: 23,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '500',
    color: '#202124',
    textAlign: 'center',
  },
  todayBadge: {
    height: 23,
    minWidth: 42,
    borderRadius: 12,
    backgroundColor: '#55B86A',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 9,
  },
  todayText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  // 스트릭 pill
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF3ED',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  streakPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FF6B35',
  },
  // 피커 모달
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  pickerCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
  },
  pickerYearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  pickerArrow: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerYearText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000000',
    letterSpacing: -0.3,
  },
  pickerMonthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pickerMonthBtn: {
    width: '22%',
    flexGrow: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F2F3F5',
    alignItems: 'center',
  },
  pickerMonthBtnSelected: {
    backgroundColor: '#000000',
  },
  pickerMonthBtnDisabled: {
    backgroundColor: '#F9F9F9',
  },
  pickerMonthText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  pickerMonthTextSelected: {
    color: '#FFFFFF',
  },
  pickerMonthTextToday: {
    color: '#55B86A',
  },
  pickerMonthTextDisabled: {
    color: '#C4C4C6',
  },
  // 더 보기 버튼
  loadMoreBtn: {
    marginTop: 20,
    marginHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#F2F3F5',
    alignItems: 'center',
  },
  loadMoreText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4A4A4A',
  },
});

// ── 달력 스티커 스타일 ─────────────────────────────────────────
const calStyles = StyleSheet.create({
  stickerWrap: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginTop: 7,
  },
  sticker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  face: {
    flexDirection: 'row',
    gap: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eye: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#D2D5DA',
  },
  eyeActive: {
    width: 4,
    height: 4,
    backgroundColor: '#1F2429',
  },
  mouth: {
    width: 8,
    height: 3,
    borderRadius: 4,
    backgroundColor: '#1F2429',
    marginTop: 5,
  },
  stickerLabel: {
    maxWidth: 58,
    marginTop: 6,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 3,
    backgroundColor: '#F1F2F4',
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '700',
    color: '#8E8E93',
    textAlign: 'center',
  },
});

// ── 통계 스타일 ────────────────────────────────────────────────
const statStyles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 20,
  },
  // 기간 탭
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
    marginBottom: 24,
  },
  periodBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  periodBtn: {
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F2F3F5',
  },
  periodBtnActive: {
    backgroundColor: '#000000',
  },
  periodBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E8E93',
  },
  periodBtnTextActive: {
    color: '#FFFFFF',
  },
  // 메인 숫자
  heroSection: {
    marginBottom: 24,
  },
  heroPeriod: {
    fontSize: 13,
    fontWeight: '500',
    color: '#8E8E93',
    marginBottom: 4,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  heroNum: {
    fontSize: 52,
    fontWeight: '800',
    letterSpacing: -2,
    color: '#000000',
    lineHeight: 58,
  },
  heroUnit: {
    fontSize: 20,
    fontWeight: '600',
    color: '#4A4A4A',
    marginBottom: 8,
  },
  heroSub: {
    fontSize: 14,
    fontWeight: '400',
    color: '#8E8E93',
    marginTop: 2,
  },
  // 목표 진행 바
  goalBar: {
    marginBottom: 20,
  },
  goalBarTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EFEFEF',
    overflow: 'hidden',
    marginBottom: 8,
  },
  goalBarFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#55B86A',
  },
  goalBarMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalBarText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#8E8E93',
  },
  goalBarPct: {
    fontSize: 12,
    fontWeight: '700',
    color: '#55B86A',
  },
  // 차트 카드
  chartCard: {
    backgroundColor: '#F9F9F9',
    borderRadius: 16,
    padding: 20,
    marginBottom: 14,
  },
  chartTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8E8E93',
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chartWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
  },
  barTrack: {
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bar: {
    width: '72%',
    borderRadius: 5,
  },
  barLabel: {
    marginTop: 6,
    fontSize: 10,
    fontWeight: '500',
    color: '#C4C4C6',
  },
  barLabelActive: {
    color: '#1C1C1E',
    fontWeight: '700',
  },
  // 요약 카드
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#F9F9F9',
    borderRadius: 14,
    padding: 14,
  },
  summaryCardMid: {
    flex: 1.3,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#8E8E93',
    marginBottom: 6,
  },
  summaryVal: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000000',
    letterSpacing: -0.3,
  },
  summaryUnit: {
    fontSize: 11,
    fontWeight: '400',
    color: '#8E8E93',
    marginTop: 2,
  },
  // 최근 기록
  recentSection: {
    marginBottom: 8,
  },
  recentTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8E8E93',
    marginBottom: 4,
    letterSpacing: 0.2,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EBEBEB',
    gap: 12,
  },
  recentDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#55B86A',
    flexShrink: 0,
  },
  recentInfo: {
    flex: 1,
  },
  recentName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 2,
  },
  recentDate: {
    fontSize: 12,
    fontWeight: '400',
    color: '#8E8E93',
  },
  recentRight: {
    alignItems: 'flex-end',
  },
  recentDist: {
    fontSize: 15,
    fontWeight: '700',
    color: '#000000',
  },
  recentPace: {
    fontSize: 12,
    fontWeight: '400',
    color: '#8E8E93',
    marginTop: 1,
  },
  loadMoreBtn: {
    marginTop: 8,
    marginBottom: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#F2F3F5',
    alignItems: 'center',
  },
  loadMoreText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4A4A4A',
  },
  periodNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  periodNavBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodNavLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#000000',
    minWidth: 112,
    textAlign: 'center',
  },
  statsPickerCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
  },
  statsPickerYearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statsPickerArrow: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsPickerYearText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000000',
    letterSpacing: -0.3,
  },
  statsPickerMonthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statsPickerMonthBtn: {
    width: '22%',
    flexGrow: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F2F3F5',
    alignItems: 'center',
  },
  statsPickerMonthBtnSelected: {
    backgroundColor: '#000000',
  },
  statsPickerMonthBtnDisabled: {
    backgroundColor: '#F9F9F9',
  },
  statsPickerMonthText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  statsPickerMonthTextSelected: {
    color: '#FFFFFF',
  },
  statsPickerMonthTextNow: {
    color: '#55B86A',
  },
  statsPickerMonthTextDisabled: {
    color: '#C4C4C6',
  },
  emptyBox: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#C4C4C6',
  },
});

// ── 모달 공통 스타일 ───────────────────────────────────────────
const modalStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    alignItems: 'center',
  },
  // ── 스트릭 ──
  flameBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFF3ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  streakNum: {
    fontSize: 52,
    fontWeight: '800',
    letterSpacing: -2,
    color: '#000000',
    lineHeight: 58,
  },
  streakLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#8E8E93',
    marginTop: 4,
    marginBottom: 24,
  },
  dotsWrap: {
    flexDirection: 'row',
    gap: 5,
    marginBottom: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#EFEFEF',
  },
  dotActive: {
    backgroundColor: '#FF6B35',
  },
  dotsCaption: {
    fontSize: 11,
    fontWeight: '500',
    color: '#C4C4C6',
    marginBottom: 20,
  },
  streakStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#F2F3F5',
    paddingTop: 16,
  },
  streakStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  streakStatVal: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000000',
    letterSpacing: -0.5,
  },
  streakStatSub: {
    fontSize: 12,
    fontWeight: '400',
    color: '#8E8E93',
    marginTop: 3,
  },
  streakStatDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#F2F3F5',
  },
  // ── 목표 ──
  goalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 24,
    alignSelf: 'flex-start',
  },
  goalAdjust: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 24,
  },
  adjustBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F2F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalValWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  goalVal: {
    fontSize: 44,
    fontWeight: '800',
    letterSpacing: -1.5,
    color: '#000000',
    lineHeight: 50,
  },
  goalUnit: {
    fontSize: 18,
    fontWeight: '600',
    color: '#4A4A4A',
    marginBottom: 6,
  },
  progressTrack: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F2F3F5',
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#55B86A',
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#8E8E93',
    marginBottom: 24,
    alignSelf: 'flex-start',
  },
  doneBtn: {
    width: '100%',
    paddingVertical: 15,
    borderRadius: 14,
    backgroundColor: '#000000',
    alignItems: 'center',
  },
  doneBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
