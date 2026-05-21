-- ============================================================
-- Shape Run 테스트 데이터 삽입 스크립트
-- 실행: psql -h <HOST> -U <USER> -d <DB_NAME> -f seed.sql
-- ============================================================

-- ※ 비밀번호 해시 생성 방법 (실행 전 교체 필요)
--   Spring Boot 테스트 코드:
--     System.out.println(new BCryptPasswordEncoder().encode("Test1234!"));
--   또는 앱에서 회원가입 후 users 테이블에서 hash 값 복사

-- ============================================================
-- 1. 유저
-- ============================================================
INSERT INTO users (user_name, email, password, level, level_tested, created_at)
VALUES
  ('김도현', 'dohyun@shaperun.com',
   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', -- 비밀번호: password (교체 권장)
   'INTERMEDIATE', true, NOW()),

  ('이지수', 'jisoo@shaperun.com',
   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.',
   'BEGINNER', true, NOW()),

  ('박민준', 'minjun@shaperun.com',
   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.',
   'ADVANCED', true, NOW());

-- ============================================================
-- 2. 러닝 기록 (user_id 1번 기준 — 위 INSERT 후 실제 ID로 변경)
--    gps_data: WKT LINESTRING(경도 위도, ...) 형식
--    start_point: ST_SetSRID(ST_MakePoint(경도, 위도), 4326)
-- ============================================================

-- 기록 1: 잠실 한강공원 5km (user 1)
INSERT INTO records (
  user_id, course_id, crew_id, name,
  start_time, average_pace, average_heart_rate,
  distance, elapsed_time, running_shoes, calories,
  start_point, gps_data, region, segment_paces
) VALUES (
  1, NULL, NULL, '잠실 한강공원 러닝',
  '2026-05-18 07:10:00', 330, 158,
  5.2, 1716, NULL, 348,
  ST_SetSRID(ST_MakePoint(127.0713, 37.5153), 4326),
  'LINESTRING (127.0713 37.5153, 127.0750 37.5167, 127.0790 37.5179, 127.0830 37.5188, 127.0870 37.5183, 127.0910 37.5172, 127.0950 37.5162, 127.0985 37.5155, 127.0950 37.5143, 127.0910 37.5136, 127.0870 37.5130, 127.0830 37.5138, 127.0790 37.5146, 127.0750 37.5143, 127.0713 37.5153)',
  '서울특별시 송파구',
  '[328, 335, 320, 338]'
);

-- 기록 2: 서울숲 3km (user 1)
INSERT INTO records (
  user_id, course_id, crew_id, name,
  start_time, average_pace, average_heart_rate,
  distance, elapsed_time, running_shoes, calories,
  start_point, gps_data, region, segment_paces
) VALUES (
  1, NULL, NULL, '서울숲 가볍게',
  '2026-05-20 06:45:00', 315, 152,
  3.1, 977, NULL, 207,
  ST_SetSRID(ST_MakePoint(127.0374, 37.5444), 4326),
  'LINESTRING (127.0374 37.5444, 127.0400 37.5452, 127.0435 37.5458, 127.0462 37.5448, 127.0455 37.5422, 127.0423 37.5412, 127.0393 37.5418, 127.0374 37.5432, 127.0374 37.5444)',
  '서울특별시 성동구',
  '[310, 318, 315, 316]'
);

-- 기록 3: 반포 한강공원 4.5km (user 2)
INSERT INTO records (
  user_id, course_id, crew_id, name,
  start_time, average_pace, average_heart_rate,
  distance, elapsed_time, running_shoes, calories,
  start_point, gps_data, region, segment_paces
) VALUES (
  2, NULL, NULL, '반포 한강 석양 러닝',
  '2026-05-19 19:20:00', 345, 162,
  4.5, 1553, NULL, 302,
  ST_SetSRID(ST_MakePoint(126.9972, 37.5094), 4326),
  'LINESTRING (126.9972 37.5094, 127.0015 37.5088, 127.0055 37.5082, 127.0095 37.5077, 127.0135 37.5074, 127.0175 37.5072, 127.0135 37.5065, 127.0095 37.5068, 127.0055 37.5072, 127.0015 37.5078, 126.9972 37.5085, 126.9972 37.5094)',
  '서울특별시 서초구',
  '[340, 348, 342, 350]'
);

-- 기록 4: 남산 순환 4km (user 3)
INSERT INTO records (
  user_id, course_id, crew_id, name,
  start_time, average_pace, average_heart_rate,
  distance, elapsed_time, running_shoes, calories,
  start_point, gps_data, region, segment_paces
) VALUES (
  3, NULL, NULL, '남산 야경 러닝',
  '2026-05-17 20:00:00', 360, 168,
  4.0, 1440, NULL, 268,
  ST_SetSRID(ST_MakePoint(126.9882, 37.5512), 4326),
  'LINESTRING (126.9882 37.5512, 126.9905 37.5532, 126.9935 37.5548, 126.9960 37.5540, 126.9970 37.5520, 126.9958 37.5498, 126.9930 37.5488, 126.9905 37.5495, 126.9882 37.5510, 126.9882 37.5512)',
  '서울특별시 용산구',
  '[355, 362, 358, 366]'
);

-- 기록 5: 북한산 입구 3.5km (user 2)
INSERT INTO records (
  user_id, course_id, crew_id, name,
  start_time, average_pace, average_heart_rate,
  distance, elapsed_time, running_shoes, calories,
  start_point, gps_data, region, segment_paces
) VALUES (
  2, NULL, NULL, '북한산 둘레길',
  '2026-05-16 07:30:00', 380, 172,
  3.5, 1330, NULL, 235,
  ST_SetSRID(ST_MakePoint(126.9603, 37.6488), 4326),
  'LINESTRING (126.9603 37.6488, 126.9625 37.6508, 126.9648 37.6525, 126.9665 37.6510, 126.9650 37.6490, 126.9630 37.6475, 126.9610 37.6470, 126.9603 37.6480, 126.9603 37.6488)',
  '서울특별시 강북구',
  '[375, 383, 378, 384]'
);

-- ============================================================
-- 3. 코스 (기록에서 수동 등록)
--    record_id는 위에서 삽입된 기록의 실제 ID로 확인 후 설정
--    SELECT record_id FROM records ORDER BY record_id;
-- ============================================================

-- 코스 1: 잠실 한강공원 루프 (record 1번에서)
INSERT INTO courses (
  user_id, record_id, name, shape, description,
  grade_by_official, grade_by_user, likes, run_count,
  gps_data, start_point, distance, region
) VALUES (
  1,
  (SELECT record_id FROM records WHERE name = '잠실 한강공원 러닝' AND user_id = 1 LIMIT 1),
  '잠실 한강공원 루프',
  '루프',
  '잠실 한강공원을 따라 이어지는 5km 루프 코스. 평탄한 길로 초보자도 부담 없이 완주할 수 있어요. 일출 시간대 추천.',
  4.2, 0.0, 128, 34,
  (SELECT gps_data FROM records WHERE name = '잠실 한강공원 러닝' AND user_id = 1 LIMIT 1),
  ST_SetSRID(ST_MakePoint(127.0713, 37.5153), 4326),
  5.2,
  '서울특별시 송파구'
);

-- 코스 2: 서울숲 힐링 코스 (record 2번에서)
INSERT INTO courses (
  user_id, record_id, name, shape, description,
  grade_by_official, grade_by_user, likes, run_count,
  gps_data, start_point, distance, region
) VALUES (
  1,
  (SELECT record_id FROM records WHERE name = '서울숲 가볍게' AND user_id = 1 LIMIT 1),
  '서울숲 힐링 코스',
  '루프',
  '서울숲 공원을 한 바퀴 도는 3km 코스. 나무 사이 산책로가 아름답고, 아이들과 함께하기에도 좋아요.',
  4.5, 0.0, 256, 87,
  (SELECT gps_data FROM records WHERE name = '서울숲 가볍게' AND user_id = 1 LIMIT 1),
  ST_SetSRID(ST_MakePoint(127.0374, 37.5444), 4326),
  3.1,
  '서울특별시 성동구'
);

-- 코스 3: 반포 한강 석양 코스 (record 3번에서)
INSERT INTO courses (
  user_id, record_id, name, shape, description,
  grade_by_official, grade_by_user, likes, run_count,
  gps_data, start_point, distance, region
) VALUES (
  2,
  (SELECT record_id FROM records WHERE name = '반포 한강 석양 러닝' AND user_id = 2 LIMIT 1),
  '반포 한강 석양 코스',
  '왕복',
  '반포 한강공원에서 출발해 강을 따라 달리는 4.5km 왕복 코스. 저녁 석양이 아름다운 명소로 러너들에게 사랑받는 코스.',
  4.0, 0.0, 89, 22,
  (SELECT gps_data FROM records WHERE name = '반포 한강 석양 러닝' AND user_id = 2 LIMIT 1),
  ST_SetSRID(ST_MakePoint(126.9972, 37.5094), 4326),
  4.5,
  '서울특별시 서초구'
);

-- 코스 4: 남산 야경 코스 (record 4번에서)
INSERT INTO courses (
  user_id, record_id, name, shape, description,
  grade_by_official, grade_by_user, likes, run_count,
  gps_data, start_point, distance, region
) VALUES (
  3,
  (SELECT record_id FROM records WHERE name = '남산 야경 러닝' AND user_id = 3 LIMIT 1),
  '남산 야경 코스',
  '루프',
  '남산 순환도로를 따라 달리는 4km 코스. 야경이 아름다워 저녁 러닝으로 인기. 오르막 구간이 있어 중급자 이상 추천.',
  4.8, 0.0, 412, 156,
  (SELECT gps_data FROM records WHERE name = '남산 야경 러닝' AND user_id = 3 LIMIT 1),
  ST_SetSRID(ST_MakePoint(126.9882, 37.5512), 4326),
  4.0,
  '서울특별시 용산구'
);

-- ============================================================
-- 4. 러닝화
-- ============================================================
INSERT INTO running_shoe (user_id, shoe_name, brand, total_distance, goal_distance, created_at)
VALUES
  (1, 'Pegasus 40',  'Nike',   247.3, 500.0, NOW()),
  (1, 'GT-2000 12',  'ASICS',   82.5, 400.0, NOW()),
  (2, 'Gel-Nimbus 25','ASICS',  155.0, 600.0, NOW()),
  (3, 'Wave Rider 27','Mizuno',  310.8, 500.0, NOW());

-- ============================================================
-- 5. 방 (모집)
-- ============================================================
INSERT INTO room (invite_code, title, course_id, pace, schedule_days, max_participants, join_type, password, created_at)
VALUES
  ('ABC1',
   '한강 새벽 러닝 모집 (5분대)',
   (SELECT course_id FROM courses WHERE name = '잠실 한강공원 루프' LIMIT 1),
   300, '월,수,금', 8, 'APPROVAL', NULL, CURRENT_DATE),

  ('XY42',
   '서울숲 주말 러닝 🌿',
   (SELECT course_id FROM courses WHERE name = '서울숲 힐링 코스' LIMIT 1),
   330, '토,일', 6, 'PASSWORD', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', CURRENT_DATE),

  ('RUN7',
   '남산 야경 러닝 (비기너 환영)',
   (SELECT course_id FROM courses WHERE name = '남산 야경 코스' LIMIT 1),
   360, '화,목', 10, 'APPROVAL', NULL, CURRENT_DATE);

-- ============================================================
-- 6. 방 멤버 (호스트 등록)
-- ============================================================
INSERT INTO room_member (user_id, room_id, role, joined_date)
VALUES
  (1, (SELECT room_id FROM room WHERE invite_code = 'ABC1'), 'HOST', CURRENT_DATE),
  (2, (SELECT room_id FROM room WHERE invite_code = 'XY42'), 'HOST', CURRENT_DATE),
  (3, (SELECT room_id FROM room WHERE invite_code = 'RUN7'), 'HOST', CURRENT_DATE),
  -- 추가 멤버
  (2, (SELECT room_id FROM room WHERE invite_code = 'ABC1'), 'MEMBER', CURRENT_DATE),
  (3, (SELECT room_id FROM room WHERE invite_code = 'ABC1'), 'MEMBER', CURRENT_DATE),
  (1, (SELECT room_id FROM room WHERE invite_code = 'RUN7'), 'MEMBER', CURRENT_DATE);

-- ============================================================
-- 확인 쿼리
-- ============================================================
-- SELECT count(*) FROM users;
-- SELECT count(*) FROM records;
-- SELECT count(*) FROM courses;
-- SELECT count(*) FROM running_shoe;
-- SELECT count(*) FROM room;
-- SELECT course_id, name, distance, likes, run_count FROM courses;
