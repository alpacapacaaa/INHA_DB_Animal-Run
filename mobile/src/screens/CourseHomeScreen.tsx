import { useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mockCourses } from '../data/mockData';
import { colors } from '../theme';
import { difficultyLabel } from '../lib/format';
import type { CourseStackScreenProps } from '../navigation/types';

type Props = CourseStackScreenProps<'CourseHome'>;

function courseTags(course: (typeof mockCourses)[number]) {
  return [
    difficultyLabel(course.difficulty),
    course.isOfficial ? '공식' : '사용자',
    course.shapeType,
  ];
}

export default function CourseHomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');

  const visibleCourses = useMemo(() => {
    const q = search.trim();
    if (!q) return mockCourses;

    return mockCourses.filter(
      (course) =>
        course.name.includes(q) ||
        course.region.includes(q) ||
        course.district.includes(q) ||
        course.shapeType.includes(q),
    );
  }, [search]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={25} color="#A7ADB4" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
          placeholder="코스 이름, 지역"
          placeholderTextColor="#A7ADB4"
          returnKeyType="search"
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')} activeOpacity={0.7}>
            <Ionicons name="close-circle" size={20} color="#A7ADB4" />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.courseList}>
        {visibleCourses.map((course) => (
          <TouchableOpacity
            key={course.id}
            activeOpacity={0.86}
            onPress={() => navigation.navigate('CourseDetail', { courseId: course.id })}
          >
            <Image
              source={{ uri: course.coverImageUrl }}
              style={[styles.courseImage, { backgroundColor: course.coverColor }]}
              resizeMode="cover"
            />
            <View style={styles.courseText}>
              <Text style={styles.courseName}>{course.name}</Text>
              <Text style={styles.courseAddress}>{course.region} {course.district}</Text>
              <View style={styles.tagRow}>
                {courseTags(course).map((tag) => (
                  <View key={tag} style={styles.tag}>
                    <Text style={styles.tagText}>{tag}</Text>
                  </View>
                ))}
              </View>
            </View>
          </TouchableOpacity>
        ))}

        {visibleCourses.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={30} color="#A7ADB4" />
            <Text style={styles.emptyTitle}>검색 결과가 없어요</Text>
            <Text style={styles.emptyText}>코스 이름이나 지역을 다시 입력해보세요</Text>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 54,
  },
  searchBar: {
    height: 61,
    borderRadius: 9,
    backgroundColor: '#F0F1F3',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingHorizontal: 17,
    marginBottom: 31,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    fontWeight: '600',
    color: '#16191D',
    paddingVertical: 0,
  },
  courseList: {
    gap: 35,
  },
  courseImage: {
    width: '100%',
    height: 195,
    borderRadius: 7,
  },
  courseText: {
    paddingTop: 14,
  },
  courseName: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '900',
    letterSpacing: -0.3,
    color: '#090A0B',
  },
  courseAddress: {
    marginTop: 4,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    color: '#B0B5BD',
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 9,
  },
  tag: {
    borderRadius: 4,
    backgroundColor: '#DDF5E8',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '800',
    color: '#4A7E5C',
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 70,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  emptyText: {
    fontSize: 13,
    color: colors.subtext,
  },
});
