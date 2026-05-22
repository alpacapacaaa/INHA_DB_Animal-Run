import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getShoes, addShoe, deleteShoe } from '../api/shoes';
import { colors } from '../theme';
import { formatDistance } from '../lib/format';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/Toast';
import type { RunningShoe } from '../types';
import type { MyPageStackScreenProps } from '../navigation/types';

const SHOE_ACCENTS = ['#2563EB', '#FB7185', '#059669', '#F59E0B', '#8B5CF6'];
function getShoeAccent(index: number) { return SHOE_ACCENTS[index % SHOE_ACCENTS.length]; }

type Props = MyPageStackScreenProps<'Shoes'>;

export default function ShoesScreen({ navigation }: Props) {
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const [shoes, setShoes] = useState<RunningShoe[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [shoeName, setShoeName] = useState('');
  const [brand, setBrand] = useState('');
  const [goalDistance, setGoalDistance] = useState('600');
  const [submitting, setSubmitting] = useState(false);

  const loadShoes = useCallback(async () => {
    try {
      setLoading(true);
      setShoes(await getShoes());
    } catch {
      showToast('신발 목록을 불러오지 못했어요.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { void loadShoes(); }, [loadShoes]);

  const canAdd = shoeName.trim().length > 0 && brand.trim().length > 0 && Number(goalDistance) > 0;

  const handleAdd = async () => {
    if (!canAdd || submitting) return;
    setSubmitting(true);
    try {
      await addShoe({
        shoeName: shoeName.trim(),
        brand: brand.trim(),
        goalDistance: Number(goalDistance) || 600,
      });
      setShoeName('');
      setBrand('');
      setGoalDistance('600');
      setAddModalVisible(false);
      showToast('신발이 추가됐어요!');
      void loadShoes();
    } catch {
      showToast('신발 추가에 실패했어요.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (shoe: RunningShoe) => {
    Alert.alert('신발 삭제', `"${shoe.brand} ${shoe.shoeName}"을(를) 삭제할까요?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteShoe(shoe.id);
            setShoes((prev) => prev.filter((s) => s.id !== shoe.id));
            showToast('삭제됐어요.', 'error');
          } catch {
            showToast('삭제에 실패했어요.', 'error');
          }
        },
      },
    ]);
  };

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
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <TouchableOpacity style={styles.iconButton} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.titlePill}>
            <Text style={styles.titlePillText}>신발 모아보기</Text>
          </View>
          <TouchableOpacity style={styles.iconButton} onPress={() => setAddModalVisible(true)}>
            <Ionicons name="add" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>

        {shoes.length === 0 ? (
          <EmptyState icon="footsteps-outline" title="등록된 신발이 없어요" description="+ 버튼으로 러닝화를 추가하세요" />
        ) : (
          <View style={styles.shoeList}>
            {shoes.map((shoe, index) => {
              const accent = getShoeAccent(index);
              const goal = shoe.goalDistance || 600;
              const pct = Math.min((shoe.totalDistance / goal) * 100, 100);
              const nearRetire = pct >= 80;
              return (
                <View key={shoe.id} style={styles.shoeCard}>
                  <View style={[styles.shoeBadge, { backgroundColor: accent }]}>
                    <MaterialCommunityIcons name="shoe-print" size={28} color="#FFFFFF" />
                  </View>
                  <View style={styles.shoeInfo}>
                    <View style={styles.shoeNameRow}>
                      <Text style={styles.shoeBrand}>{shoe.brand}</Text>
                      {nearRetire && (
                        <View style={styles.warnPill}>
                          <Text style={styles.warnText}>교체 권장</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.shoeName}>{shoe.shoeName}</Text>
                    <View style={styles.shoeStats}>
                      <Text style={styles.shoeDistance}>{formatDistance(shoe.totalDistance)}km</Text>
                      <Text style={styles.shoeDistanceMax}> / {goal}km</Text>
                    </View>
                    <View style={styles.track}>
                      <View style={[styles.trackFill, { width: `${pct}%`, backgroundColor: nearRetire ? colors.danger : accent }]} />
                    </View>
                  </View>
                  <TouchableOpacity style={styles.deleteBtn} activeOpacity={0.7} onPress={() => handleDelete(shoe)}>
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.tip}>
          <Ionicons name="information-circle-outline" size={16} color={colors.subtext} />
          <Text style={styles.tipText}>일반적으로 600~800km마다 교체를 권장해요.</Text>
        </View>
      </ScrollView>

      <Modal visible={addModalVisible} transparent animationType="fade" onRequestClose={() => setAddModalVisible(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setAddModalVisible(false)} />
        <View style={[styles.addSheet, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.addSheetTitle}>신발 추가</Text>

          <Text style={styles.addLabel}>브랜드</Text>
          <TextInput
            style={styles.addInput}
            value={brand}
            onChangeText={setBrand}
            placeholder="예: 나이키"
            placeholderTextColor={colors.subtext}
          />

          <Text style={styles.addLabel}>모델명</Text>
          <TextInput
            style={styles.addInput}
            value={shoeName}
            onChangeText={setShoeName}
            placeholder="예: 페가수스 41"
            placeholderTextColor={colors.subtext}
          />

          <Text style={styles.addLabel}>목표 거리 (km)</Text>
          <TextInput
            style={styles.addInput}
            value={goalDistance}
            onChangeText={setGoalDistance}
            placeholder="600"
            placeholderTextColor={colors.subtext}
            keyboardType="numeric"
          />

          <View style={styles.addBtnRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setAddModalVisible(false)}>
              <Text style={styles.cancelBtnText}>취소</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, (!canAdd || submitting) && { opacity: 0.4 }]}
              disabled={!canAdd || submitting}
              onPress={() => { void handleAdd(); }}
            >
              <Text style={styles.confirmBtnText}>추가</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.card },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32, gap: 20 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  iconButton: { width: 42, height: 42, borderRadius: 18, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  titlePill: { flex: 1, borderRadius: 18, backgroundColor: colors.card, paddingHorizontal: 18, paddingVertical: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  titlePillText: { fontSize: 15, fontWeight: '600', color: colors.text, textAlign: 'center' },
  shoeList: { gap: 16 },
  shoeCard: { flexDirection: 'row', gap: 16, backgroundColor: colors.card, borderRadius: 22, padding: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, alignItems: 'flex-start' },
  shoeBadge: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  shoeInfo: { flex: 1, gap: 6 },
  shoeNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shoeBrand: { fontSize: 12, fontWeight: '600', color: colors.subtext },
  warnPill: { borderRadius: 999, backgroundColor: '#FFE4E1', paddingHorizontal: 8, paddingVertical: 3 },
  warnText: { fontSize: 11, fontWeight: '700', color: colors.danger },
  shoeName: { fontSize: 17, fontWeight: '700', color: colors.text },
  shoeStats: { flexDirection: 'row', alignItems: 'baseline' },
  shoeDistance: { fontSize: 20, fontWeight: '800', color: colors.text },
  shoeDistanceMax: { fontSize: 13, color: colors.subtext },
  track: { height: 7, borderRadius: 999, backgroundColor: colors.mutedCard, overflow: 'hidden', marginTop: 4 },
  trackFill: { height: 7, borderRadius: 999 },
  deleteBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF0F0' },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  tipText: { fontSize: 13, color: colors.subtext, lineHeight: 20 },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  addSheet: { position: 'absolute', left: 20, right: 20, bottom: 40, backgroundColor: colors.card, borderRadius: 24, padding: 24, gap: 10 },
  addSheetTitle: { fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 4 },
  addLabel: { fontSize: 13, fontWeight: '600', color: colors.subtext },
  addInput: { backgroundColor: colors.mutedCard, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, color: colors.text, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  addBtnRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  cancelBtn: { flex: 1, borderRadius: 12, borderWidth: 1, borderColor: colors.line, paddingVertical: 13, alignItems: 'center' },
  cancelBtnText: { fontSize: 15, fontWeight: '600', color: colors.subtext },
  confirmBtn: { flex: 1, borderRadius: 12, backgroundColor: colors.primary, paddingVertical: 13, alignItems: 'center' },
  confirmBtnText: { fontSize: 15, fontWeight: '700', color: colors.card },
});
