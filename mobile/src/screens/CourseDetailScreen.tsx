import { useState } from 'react';
import { Image, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import EmptyState from '../components/EmptyState';
import { getCourseById } from '../data/mockData';
import { colors } from '../theme';
import { difficultyLabel, formatDistance } from '../lib/format';
import type { CourseStackScreenProps } from '../navigation/types';

type Props = CourseStackScreenProps<'CourseDetail'>;

const LEVEL_COLORS = ['#E468C7', '#FFE071', '#4FB250', '#4879EF', '#F47B52', '#E24A45', '#9144D5', '#4A4A4A'];

function FacilityItem({
  icon,
  label,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
}) {
  return (
    <View style={styles.facilityItem}>
      <MaterialCommunityIcons name={icon} size={24} color="#000000" />
      <Text style={styles.facilityText}>{label}</Text>
    </View>
  );
}

export default function CourseDetailScreen({ route, navigation }: Props) {
  const { courseId } = route.params;
  const course = getCourseById(courseId);
  const [liked, setLiked] = useState(false);
  const insets = useSafeAreaInsets();

  if (!course) {
    return <EmptyState icon="map-outline" title="코스를 찾을 수 없어요" />;
  }

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Shape Run에서 "${course.name}" 코스를 달려봐요. 거리: ${formatDistance(course.distance)}km`,
      });
    } catch {
      // share cancelled
    }
  };

  const handleStartRun = () => {
    navigation.getParent()?.navigate('Run', {
      screen: 'RunTracker',
      params: { courseId: course.id },
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Image source={{ uri: course.coverImageUrl }} style={styles.heroImage} resizeMode="cover" />
          <View style={styles.heroOverlay} />
          <TouchableOpacity style={[styles.backButton, { top: insets.top + 12 }]} onPress={() => navigation.goBack()} activeOpacity={0.75}>
            <Ionicons name="chevron-back" size={34} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.sheet}>
          <View style={styles.handle} />

          <Text style={styles.title}>{course.name}</Text>
          <Text style={styles.address}>{course.region} {course.district} · {course.shapeType} 코스</Text>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionButton} activeOpacity={0.75} onPress={handleStartRun}>
              <Ionicons name="navigate-outline" size={27} color="#000000" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton} activeOpacity={0.75} onPress={handleShare}>
              <Ionicons name="map-outline" size={27} color="#50B96A" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton} activeOpacity={0.75} onPress={() => setLiked((prev) => !prev)}>
              <Ionicons name={liked ? 'heart' : 'heart-outline'} size={28} color={liked ? colors.danger : '#D94A8C'} />
            </TouchableOpacity>
          </View>

          <View style={styles.infoSection}>
            <Text style={styles.sectionTitle}>코스 정보</Text>
            <Text style={styles.sectionSub}>달리기 전에 확인하세요</Text>

            <View style={styles.facilityGrid}>
              <FacilityItem icon="map-marker-distance" label={`${formatDistance(course.distance)}km`} />
              <FacilityItem icon="terrain" label={difficultyLabel(course.difficulty)} />
              <FacilityItem icon="shoe-print" label={`완주 ${course.completedCount.toLocaleString()}회`} />
              <FacilityItem icon="heart-outline" label={`좋아요 ${course.likes.toLocaleString()}`} />
              <FacilityItem icon="star-outline" label={`후기 ${course.reviewScore.toFixed(1)}`} />
            </View>
          </View>

          <View style={styles.infoSection}>
            <Text style={styles.sectionTitle}>난이도</Text>
            <Text style={styles.sectionSub}>공식 평가와 유저 후기를 함께 반영했어요.</Text>
            <View style={styles.levelBar}>
              {LEVEL_COLORS.map((color) => (
                <View key={color} style={[styles.levelSegment, { backgroundColor: color }]} />
              ))}
            </View>
          </View>

          <View style={styles.reportBox}>
            <Ionicons name="alert-circle-outline" size={24} color="#000000" />
            <Text style={styles.reportText}>정보가 없거나 잘못된 정보가 있다면 알려주세요.</Text>
          </View>

          <TouchableOpacity style={styles.primaryButton} activeOpacity={0.85} onPress={handleStartRun}>
            <Ionicons name="download-outline" size={23} color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>달리기 시작</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    paddingBottom: 26,
  },
  hero: {
    height: 318,
    backgroundColor: '#E9ECEF',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  backButton: {
    position: 'absolute',
    left: 18,
    top: 53,
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    marginTop: -28,
    borderTopLeftRadius: 31,
    borderTopRightRadius: 31,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 22,
    paddingTop: 11,
    paddingBottom: 26,
  },
  handle: {
    width: 64,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E5E8EB',
    alignSelf: 'center',
    marginBottom: 29,
  },
  title: {
    fontSize: 28,
    lineHeight: 35,
    fontWeight: '900',
    letterSpacing: -0.6,
    color: '#000000',
    textAlign: 'center',
  },
  address: {
    marginTop: 7,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    color: '#B4BAC3',
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 11,
    marginTop: 29,
    marginBottom: 33,
  },
  actionButton: {
    flex: 1,
    height: 58,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#D7D7D7',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  infoSection: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '900',
    letterSpacing: -0.3,
    color: '#000000',
  },
  sectionSub: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    color: '#C1C6CE',
  },
  facilityGrid: {
    marginTop: 25,
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 22,
  },
  facilityItem: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  facilityText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '700',
    color: '#222222',
  },
  levelBar: {
    marginTop: 24,
    height: 52,
    borderRadius: 8,
    flexDirection: 'row',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#D9D9D9',
  },
  levelSegment: {
    flex: 1,
  },
  reportBox: {
    height: 57,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#D4D4D4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 17,
  },
  reportText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    color: '#7F858C',
  },
  primaryButton: {
    height: 61,
    borderRadius: 16,
    backgroundColor: '#50B96A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});
