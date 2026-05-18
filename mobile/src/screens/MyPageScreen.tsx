import type { ComponentProps } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { mockUserProfile } from '../data/mockData';
import { colors } from '../theme';
import { formatDistance } from '../lib/format';
import { useToast } from '../components/Toast';
import type { MyPageStackScreenProps } from '../navigation/types';

type Props = MyPageStackScreenProps<'MyPageHome'>;
type IoniconName = ComponentProps<typeof Ionicons>['name'];

interface MenuItem {
  label: string;
  value: string;
  icon: IoniconName | 'shoe-print';
  onPress?: () => void;
  danger?: boolean;
}

const levelLabel = (level?: string) => {
  const map: Record<string, string> = { BEGINNER: '입문 러너', INTERMEDIATE: '중급 러너', ADVANCED: '고급 러너', ELITE: '엘리트' };
  return level ? (map[level] ?? level) : '레벨 미측정';
};

export default function MyPageScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const menuItems: MenuItem[] = [
    { label: '러너 등급', value: levelLabel(mockUserProfile.level), icon: 'sparkles-outline', onPress: () => navigation.navigate('LevelTest') },
    { label: '러닝 테스트', value: mockUserProfile.levelTested ? '완료됨' : '테스트 하기', icon: 'timer-outline', onPress: () => navigation.navigate('LevelTest') },
    { label: '신발 모아보기', value: `${mockUserProfile.shoes.length}개`, icon: 'shoe-print', onPress: () => navigation.navigate('Shoes') },
    { label: '기록 모아보기', value: `${mockUserProfile.records.length}개`, icon: 'documents-outline', onPress: () => navigation.navigate('LevelTest') },
    { label: '코스 수정, 삭제하기', value: '관리하기', icon: 'create-outline', onPress: () => showToast('준비 중인 기능이에요.', 'info') },
    { label: '관리자 문의', value: '문의하기', icon: 'help-circle-outline', onPress: () => showToast('문의 기능은 준비 중이에요.', 'info') },
    {
      label: '탈퇴',
      value: '계정 삭제',
      icon: 'trash-outline',
      danger: true,
      onPress: () =>
        Alert.alert('탈퇴 확인', '정말 탈퇴하시겠어요? 모든 기록이 삭제됩니다.', [
          { text: '취소', style: 'cancel' },
          { text: '탈퇴', style: 'destructive', onPress: () => showToast('탈퇴 처리됐어요.', 'error') },
        ]),
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity activeOpacity={0.7} onPress={() => showToast('준비 중인 기능이에요.', 'info')}>
          <Ionicons name="settings-outline" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Profile section */}
      <View style={styles.profileSection}>

        {/* Avatar + Stats */}
        <View style={styles.profileRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{mockUserProfile.name.charAt(0)}</Text>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{formatDistance(mockUserProfile.totalDistance)}</Text>
              <Text style={styles.statLabel}>km</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{mockUserProfile.records.length}</Text>
              <Text style={styles.statLabel}>기록</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{mockUserProfile.shoes.length}</Text>
              <Text style={styles.statLabel}>신발</Text>
            </View>
          </View>
        </View>

        {/* Name */}
        <Text style={styles.profileName}>{mockUserProfile.name}</Text>

        {/* Sub-info */}
        <View style={styles.metaRow}>
          <Ionicons name="trophy-outline" size={13} color={colors.subtext} />
          <Text style={styles.metaText}>{levelLabel(mockUserProfile.level)}</Text>
          <Text style={styles.metaDot}>·</Text>
          <Ionicons name="speedometer-outline" size={13} color={colors.subtext} />
          <Text style={styles.metaText}>평균 {mockUserProfile.averagePace.toFixed(2)}/km</Text>
        </View>

        {/* Profile edit button */}
        <TouchableOpacity
          style={styles.editBtn}
          activeOpacity={0.8}
          onPress={() => showToast('프로필 편집은 준비 중이에요.', 'info')}
        >
          <Text style={styles.editBtnText}>프로필 편집</Text>
        </TouchableOpacity>
      </View>

      {/* Divider */}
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
            <Text style={[styles.menuTitle, item.danger && styles.menuTitleDanger]}>
              {item.label}
            </Text>
            <View style={styles.menuRight}>
              <Text style={[styles.menuValue, item.danger && styles.menuTitleDanger]}>
                {item.value}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.line} />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.card },
  content: { paddingBottom: 48 },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 8,
  },

  /* Profile */
  profileSection: { paddingHorizontal: 20, paddingBottom: 28 },

  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginBottom: 16,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.mutedCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 28, fontWeight: '700', color: colors.text },
  statsRow: { flex: 1, flexDirection: 'row' },
  statCell: { flex: 1, alignItems: 'center', gap: 6 },
  statValue: { fontSize: 20, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 12, color: colors.subtext, fontWeight: '500' },

  profileName: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 10,
  },

  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 24,
  },
  metaText: { fontSize: 13, color: colors.subtext, fontWeight: '500' },
  metaDot: { fontSize: 13, color: colors.line, marginHorizontal: 2 },

  editBtn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  editBtnText: { fontSize: 15, fontWeight: '600', color: colors.text },

  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
    marginHorizontal: 20,
    marginBottom: 8,
  },

  /* Menu */
  menuPanel: { paddingHorizontal: 20 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    paddingVertical: 18,
  },
  menuTitle: { fontSize: 15, fontWeight: '500', color: colors.text },
  menuTitleDanger: { color: colors.danger },
  menuRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  menuValue: { fontSize: 14, color: colors.subtext, fontWeight: '500' },
});
