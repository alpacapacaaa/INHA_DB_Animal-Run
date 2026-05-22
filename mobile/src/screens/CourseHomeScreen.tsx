import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchCourses } from '../api/courses';
import { USER_LOCATION_KEY } from './MyPageScreen';
import { colors } from '../theme';
import { difficultyLabel, formatDistance } from '../lib/format';
import type { Course } from '../types';
import type { CourseStackScreenProps } from '../navigation/types';

type Props = CourseStackScreenProps<'CourseHome'>;
type SortType = 'likes' | 'distance';

const MAP_SEOUL = { latitude: 37.5665, longitude: 126.9780, latitudeDelta: 0.15, longitudeDelta: 0.15 };

function routeRegionForCard(coords: { latitude: number; longitude: number }[], pad = 0.008) {
  if (!coords?.length) return MAP_SEOUL;
  const lats = coords.map((c) => c.latitude);
  const lngs = coords.map((c) => c.longitude);
  return {
    latitude: (Math.min(...lats) + Math.max(...lats)) / 2,
    longitude: (Math.min(...lngs) + Math.max(...lngs)) / 2,
    latitudeDelta: Math.max(Math.max(...lats) - Math.min(...lats) + pad, pad),
    longitudeDelta: Math.max(Math.max(...lngs) - Math.min(...lngs) + pad, pad),
  };
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistToStart(from: { latitude: number; longitude: number } | null, to: { latitude: number; longitude: number } | undefined): string | null {
  if (!from || !to) return null;
  const d = haversineKm(from.latitude, from.longitude, to.latitude, to.longitude);
  return d < 1 ? `${Math.round(d * 1000)}m` : `${d.toFixed(1)}km`;
}
type RecommendType = 'all' | 'nearby3' | 'nearby5' | 'nearby10' | 'likes500' | 'likes1000' | 'likes2000' | 'easy';
type CreatorType = 'all' | 'official' | 'user';
type FilterSheet = 'area' | 'recommend' | null;

const ALL = '전체';

const RECOMMEND_OPTIONS: { label: string; value: RecommendType; icon: keyof typeof Ionicons.glyphMap }[] = [
  { label: '전체', value: 'all', icon: 'apps-outline' },
  { label: '3km 이내', value: 'nearby3', icon: 'navigate-outline' },
  { label: '5km 이내', value: 'nearby5', icon: 'location-outline' },
  { label: '10km 이내', value: 'nearby10', icon: 'trail-sign-outline' },
  { label: '입문 추천', value: 'easy', icon: 'walk-outline' },
  { label: '좋아요 500+', value: 'likes500', icon: 'heart-outline' },
  { label: '좋아요 1천+', value: 'likes1000', icon: 'heart-outline' },
  { label: '좋아요 2천+', value: 'likes2000', icon: 'flame-outline' },
];

const REGION_OPTIONS = ['전체', '서울', '경기', '인천', '부산', '대구', '광주', '대전', '울산', '세종', '제주'];

const DISTRICTS_BY_REGION: Record<string, string[]> = {
  서울: [
    '강남구',
    '강동구',
    '강북구',
    '강서구',
    '광진구',
    '마포구',
    '서초구',
    '송파구',
    '영등포구',
    '용산구',
    '종로구',
    '중구',
  ],
  경기: ['고양시', '과천시', '성남시', '수원시', '용인시', '하남시'],
  인천: ['계양구', '남동구', '미추홀구', '부평구', '연수구'],
  부산: ['남구', '동래구', '부산진구', '수영구', '해운대구'],
  대구: ['달서구', '동구', '북구', '수성구', '중구'],
  광주: ['광산구', '남구', '동구', '북구', '서구'],
  대전: ['대덕구', '동구', '서구', '유성구', '중구'],
  울산: ['남구', '동구', '북구', '울주군', '중구'],
  세종: ['세종시'],
  제주: ['서귀포시', '제주시'],
};

function uniqueValues(values: string[]) {
  return Array.from(new Set(values));
}

function getCourseMeta(course: Course) {
  return `${course.region} ${course.district} · 내 위치 ${course.nearbyDistanceKm.toFixed(1)}km`;
}

function getRecommendLabel(value: RecommendType) {
  return RECOMMEND_OPTIONS.find((option) => option.value === value)?.label ?? '추천 기준';
}

function getAreaLabel(region: string, district: string) {
  if (region === ALL && district === ALL) return '지역/구';
  if (region !== ALL && district === ALL) return region;
  if (region === ALL) return district;
  return `${region} ${district}`;
}

function getCreatorShortLabel(value: CreatorType) {
  if (value === 'official') return '관리자';
  if (value === 'user') return '유저';
  return '전체';
}

function filterCourses({
  search,
  selectedRegion,
  selectedDistrict,
  creatorType,
  recommendType,
  sortType,
  allCourses,
}: {
  search: string;
  selectedRegion: string;
  selectedDistrict: string;
  creatorType: CreatorType;
  recommendType: RecommendType;
  sortType: SortType;
  allCourses: Course[];
}) {
  const query = search.trim().toLowerCase();
  let courses = allCourses;

  if (query) {
    courses = courses.filter((course) =>
      [
        course.name,
        course.region,
        course.district,
        course.shape,
        difficultyLabel(course.difficulty),
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }

  if (selectedRegion !== ALL) {
    courses = courses.filter((course) => course.region === selectedRegion);
  }

  if (selectedDistrict !== ALL) {
    courses = courses.filter((course) => course.district === selectedDistrict);
  }

  if (creatorType === 'official') {
    courses = courses.filter((course) => course.isOfficial);
  }
  if (creatorType === 'user') {
    courses = courses.filter((course) => !course.isOfficial);
  }

  if (recommendType === 'nearby3') {
    courses = courses.filter((course) => course.nearbyDistanceKm <= 3);
  }
  if (recommendType === 'nearby5') {
    courses = courses.filter((course) => course.nearbyDistanceKm <= 5);
  }
  if (recommendType === 'nearby10') {
    courses = courses.filter((course) => course.nearbyDistanceKm <= 10);
  }
  if (recommendType === 'easy') {
    courses = courses.filter((course) => course.difficulty <= 2);
  }
  if (recommendType === 'likes500') {
    courses = courses.filter((course) => course.likes >= 500);
  }
  if (recommendType === 'likes1000') {
    courses = courses.filter((course) => course.likes >= 1000);
  }
  if (recommendType === 'likes2000') {
    courses = courses.filter((course) => course.likes >= 2000);
  }

  return [...courses].sort((a, b) => (
    sortType === 'likes'
      ? b.likes - a.likes
      : a.nearbyDistanceKm - b.nearbyDistanceKm
  ));
}

export default function CourseHomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedRegion, setSelectedRegion] = useState(ALL);
  const [selectedDistrict, setSelectedDistrict] = useState(ALL);
  const [creatorType, setCreatorType] = useState<CreatorType>('all');
  const [recommendType, setRecommendType] = useState<RecommendType>('all');
  const [sortType, setSortType] = useState<SortType>('likes');
  const [filterSheet, setFilterSheet] = useState<FilterSheet>(null);
  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [searchDraft, setSearchDraft] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [selectedMapCourse, setSelectedMapCourse] = useState<Course | null>(null);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const mapRef = useRef<MapView | null>(null);

  useEffect(() => {
    if (viewMode !== 'map') return;
    void (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      try {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const coord = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        setUserLocation(coord);
        mapRef.current?.animateToRegion({ ...coord, latitudeDelta: 0.12, longitudeDelta: 0.12 }, 800);
      } catch { /* 위치 사용 불가 시 서울 기본값 유지 */ }
    })();
  }, [viewMode]);

  const loadCourses = useCallback(async () => {
    try {
      setLoading(true);
      let locationParams: { latitude?: number; longitude?: number } = {};
      const raw = await AsyncStorage.getItem(USER_LOCATION_KEY).catch(() => null);
      if (raw) {
        try {
          const saved = JSON.parse(raw) as { latitude: number; longitude: number };
          locationParams = { latitude: saved.latitude, longitude: saved.longitude };
        } catch { /* ignore */ }
      }
      const data = await fetchCourses({ size: 100, ...locationParams });
      setCourses(data);
    } catch {
      Alert.alert('오류', '코스 목록을 불러오지 못했어요.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadCourses(); }, [loadCourses]);
  useFocusEffect(useCallback(() => { void loadCourses(); }, [loadCourses]));

  const regionOptions = useMemo(
    () => uniqueValues([...REGION_OPTIONS, ...courses.map((course) => course.region)]),
    [courses],
  );
  const districtOptions = useMemo(() => {
    const baseDistricts = selectedRegion === ALL
      ? uniqueValues(Object.values(DISTRICTS_BY_REGION).flat())
      : DISTRICTS_BY_REGION[selectedRegion] ?? [];
    const scopedCourses = selectedRegion === ALL ? courses : courses.filter((course) => course.region === selectedRegion);

    return [ALL, ...uniqueValues([...baseDistricts, ...scopedCourses.map((course) => course.district)])];
  }, [selectedRegion, courses]);

  const visibleCourses = useMemo(
    () => filterCourses({ search, selectedRegion, selectedDistrict, creatorType, recommendType, sortType, allCourses: courses }),
    [creatorType, recommendType, search, selectedDistrict, selectedRegion, sortType, courses],
  );

  const nearbyCourses = useMemo(
    () => [...courses].sort((a, b) => a.nearbyDistanceKm - b.nearbyDistanceKm),
    [courses],
  );

  const featuredCourse = nearbyCourses[0] ?? courses[0];

  const handleRegionChange = (region: string) => {
    setSelectedRegion(region);
    setSelectedDistrict(ALL);
  };

  const resetCurrentFilter = () => {
    if (filterSheet === 'area') {
      setSelectedRegion(ALL);
      setSelectedDistrict(ALL);
    }
    if (filterSheet === 'recommend') setRecommendType('all');
  };

  const handleReport = (course: Course) => {
    Alert.alert('코스 신고', `"${course.name}" 코스를 신고할까요?`, [
      { text: '취소', style: 'cancel' },
      { text: '신고', style: 'destructive' },
    ]);
  };

  const goToCourse = (course: Course) => {
    navigation.navigate('CourseDetail', { courseId: course.id, course });
  };

  const handleNavigate = async (course: Course) => {
    const dest = course.routeCoordinates[0];
    if (!dest) return;
    const kakaoUrl = `kakaomap://route?ep=${dest.latitude},${dest.longitude}&by=FOOT`;
    const canKakao = await Linking.canOpenURL(kakaoUrl).catch(() => false);
    if (canKakao) {
      await Linking.openURL(kakaoUrl);
    } else {
      await Linking.openURL(`maps://maps.apple.com/?daddr=${dest.latitude},${dest.longitude}&dirflg=w`);
    }
  };

  const openSearch = () => {
    setSearchDraft(search);
    setSearchModalVisible(true);
  };

  const applySearch = () => {
    setSearch(searchDraft.trim());
    setSearchModalVisible(false);
  };

  const selectSearchResult = (course: Course) => {
    setSearch(course.name);
    setSearchModalVisible(false);
    goToCourse(course);
  };

  const toggleCreatorType = () => {
    setCreatorType((current) => {
      if (current === 'all') return 'official';
      if (current === 'official') return 'user';
      return 'all';
    });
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
      {viewMode === 'map' ? (
        <View style={{ flex: 1 }}>
          <MapView
            ref={mapRef}
            style={StyleSheet.absoluteFillObject}
            initialRegion={MAP_SEOUL}
            showsUserLocation
            showsMyLocationButton={false}
          >
            {visibleCourses.map((course) =>
              course.routeCoordinates.length > 0 ? (
                <Marker
                  key={course.id}
                  coordinate={course.routeCoordinates[0]}
                  onPress={() => setSelectedMapCourse(course)}
                >
                  <CourseMapMarker
                    name={course.name}
                    selected={selectedMapCourse?.id === course.id}
                    isOfficial={course.isOfficial}
                  />
                </Marker>
              ) : null,
            )}
            {selectedMapCourse && selectedMapCourse.routeCoordinates.length > 1 && (
              <Polyline
                coordinates={selectedMapCourse.routeCoordinates}
                strokeColor={selectedMapCourse.isOfficial ? '#007AFF' : colors.accent}
                strokeWidth={4}
                lineCap="round"
                lineJoin="round"
              />
            )}
          </MapView>

          <View style={[styles.mapTopBar, { top: insets.top + 12 }]}>
            <TouchableOpacity
              style={styles.mapTopBtn}
              onPress={() => { setViewMode('list'); setSelectedMapCourse(null); }}
            >
              <Ionicons name="list-outline" size={20} color={colors.text} />
            </TouchableOpacity>
            <View style={styles.mapTopTitle}>
              <Text style={styles.mapTopTitleText} numberOfLines={1}>
                코스 지도 · {visibleCourses.length}개
              </Text>
            </View>
            <TouchableOpacity style={styles.mapTopBtn} onPress={openSearch}>
              <Ionicons name="search-outline" size={20} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.mapTopBtn}
              onPress={() => {
                if (userLocation) {
                  mapRef.current?.animateToRegion({ ...userLocation, latitudeDelta: 0.05, longitudeDelta: 0.05 }, 600);
                }
              }}
            >
              <Ionicons name="locate" size={20} color={userLocation ? colors.accent : colors.subtext} />
            </TouchableOpacity>
          </View>

          {selectedMapCourse && (
            <View style={[styles.mapCourseCard, { paddingBottom: insets.bottom + 16 }]}>
              <View style={styles.mapCourseCardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.mapCourseName} numberOfLines={1}>{selectedMapCourse.name}</Text>
                  <Text style={styles.mapCourseMeta}>{getCourseMeta(selectedMapCourse)}</Text>
                </View>
                <TouchableOpacity style={styles.mapCourseClose} onPress={() => setSelectedMapCourse(null)}>
                  <Ionicons name="close" size={20} color={colors.text} />
                </TouchableOpacity>
              </View>
              <View style={styles.mapCourseStats}>
                <InfoPill icon="walk-outline" text={`${formatDistance(selectedMapCourse.distance)}km`} />
                <InfoPill icon="heart-outline" text={selectedMapCourse.likes.toLocaleString()} />
                {formatDistToStart(userLocation, selectedMapCourse.routeCoordinates[0]) ? (
                  <InfoPill
                    icon="navigate-outline"
                    text={`출발지 ${formatDistToStart(userLocation, selectedMapCourse.routeCoordinates[0])!}`}
                  />
                ) : null}
              </View>
              <View style={styles.mapCourseBtnRow}>
                <TouchableOpacity
                  style={styles.mapNavBtn}
                  activeOpacity={0.85}
                  onPress={() => { void handleNavigate(selectedMapCourse); }}
                >
                  <Ionicons name="navigate" size={16} color={colors.accentDeep} />
                  <Text style={styles.mapNavBtnText}>길안내</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.mapCourseBtn}
                  activeOpacity={0.85}
                  onPress={() => goToCourse(selectedMapCourse)}
                >
                  <Text style={styles.mapCourseBtnText}>코스 상세보기</Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.card} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      ) : (
        <ScrollView
          style={styles.container}
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 20 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
      <View style={styles.header}>
        <Text style={styles.pageTitle}>코스</Text>
        <TouchableOpacity style={styles.viewToggleBtn} activeOpacity={0.78} onPress={() => setViewMode('map')}>
          <Ionicons name="map-outline" size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      {featuredCourse && <TouchableOpacity activeOpacity={0.9} onPress={() => goToCourse(featuredCourse)}>
        <View style={styles.featured}>
          {featuredCourse.routeCoordinates.length > 1 ? (
            <MapView
              style={StyleSheet.absoluteFill}
              region={routeRegionForCard(featuredCourse.routeCoordinates)}
              scrollEnabled={false}
              zoomEnabled={false}
              pitchEnabled={false}
              rotateEnabled={false}
              pointerEvents="none"
              mapType="mutedStandard"
            >
              <Polyline
                coordinates={featuredCourse.routeCoordinates}
                strokeColor={featuredCourse.isOfficial ? '#007AFF' : colors.accent}
                strokeWidth={5}
                lineCap="round"
                lineJoin="round"
              />
            </MapView>
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: featuredCourse.coverColor }]} />
          )}
          <View style={styles.featuredOverlay} />
          <View style={styles.featuredTop}>
            <View style={styles.featuredBadge}>
              <Ionicons name="location-outline" size={13} color="#FFFFFF" />
              <Text style={styles.featuredBadgeText}>내 주변 추천</Text>
            </View>
          </View>
          <View style={styles.featuredBottom}>
            <Text style={styles.featuredName}>{featuredCourse.name}</Text>
            <Text style={styles.featuredMeta}>{getCourseMeta(featuredCourse)}</Text>
            <View style={styles.featuredStats}>
              <Metric icon="walk-outline" value={`${formatDistance(featuredCourse.distance)}km`} />
              <Metric icon="heart-outline" value={featuredCourse.likes.toLocaleString()} />
            </View>
          </View>
        </View>
      </TouchableOpacity>}

      <View style={styles.finderPanel}>
        <TouchableOpacity style={styles.searchBar} activeOpacity={0.78} onPress={openSearch}>
          <Ionicons name="search-outline" size={22} color="#A7ADB4" />
          <Text style={[styles.searchPreviewText, !search && styles.searchPlaceholder]} numberOfLines={1}>
            {search || '코스 이름, 지역 검색'}
          </Text>
          {search ? (
            <TouchableOpacity
              onPress={(event) => {
                event.stopPropagation();
                setSearch('');
              }}
              activeOpacity={0.7}
            >
              <Ionicons name="close-circle" size={20} color="#A7ADB4" />
            </TouchableOpacity>
          ) : null}
        </TouchableOpacity>

        <View style={styles.filterBar}>
          <FilterButton
            icon="location-outline"
            label={getAreaLabel(selectedRegion, selectedDistrict)}
            active={selectedRegion !== ALL || selectedDistrict !== ALL}
            onPress={() => setFilterSheet('area')}
          />
          <FilterButton
            icon="options-outline"
            label={recommendType === 'all' ? '추천 기준' : getRecommendLabel(recommendType)}
            active={recommendType !== 'all'}
            onPress={() => setFilterSheet('recommend')}
          />
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>탐색 결과</Text>
        <View style={styles.resultActions}>
          <TouchableOpacity style={styles.inlineAction} activeOpacity={0.75} onPress={toggleCreatorType}>
            <Ionicons name="layers-outline" size={15} color={colors.text} />
            <Text style={styles.inlineActionText}>{getCreatorShortLabel(creatorType)}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.inlineAction}
            activeOpacity={0.75}
            onPress={() => setSortType(sortType === 'likes' ? 'distance' : 'likes')}
          >
            <Ionicons name="swap-vertical" size={16} color={colors.text} />
            <Text style={styles.inlineActionText}>{sortType === 'likes' ? '좋아요순' : '거리순'}</Text>
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.resultCount}>{visibleCourses.length}개 코스</Text>

      {visibleCourses.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="search-outline" size={30} color="#A7ADB4" />
          <Text style={styles.emptyTitle}>조건에 맞는 코스가 없어요</Text>
          <Text style={styles.emptyText}>지역이나 추천 기준을 조금 넓혀보세요</Text>
        </View>
      ) : (
        <View style={styles.courseList}>
          {visibleCourses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              onPress={() => goToCourse(course)}
              onReport={() => handleReport(course)}
              userLocation={userLocation}
            />
          ))}
        </View>
      )}
      </ScrollView>
      )}

      <FilterSheetModal
        visible={filterSheet !== null}
        sheet={filterSheet}
        regionOptions={regionOptions}
        districtOptions={districtOptions}
        selectedRegion={selectedRegion}
        selectedDistrict={selectedDistrict}
        recommendType={recommendType}
        onClose={() => setFilterSheet(null)}
        onReset={resetCurrentFilter}
        onRegionChange={handleRegionChange}
        onDistrictChange={setSelectedDistrict}
        onRecommendChange={setRecommendType}
      />

      <CourseSearchModal
        visible={searchModalVisible}
        query={searchDraft}
        onQueryChange={setSearchDraft}
        onClose={() => setSearchModalVisible(false)}
        onSubmit={applySearch}
        onSelectCourse={selectSearchResult}
        allCourses={courses}
      />
    </>
  );
}

function Metric({
  icon,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
}) {
  return (
    <View style={styles.metric}>
      <Ionicons name={icon} size={14} color="#FFFFFF" />
      <Text style={styles.metricText}>{value}</Text>
    </View>
  );
}

function FilterButton({
  icon,
  label,
  active,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={[styles.filterButton, active && styles.filterButtonActive]} activeOpacity={0.78} onPress={onPress}>
      <Ionicons name={icon} size={14} color={active ? colors.accentDeep : colors.subtext} />
      <Text style={[styles.filterButtonText, active && styles.filterButtonTextActive]}>{label}</Text>
      <Ionicons name="chevron-down" size={13} color={active ? colors.accentDeep : colors.subtext} />
    </TouchableOpacity>
  );
}

function CourseCard({
  course,
  onPress,
  onReport,
  userLocation,
}: {
  course: Course;
  onPress: () => void;
  onReport: () => void;
  userLocation?: { latitude: number; longitude: number } | null;
}) {
  const distLabel = userLocation && course.routeCoordinates[0]
    ? haversineKm(userLocation.latitude, userLocation.longitude, course.routeCoordinates[0].latitude, course.routeCoordinates[0].longitude).toFixed(1)
    : course.nearbyDistanceKm.toFixed(1);

  return (
    <TouchableOpacity style={styles.courseCard} activeOpacity={0.86} onPress={onPress}>
      <View style={styles.courseImage}>
        {course.routeCoordinates.length > 1 ? (
          <MapView
            style={StyleSheet.absoluteFill}
            region={routeRegionForCard(course.routeCoordinates)}
            scrollEnabled={false}
            zoomEnabled={false}
            pitchEnabled={false}
            rotateEnabled={false}
            pointerEvents="none"
            mapType="mutedStandard"
          >
            <Polyline
              coordinates={course.routeCoordinates}
              strokeColor={course.isOfficial ? '#007AFF' : colors.accent}
              strokeWidth={4}
              lineCap="round"
              lineJoin="round"
            />
          </MapView>
        ) : (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: course.coverColor }]} />
        )}
      </View>
      <View style={styles.courseBody}>
        <View style={styles.courseTop}>
          <View style={{ flex: 1 }}>
            <View style={styles.courseTitleRow}>
              <Text numberOfLines={1} style={styles.courseName}>{course.name}</Text>
            </View>
            <Text style={styles.courseMeta} numberOfLines={1}>
              {course.region} {course.district} · 내 위치 {distLabel}km
            </Text>
          </View>
        </View>

        <View style={styles.courseInfoRow}>
          <View style={styles.infoPillGroup}>
            <InfoPill icon="walk-outline" text={`${formatDistance(course.distance)}km`} />
            <InfoPill icon="heart-outline" text={course.likes.toLocaleString()} />
          </View>
          <TouchableOpacity
            style={styles.reportButton}
            activeOpacity={0.72}
            onPress={(event) => {
              event.stopPropagation();
              onReport();
            }}
          >
            <Ionicons name="flag-outline" size={13} color={colors.danger} />
            <Text style={styles.reportText}>신고</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function InfoPill({
  icon,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
}) {
  return (
    <View style={styles.infoPill}>
      <Ionicons name={icon} size={13} color={colors.subtext} />
      <Text style={styles.infoPillText}>{text}</Text>
    </View>
  );
}

function CourseMapMarker({ name, selected, isOfficial }: { name: string; selected: boolean; isOfficial: boolean }) {
  return (
    <View style={[styles.mapMarker, selected && styles.mapMarkerSelected, isOfficial && styles.mapMarkerOfficial]}>
      <Text style={[styles.mapMarkerText, selected && styles.mapMarkerTextSelected]} numberOfLines={1}>
        {name}
      </Text>
    </View>
  );
}

function CourseSearchModal({
  visible,
  query,
  onQueryChange,
  onClose,
  onSubmit,
  onSelectCourse,
  allCourses,
}: {
  visible: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
  onSelectCourse: (course: Course) => void;
  allCourses: Course[];
}) {
  const insets = useSafeAreaInsets();
  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const filtered = trimmed
      ? allCourses.filter((course) =>
        [
          course.name,
          course.region,
          course.district,
          course.shape,
          difficultyLabel(course.difficulty),
        ].some((value) => value.toLowerCase().includes(trimmed)),
      )
      : [...allCourses].sort((a, b) => a.nearbyDistanceKm - b.nearbyDistanceKm);

    return filtered.slice(0, 8);
  }, [query, allCourses]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.searchModal, { paddingTop: insets.top + 14 }]}>
        <View style={styles.searchModalTop}>
          <TouchableOpacity style={styles.searchBackButton} activeOpacity={0.72} onPress={onClose}>
            <Ionicons name="chevron-back" size={25} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.searchModalInputWrap}>
            <Ionicons name="search-outline" size={20} color="#A7ADB4" />
            <TextInput
              value={query}
              onChangeText={onQueryChange}
              style={styles.searchModalInput}
              placeholder="코스 이름, 지역 검색"
              placeholderTextColor="#A7ADB4"
              returnKeyType="search"
              autoFocus
              onSubmitEditing={onSubmit}
            />
            {query ? (
              <TouchableOpacity activeOpacity={0.72} onPress={() => onQueryChange('')}>
                <Ionicons name="close-circle" size={20} color="#C7CCD1" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <View style={styles.searchModalHeader}>
          <Text style={styles.searchModalTitle}>{query.trim() ? '검색 결과' : '가까운 추천 코스'}</Text>
          <TouchableOpacity style={styles.searchApplyButton} activeOpacity={0.78} onPress={onSubmit}>
            <Text style={styles.searchApplyText}>적용</Text>
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.searchResults}>
          {results.map((course) => (
            <TouchableOpacity
              key={course.id}
              style={styles.searchResultRow}
              activeOpacity={0.82}
              onPress={() => onSelectCourse(course)}
            >
              {course.coverImageUrl ? (
                <Image source={{ uri: course.coverImageUrl }} resizeMode="cover" style={styles.searchResultImage} />
              ) : (
                <View style={[styles.searchResultImage, { backgroundColor: course.coverColor }]} />
              )}
              <View style={styles.searchResultText}>
                <Text style={styles.searchResultName} numberOfLines={1}>{course.name}</Text>
                <Text style={styles.searchResultMeta} numberOfLines={1}>{getCourseMeta(course)}</Text>
                <Text style={styles.searchResultSub}>
                  {formatDistance(course.distance)}km · 좋아요 {course.likes.toLocaleString()}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#C7CCD1" />
            </TouchableOpacity>
          ))}

          {results.length === 0 ? (
            <View style={styles.searchEmpty}>
              <Ionicons name="search-outline" size={30} color="#C7CCD1" />
              <Text style={styles.searchEmptyTitle}>검색 결과가 없어요</Text>
              <Text style={styles.searchEmptyText}>코스 이름이나 지역을 다시 입력해보세요</Text>
            </View>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

function FilterSheetModal({
  visible,
  sheet,
  regionOptions,
  districtOptions,
  selectedRegion,
  selectedDistrict,
  recommendType,
  onClose,
  onReset,
  onRegionChange,
  onDistrictChange,
  onRecommendChange,
}: {
  visible: boolean;
  sheet: FilterSheet;
  regionOptions: string[];
  districtOptions: string[];
  selectedRegion: string;
  selectedDistrict: string;
  recommendType: RecommendType;
  onClose: () => void;
  onReset: () => void;
  onRegionChange: (value: string) => void;
  onDistrictChange: (value: string) => void;
  onRecommendChange: (value: RecommendType) => void;
}) {
  const insets = useSafeAreaInsets();
  const title = sheet === 'area' ? '지역/구 선택' : '추천 기준';
  const districtList = selectedRegion === ALL ? [ALL] : districtOptions;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]}>
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <TouchableOpacity style={styles.sheetClose} activeOpacity={0.72} onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        {sheet === 'area' ? (
          <View style={styles.areaPicker}>
            <View>
              <Text style={styles.sheetSectionLabel}>지역</Text>
              <View style={styles.sheetOptionsCompact}>
                {regionOptions.map((value) => {
                  const active = value === selectedRegion;
                  return (
                    <TouchableOpacity
                      key={value}
                      style={[styles.sheetOption, active && styles.sheetOptionActive]}
                      activeOpacity={0.78}
                      onPress={() => onRegionChange(value)}
                    >
                      <Text style={[styles.sheetOptionText, active && styles.sheetOptionTextActive]}>
                        {value === ALL ? '전체 지역' : value}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View>
              <Text style={styles.sheetSectionLabel}>구</Text>
              {selectedRegion === ALL ? (
                <Text style={styles.sheetHelperText}>지역을 먼저 선택하면 해당 구만 볼 수 있어요.</Text>
              ) : null}
              <View style={styles.sheetOptionsCompact}>
                {districtList.map((value) => {
                  const active = value === selectedDistrict;
                  return (
                    <TouchableOpacity
                      key={value}
                      style={[styles.sheetOption, active && styles.sheetOptionActive]}
                      activeOpacity={0.78}
                      onPress={() => onDistrictChange(value)}
                    >
                      <Text style={[styles.sheetOptionText, active && styles.sheetOptionTextActive]}>
                        {value === ALL ? '전체 구' : value}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.sheetOptions}>
            {RECOMMEND_OPTIONS.map((option) => {
              const active = option.value === recommendType;
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.sheetOption, active && styles.sheetOptionActive]}
                  activeOpacity={0.78}
                  onPress={() => onRecommendChange(option.value)}
                >
                  <Text style={[styles.sheetOptionText, active && styles.sheetOptionTextActive]}>
                    {option.label}
                  </Text>
                  {active ? <Ionicons name="checkmark" size={18} color={colors.accent} /> : null}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={styles.sheetActions}>
          <TouchableOpacity style={styles.sheetReset} activeOpacity={0.75} onPress={onReset}>
            <Text style={styles.sheetResetText}>초기화</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.sheetSubmit} activeOpacity={0.82} onPress={onClose}>
            <Text style={styles.sheetSubmitText}>결과보기</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.card,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 54,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  viewToggleBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.mutedCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 지도 모드
  mapTopBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mapTopBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapTopTitle: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.94)',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  mapTopTitleText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
  },
  mapMarker: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderWidth: 1.5,
    borderColor: colors.line,
    maxWidth: 130,
  },
  mapMarkerSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accentDeep,
  },
  mapMarkerOfficial: {
    borderColor: '#007AFF',
  },
  mapMarkerText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.text,
  },
  mapMarkerTextSelected: {
    color: '#fff',
  },
  mapCourseCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 12,
  },
  mapCourseCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  mapCourseName: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.text,
    marginBottom: 2,
  },
  mapCourseMeta: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.subtext,
  },
  mapCourseClose: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.mutedCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapCourseStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  mapCourseBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  mapNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 16,
    backgroundColor: '#E8F7ED',
    borderWidth: 1.5,
    borderColor: colors.accent,
    paddingVertical: 15,
    paddingHorizontal: 18,
  },
  mapNavBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: colors.accentDeep,
  },
  mapCourseBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 16,
    backgroundColor: colors.primary,
    paddingVertical: 15,
  },
  mapCourseBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: colors.card,
  },
  pageTitle: {
    fontSize: 36,
    lineHeight: 44,
    fontFamily: 'Pretendard-Bold',
    letterSpacing: -0.8,
    color: colors.text,
  },
  featured: {
    height: 248,
    borderRadius: 22,
    overflow: 'hidden',
    justifyContent: 'space-between',
    marginBottom: 14,
    backgroundColor: '#EDEFF2',
  },
  featuredOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.32)',
  },
  featuredTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  featuredBadgeText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  featuredBottom: {
    padding: 18,
    gap: 7,
  },
  featuredName: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  featuredMeta: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.78)',
  },
  featuredStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 6,
  },
  metric: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  metricText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  finderPanel: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 20,
    padding: 14,
    gap: 13,
    marginBottom: 25,
  },
  searchBar: {
    height: 50,
    borderRadius: 13,
    backgroundColor: colors.mutedCard,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
  },
  searchPreviewText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: colors.text,
  },
  searchPlaceholder: {
    color: '#A7ADB4',
  },
  filterBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterButton: {
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
  },
  filterButtonActive: {
    borderColor: colors.accent,
    backgroundColor: '#F1FCF5',
  },
  filterButtonText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    color: colors.subtext,
  },
  filterButtonTextActive: {
    color: colors.accentDeep,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '900',
    color: colors.text,
  },
  resultActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inlineAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  inlineActionText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '900',
    color: colors.text,
  },
  resultCount: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: colors.subtext,
    marginBottom: 13,
  },
  courseList: {
    gap: 12,
    marginBottom: 28,
  },
  courseCard: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 18,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  courseImage: {
    width: '100%',
    height: 136,
    backgroundColor: colors.mutedCard,
    overflow: 'hidden',
  },
  courseBody: {
    padding: 14,
    gap: 13,
  },
  courseTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  courseTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  courseName: {
    flex: 1,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '900',
    color: colors.text,
  },
  courseMeta: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.subtext,
  },
  reportButton: {
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#FFD0D0',
    backgroundColor: '#FFF5F5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 7,
  },
  reportText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '900',
    color: colors.danger,
  },
  courseInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  infoPillGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    flex: 1,
  },
  infoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    backgroundColor: colors.mutedCard,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  infoPillText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: colors.subtext,
  },
  searchModal: {
    flex: 1,
    backgroundColor: colors.card,
    paddingHorizontal: 20,
  },
  searchModalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 18,
  },
  searchBackButton: {
    width: 34,
    height: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  searchModalInputWrap: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.mutedCard,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 15,
  },
  searchModalInput: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    paddingVertical: 0,
  },
  searchModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  searchModalTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '900',
    color: colors.text,
  },
  searchApplyButton: {
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 13,
  },
  searchApplyText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '900',
    color: colors.card,
  },
  searchResults: {
    paddingBottom: 36,
    gap: 12,
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    padding: 10,
    backgroundColor: colors.card,
  },
  searchResultImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: colors.mutedCard,
  },
  searchResultText: {
    flex: 1,
    gap: 2,
  },
  searchResultName: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
    color: colors.text,
  },
  searchResultMeta: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
    color: colors.subtext,
  },
  searchResultSub: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
    color: '#A7ADB4',
  },
  searchEmpty: {
    alignItems: 'center',
    paddingTop: 96,
    gap: 8,
  },
  searchEmptyTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    color: colors.text,
  },
  searchEmptyText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.subtext,
  },
  empty: {
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 18,
    paddingVertical: 42,
    gap: 8,
    marginBottom: 28,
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
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 22,
    gap: 22,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '900',
    color: colors.text,
  },
  sheetClose: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    minHeight: 126,
  },
  areaPicker: {
    gap: 20,
    minHeight: 220,
  },
  sheetSectionLabel: {
    marginBottom: 10,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '900',
    color: colors.text,
  },
  sheetOptionsCompact: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  sheetHelperText: {
    marginTop: -4,
    marginBottom: 10,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    color: colors.subtext,
  },
  sheetOption: {
    minWidth: 78,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: colors.card,
  },
  sheetOptionActive: {
    borderColor: colors.accent,
    backgroundColor: '#E8F7ED',
  },
  sheetOptionText: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '800',
    color: colors.subtext,
  },
  sheetOptionTextActive: {
    color: colors.accentDeep,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 12,
  },
  sheetReset: {
    width: 112,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.mutedCard,
  },
  sheetResetText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    color: colors.subtext,
  },
  sheetSubmit: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  sheetSubmitText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    color: colors.card,
  },
});
