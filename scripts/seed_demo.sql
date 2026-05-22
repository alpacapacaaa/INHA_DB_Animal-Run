-- ============================================================
-- Shape Run 발표용 데모 데이터 — heuka@inha.edu 기준
-- 실행: psql -h <HOST> -U <USER> -d <DB> -f scripts/seed_demo.sql
-- ※ heuka@inha.edu 계정이 DB에 이미 존재해야 합니다 (앱 회원가입 선행).
-- ============================================================

-- ── 0. 유저 레벨 업데이트 ─────────────────────────────────────
UPDATE users
SET level = 'INTERMEDIATE', level_tested = true
WHERE email = 'heuka@inha.edu';

-- ── 유저 ID 임시 저장 ─────────────────────────────────────────
DROP TABLE IF EXISTS _uid;
CREATE TEMP TABLE _uid AS
    SELECT user_id FROM users WHERE email = 'heuka@inha.edu';

-- ── 보조 유저 3명 (방 멤버 역할) ──────────────────────────────
INSERT INTO users (user_name, email, password, level, level_tested, created_at)
VALUES
    ('김민준', 'minjun.k@demo.run',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'BEGINNER',     true, NOW()),
    ('박서연', 'seoyeon.p@demo.run', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'INTERMEDIATE', true, NOW()),
    ('이준호', 'junho.l@demo.run',   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'ADVANCED',     true, NOW())
ON CONFLICT (email) DO NOTHING;

DROP TABLE IF EXISTS _aids;
CREATE TEMP TABLE _aids AS
    SELECT user_id, email FROM users
    WHERE email IN ('minjun.k@demo.run', 'seoyeon.p@demo.run', 'junho.l@demo.run');

-- ============================================================
-- 1. 러닝 기록
--    gps_data 형식: LINESTRING (경도 위도, 경도 위도, ...)
--    ※ WKT는 x=경도, y=위도 순서입니다.
-- ============================================================

-- [1] 인하대 캠퍼스 & 용현근린공원 루프 — 3.2 km
INSERT INTO records (
    user_id, course_id, crew_id, name,
    start_time, average_pace, average_heart_rate,
    distance, elapsed_time, running_shoes, calories,
    start_point, gps_data, region, segment_paces
)
SELECT u.user_id, NULL, NULL, '인하대 캠퍼스 저녁 러닝',
    '2026-05-22 19:30:00', 335, 155,
    3.2, 1072, NULL, 214,
    ST_SetSRID(ST_MakePoint(126.6552, 37.4490), 4326),
    'LINESTRING (126.6552 37.4490, 126.6562 37.4498, 126.6572 37.4508, 126.6582 37.4516, 126.6592 37.4520, 126.6602 37.4516, 126.6612 37.4508, 126.6618 37.4496, 126.6612 37.4484, 126.6600 37.4475, 126.6585 37.4468, 126.6568 37.4465, 126.6552 37.4468, 126.6540 37.4476, 126.6538 37.4486, 126.6545 37.4490, 126.6552 37.4490)',
    '인천광역시 미추홀구',
    '[330, 338, 332, 340]'
FROM _uid u;

-- [2] 송도 센트럴파크 루프 — 4.5 km
INSERT INTO records (
    user_id, course_id, crew_id, name,
    start_time, average_pace, average_heart_rate,
    distance, elapsed_time, running_shoes, calories,
    start_point, gps_data, region, segment_paces
)
SELECT u.user_id, NULL, NULL, '송도 센트럴파크 새벽 러닝',
    '2026-05-20 06:30:00', 320, 150,
    4.5, 1440, NULL, 300,
    ST_SetSRID(ST_MakePoint(126.6440, 37.3880), 4326),
    'LINESTRING (126.6440 37.3880, 126.6455 37.3892, 126.6470 37.3904, 126.6488 37.3915, 126.6505 37.3922, 126.6522 37.3928, 126.6540 37.3932, 126.6555 37.3928, 126.6565 37.3918, 126.6568 37.3905, 126.6562 37.3890, 126.6550 37.3878, 126.6533 37.3868, 126.6513 37.3862, 126.6492 37.3860, 126.6472 37.3862, 126.6453 37.3870, 126.6440 37.3880)',
    '인천광역시 연수구',
    '[315, 322, 318, 325]'
FROM _uid u;

-- [3] 수봉공원 힐링 러닝 — 2.5 km
INSERT INTO records (
    user_id, course_id, crew_id, name,
    start_time, average_pace, average_heart_rate,
    distance, elapsed_time, running_shoes, calories,
    start_point, gps_data, region, segment_paces
)
SELECT u.user_id, NULL, NULL, '수봉공원 힐링 러닝',
    '2026-05-17 18:00:00', 340, 148,
    2.5, 850, NULL, 167,
    ST_SetSRID(ST_MakePoint(126.6698, 37.4580), 4326),
    'LINESTRING (126.6698 37.4580, 126.6712 37.4592, 126.6726 37.4602, 126.6740 37.4610, 126.6752 37.4608, 126.6760 37.4596, 126.6756 37.4582, 126.6742 37.4570, 126.6726 37.4564, 126.6710 37.4567, 126.6700 37.4575, 126.6698 37.4580)',
    '인천광역시 미추홀구',
    '[335, 342, 338, 345]'
FROM _uid u;

-- [4] 자유공원 & 인천항 코스 — 3.8 km
INSERT INTO records (
    user_id, course_id, crew_id, name,
    start_time, average_pace, average_heart_rate,
    distance, elapsed_time, running_shoes, calories,
    start_point, gps_data, region, segment_paces
)
SELECT u.user_id, NULL, NULL, '자유공원 & 인천항 코스',
    '2026-05-14 07:00:00', 330, 153,
    3.8, 1254, NULL, 254,
    ST_SetSRID(ST_MakePoint(126.6152, 37.4742), 4326),
    'LINESTRING (126.6152 37.4742, 126.6168 37.4756, 126.6188 37.4768, 126.6208 37.4775, 126.6228 37.4768, 126.6244 37.4756, 126.6250 37.4740, 126.6240 37.4724, 126.6220 37.4714, 126.6198 37.4710, 126.6176 37.4716, 126.6160 37.4728, 126.6152 37.4742)',
    '인천광역시 중구',
    '[325, 332, 328, 335]'
FROM _uid u;

-- [5] 잠실 한강공원 루프 — 5.2 km (서울 원정)
INSERT INTO records (
    user_id, course_id, crew_id, name,
    start_time, average_pace, average_heart_rate,
    distance, elapsed_time, running_shoes, calories,
    start_point, gps_data, region, segment_paces
)
SELECT u.user_id, NULL, NULL, '잠실 한강공원 원정 러닝',
    '2026-05-10 07:30:00', 310, 158,
    5.2, 1612, NULL, 348,
    ST_SetSRID(ST_MakePoint(127.0713, 37.5153), 4326),
    'LINESTRING (127.0713 37.5153, 127.0750 37.5167, 127.0790 37.5179, 127.0830 37.5188, 127.0870 37.5183, 127.0910 37.5172, 127.0950 37.5162, 127.0985 37.5155, 127.0950 37.5143, 127.0910 37.5136, 127.0870 37.5130, 127.0830 37.5138, 127.0790 37.5146, 127.0750 37.5143, 127.0713 37.5153)',
    '서울특별시 송파구',
    '[305, 312, 308, 315]'
FROM _uid u;

-- [6] 서울숲 가볍게 — 3.1 km (서울 원정)
INSERT INTO records (
    user_id, course_id, crew_id, name,
    start_time, average_pace, average_heart_rate,
    distance, elapsed_time, running_shoes, calories,
    start_point, gps_data, region, segment_paces
)
SELECT u.user_id, NULL, NULL, '서울숲 가볍게',
    '2026-05-07 06:45:00', 315, 152,
    3.1, 977, NULL, 207,
    ST_SetSRID(ST_MakePoint(127.0374, 37.5444), 4326),
    'LINESTRING (127.0374 37.5444, 127.0400 37.5452, 127.0435 37.5458, 127.0462 37.5448, 127.0455 37.5422, 127.0423 37.5412, 127.0393 37.5418, 127.0374 37.5432, 127.0374 37.5444)',
    '서울특별시 성동구',
    '[310, 318, 315, 316]'
FROM _uid u;

-- [7] 인하대 야간 달리기 — 3.0 km
INSERT INTO records (
    user_id, course_id, crew_id, name,
    start_time, average_pace, average_heart_rate,
    distance, elapsed_time, running_shoes, calories,
    start_point, gps_data, region, segment_paces
)
SELECT u.user_id, NULL, NULL, '인하대 야간 달리기',
    '2026-05-03 19:00:00', 345, 150,
    3.0, 1035, NULL, 201,
    ST_SetSRID(ST_MakePoint(126.6552, 37.4490), 4326),
    'LINESTRING (126.6552 37.4490, 126.6562 37.4498, 126.6572 37.4508, 126.6582 37.4516, 126.6592 37.4520, 126.6602 37.4516, 126.6612 37.4508, 126.6618 37.4496, 126.6612 37.4484, 126.6600 37.4475, 126.6585 37.4468, 126.6568 37.4465, 126.6552 37.4490)',
    '인천광역시 미추홀구',
    '[340, 348, 343, 350]'
FROM _uid u;

-- [8] 송도 센트럴파크 — 4.2 km (4월)
INSERT INTO records (
    user_id, course_id, crew_id, name,
    start_time, average_pace, average_heart_rate,
    distance, elapsed_time, running_shoes, calories,
    start_point, gps_data, region, segment_paces
)
SELECT u.user_id, NULL, NULL, '송도 센트럴파크 러닝',
    '2026-04-29 06:30:00', 325, 155,
    4.2, 1365, NULL, 281,
    ST_SetSRID(ST_MakePoint(126.6440, 37.3880), 4326),
    'LINESTRING (126.6440 37.3880, 126.6455 37.3892, 126.6470 37.3904, 126.6488 37.3915, 126.6505 37.3922, 126.6522 37.3928, 126.6540 37.3932, 126.6555 37.3928, 126.6565 37.3918, 126.6568 37.3905, 126.6562 37.3890, 126.6550 37.3878, 126.6440 37.3880)',
    '인천광역시 연수구',
    '[320, 328, 322, 330]'
FROM _uid u;

-- ============================================================
-- 2. 코스 (records 의 gps_data를 그대로 복사 — 지도에 그려짐)
-- ============================================================

-- 코스 1: 인하대 캠퍼스 둘레길
INSERT INTO courses (
    user_id, record_id, name, shape, description,
    gps_data, distance, region, start_point,
    likes, run_count, grade_by_official, grade_by_user, caution, is_official
)
SELECT u.user_id, r.record_id,
    '인하대 캠퍼스 둘레길', '루프',
    '인하대학교 캠퍼스와 인근 용현근린공원을 잇는 3.2km 루프 코스. 캠퍼스 내 가로수길과 공원 산책로를 함께 즐길 수 있어요. 야간 조명이 잘 되어 있어 저녁 러닝에도 좋습니다.',
    r.gps_data, r.distance, r.region, r.start_point,
    23, 8, 3.8, 0.0, NULL, false
FROM records r, _uid u
WHERE r.name = '인하대 캠퍼스 저녁 러닝' AND r.user_id = u.user_id
LIMIT 1;

-- 코스 2: 송도 센트럴파크 루프
INSERT INTO courses (
    user_id, record_id, name, shape, description,
    gps_data, distance, region, start_point,
    likes, run_count, grade_by_official, grade_by_user, caution, is_official
)
SELECT u.user_id, r.record_id,
    '송도 센트럴파크 루프', '루프',
    '인천 송도의 랜드마크 센트럴파크를 한 바퀴 도는 4.5km 루프 코스. 호수 주변 산책로가 아름답고, 이른 새벽에 달리면 고요함 속에 공원 전체를 독차지할 수 있습니다. 인천에서 가장 인기 있는 러닝 명소!',
    r.gps_data, r.distance, r.region, r.start_point,
    87, 42, 4.5, 0.0, NULL, false
FROM records r, _uid u
WHERE r.name = '송도 센트럴파크 새벽 러닝' AND r.user_id = u.user_id
LIMIT 1;

-- 코스 3: 잠실 한강공원 루프
INSERT INTO courses (
    user_id, record_id, name, shape, description,
    gps_data, distance, region, start_point,
    likes, run_count, grade_by_official, grade_by_user, caution, is_official
)
SELECT u.user_id, r.record_id,
    '잠실 한강공원 루프', '루프',
    '잠실 한강공원을 따라 달리는 5.2km 루프 코스. 평탄한 강변 길로 서울 러너들의 성지. 일출 시간대나 저녁 야경과 함께하면 더욱 특별한 러닝을 즐길 수 있어요.',
    r.gps_data, r.distance, r.region, r.start_point,
    156, 63, 4.2, 0.0, NULL, false
FROM records r, _uid u
WHERE r.name = '잠실 한강공원 원정 러닝' AND r.user_id = u.user_id
LIMIT 1;

-- 코스 4: 자유공원 & 인천항 코스
INSERT INTO courses (
    user_id, record_id, name, shape, description,
    gps_data, distance, region, start_point,
    likes, run_count, grade_by_official, grade_by_user, caution, is_official
)
SELECT u.user_id, r.record_id,
    '자유공원 & 인천항 코스', '루프',
    '인천의 역사를 품은 자유공원을 출발해 인천항 방향으로 이어지는 3.8km 코스. 오르막 구간이 있어 체력 단련에도 좋고, 정상에서 인천항 뷰가 일품입니다.',
    r.gps_data, r.distance, r.region, r.start_point,
    45, 18, 4.0, 0.0, '오르막 구간 주의 (심박수 상승 가능)', false
FROM records r, _uid u
WHERE r.name = '자유공원 & 인천항 코스' AND r.user_id = u.user_id
LIMIT 1;

-- ============================================================
-- 3. 러닝화 (2켤레)
-- ============================================================
INSERT INTO running_shoe (user_id, shoe_name, brand, total_distance, goal_distance, created_at)
SELECT u.user_id, 'Pegasus 40', 'Nike', 312.5, 500.0, NOW() FROM _uid u;

INSERT INTO running_shoe (user_id, shoe_name, brand, total_distance, goal_distance, created_at)
SELECT u.user_id, 'Adizero SL', 'Adidas', 89.3, 300.0, NOW() FROM _uid u;

-- ============================================================
-- 4. 방 (rooms) — 2개
-- ============================================================
INSERT INTO room (invite_code, title, course_id, pace, schedule_days, max_participants, join_type, password, created_at)
VALUES (
    'INH01',
    '인하 러닝 크루',
    (SELECT course_id FROM courses WHERE name = '인하대 캠퍼스 둘레길' LIMIT 1),
    330, '월,수,금', 8, 'APPROVAL', NULL, CURRENT_DATE
) ON CONFLICT (invite_code) DO NOTHING;

INSERT INTO room (invite_code, title, course_id, pace, schedule_days, max_participants, join_type, password, created_at)
VALUES (
    'SDW01',
    '송도 새벽 러너즈',
    (SELECT course_id FROM courses WHERE name = '송도 센트럴파크 루프' LIMIT 1),
    310, '화,목,토', 6, 'APPROVAL', NULL, CURRENT_DATE
) ON CONFLICT (invite_code) DO NOTHING;

-- ============================================================
-- 5. 방 멤버 (room_member)
-- ============================================================

-- INH01: heuka(HOST), 김민준(MEMBER), 박서연(MEMBER)
INSERT INTO room_member (user_id, room_id, role, joined_date)
SELECT u.user_id, r.room_id, 'HOST', CURRENT_DATE
FROM _uid u, room r WHERE r.invite_code = 'INH01'
ON CONFLICT (user_id, room_id) DO NOTHING;

INSERT INTO room_member (user_id, room_id, role, joined_date)
SELECT a.user_id, r.room_id, 'MEMBER', CURRENT_DATE
FROM _aids a, room r WHERE r.invite_code = 'INH01' AND a.email = 'minjun.k@demo.run'
ON CONFLICT (user_id, room_id) DO NOTHING;

INSERT INTO room_member (user_id, room_id, role, joined_date)
SELECT a.user_id, r.room_id, 'MEMBER', CURRENT_DATE
FROM _aids a, room r WHERE r.invite_code = 'INH01' AND a.email = 'seoyeon.p@demo.run'
ON CONFLICT (user_id, room_id) DO NOTHING;

-- SDW01: 이준호(HOST), heuka(MEMBER), 박서연(MEMBER)
INSERT INTO room_member (user_id, room_id, role, joined_date)
SELECT a.user_id, r.room_id, 'HOST', CURRENT_DATE
FROM _aids a, room r WHERE r.invite_code = 'SDW01' AND a.email = 'junho.l@demo.run'
ON CONFLICT (user_id, room_id) DO NOTHING;

INSERT INTO room_member (user_id, room_id, role, joined_date)
SELECT u.user_id, r.room_id, 'MEMBER', CURRENT_DATE
FROM _uid u, room r WHERE r.invite_code = 'SDW01'
ON CONFLICT (user_id, room_id) DO NOTHING;

INSERT INTO room_member (user_id, room_id, role, joined_date)
SELECT a.user_id, r.room_id, 'MEMBER', CURRENT_DATE
FROM _aids a, room r WHERE r.invite_code = 'SDW01' AND a.email = 'seoyeon.p@demo.run'
ON CONFLICT (user_id, room_id) DO NOTHING;

-- ============================================================
-- 6. 공지 (room_notice)
-- ============================================================

-- INH01 공지 1
INSERT INTO room_notice (room_id, author_id, text, created_at)
SELECT r.room_id, u.user_id,
    '안녕하세요! 이번 주 수요일 저녁 7시 30분에 인하대 정문 앞에서 모입니다. 참가하실 분은 꼭 투표 참여해 주세요!',
    NOW() - INTERVAL '2 days'
FROM room r, _uid u WHERE r.invite_code = 'INH01';

-- INH01 공지 2
INSERT INTO room_notice (room_id, author_id, text, created_at)
SELECT r.room_id, u.user_id,
    '지난 번 러닝 고생하셨습니다 다음 주에는 페이스를 5분 20초로 올려볼까요? 의견 있으시면 댓글 달아주세요!',
    NOW() - INTERVAL '5 days'
FROM room r, _uid u WHERE r.invite_code = 'INH01';

-- SDW01 공지
INSERT INTO room_notice (room_id, author_id, text, created_at)
SELECT r.room_id, a.user_id,
    '이번 주 토요일 오전 6시 송도 센트럴파크 남문 입구 집결! 날씨 좋으니 빠지지 마세요!',
    NOW() - INTERVAL '3 days'
FROM room r, _aids a WHERE r.invite_code = 'SDW01' AND a.email = 'junho.l@demo.run';

-- ============================================================
-- 7. 투표 + 선택지 + 결과
-- ============================================================

-- ── INH01: 진행 중인 투표 ────────────────────────────────────
INSERT INTO room_vote (room_id, author_id, question, is_closed, created_at)
SELECT r.room_id, u.user_id,
    '비 오는 날 러닝 어떻게 할까요?', false, NOW() - INTERVAL '1 day'
FROM room r, _uid u WHERE r.invite_code = 'INH01';

INSERT INTO vote_option (vote_id, option_text)
SELECT v.vote_id, '그냥 달려! 비도 운치 있다'
FROM room_vote v JOIN room r ON v.room_id = r.room_id
WHERE r.invite_code = 'INH01' ORDER BY v.vote_id DESC LIMIT 1;

INSERT INTO vote_option (vote_id, option_text)
SELECT v.vote_id, '실내 트레이닝으로 대체'
FROM room_vote v JOIN room r ON v.room_id = r.room_id
WHERE r.invite_code = 'INH01' ORDER BY v.vote_id DESC LIMIT 1;

INSERT INTO vote_option (vote_id, option_text)
SELECT v.vote_id, '당일 날씨 보고 결정'
FROM room_vote v JOIN room r ON v.room_id = r.room_id
WHERE r.invite_code = 'INH01' ORDER BY v.vote_id DESC LIMIT 1;

-- heuka → "그냥 달려!"
INSERT INTO vote_result (vote_id, option_id, user_id, voted_at)
SELECT v.vote_id,
    (SELECT o.option_id FROM vote_option o
     WHERE o.vote_id = v.vote_id AND o.option_text = '그냥 달려! 비도 운치 있다' LIMIT 1),
    u.user_id, NOW()
FROM room_vote v JOIN room r ON v.room_id = r.room_id, _uid u
WHERE r.invite_code = 'INH01' ORDER BY v.vote_id DESC LIMIT 1;

-- 김민준 → "당일 날씨 보고 결정"
INSERT INTO vote_result (vote_id, option_id, user_id, voted_at)
SELECT v.vote_id,
    (SELECT o.option_id FROM vote_option o
     WHERE o.vote_id = v.vote_id AND o.option_text = '당일 날씨 보고 결정' LIMIT 1),
    a.user_id, NOW()
FROM room_vote v JOIN room r ON v.room_id = r.room_id, _aids a
WHERE r.invite_code = 'INH01' AND a.email = 'minjun.k@demo.run' ORDER BY v.vote_id DESC LIMIT 1;

-- 박서연 → "실내 트레이닝으로 대체"
INSERT INTO vote_result (vote_id, option_id, user_id, voted_at)
SELECT v.vote_id,
    (SELECT o.option_id FROM vote_option o
     WHERE o.vote_id = v.vote_id AND o.option_text = '실내 트레이닝으로 대체' LIMIT 1),
    a.user_id, NOW()
FROM room_vote v JOIN room r ON v.room_id = r.room_id, _aids a
WHERE r.invite_code = 'INH01' AND a.email = 'seoyeon.p@demo.run' ORDER BY v.vote_id DESC LIMIT 1;

-- ── SDW01: 종료된 투표 ───────────────────────────────────────
INSERT INTO room_vote (room_id, author_id, question, is_closed, created_at)
SELECT r.room_id, a.user_id,
    '다음 달 정기 러닝 코스 어디로 할까요?', true, NOW() - INTERVAL '5 days'
FROM room r, _aids a WHERE r.invite_code = 'SDW01' AND a.email = 'junho.l@demo.run';

INSERT INTO vote_option (vote_id, option_text)
SELECT v.vote_id, '송도 센트럴파크 (기본 코스)'
FROM room_vote v JOIN room r ON v.room_id = r.room_id
WHERE r.invite_code = 'SDW01' ORDER BY v.vote_id DESC LIMIT 1;

INSERT INTO vote_option (vote_id, option_text)
SELECT v.vote_id, '영종도 해변 코스 (번외)'
FROM room_vote v JOIN room r ON v.room_id = r.room_id
WHERE r.invite_code = 'SDW01' ORDER BY v.vote_id DESC LIMIT 1;

-- heuka → "영종도 해변"
INSERT INTO vote_result (vote_id, option_id, user_id, voted_at)
SELECT v.vote_id,
    (SELECT o.option_id FROM vote_option o
     WHERE o.vote_id = v.vote_id AND o.option_text = '영종도 해변 코스 (번외)' LIMIT 1),
    u.user_id, NOW() - INTERVAL '4 days'
FROM room_vote v JOIN room r ON v.room_id = r.room_id, _uid u
WHERE r.invite_code = 'SDW01' ORDER BY v.vote_id DESC LIMIT 1;

-- 이준호 → "영종도 해변"
INSERT INTO vote_result (vote_id, option_id, user_id, voted_at)
SELECT v.vote_id,
    (SELECT o.option_id FROM vote_option o
     WHERE o.vote_id = v.vote_id AND o.option_text = '영종도 해변 코스 (번외)' LIMIT 1),
    a.user_id, NOW() - INTERVAL '4 days'
FROM room_vote v JOIN room r ON v.room_id = r.room_id, _aids a
WHERE r.invite_code = 'SDW01' AND a.email = 'junho.l@demo.run' ORDER BY v.vote_id DESC LIMIT 1;

-- 박서연 → "송도 센트럴파크"
INSERT INTO vote_result (vote_id, option_id, user_id, voted_at)
SELECT v.vote_id,
    (SELECT o.option_id FROM vote_option o
     WHERE o.vote_id = v.vote_id AND o.option_text = '송도 센트럴파크 (기본 코스)' LIMIT 1),
    a.user_id, NOW() - INTERVAL '4 days'
FROM room_vote v JOIN room r ON v.room_id = r.room_id, _aids a
WHERE r.invite_code = 'SDW01' AND a.email = 'seoyeon.p@demo.run' ORDER BY v.vote_id DESC LIMIT 1;

-- ============================================================
-- 확인 쿼리
-- ============================================================
SELECT tbl, cnt FROM (
    SELECT 'users'       AS tbl, count(*) AS cnt FROM users         UNION ALL
    SELECT 'records',              count(*) FROM records             UNION ALL
    SELECT 'courses',              count(*) FROM courses             UNION ALL
    SELECT 'running_shoe',         count(*) FROM running_shoe        UNION ALL
    SELECT 'room',                 count(*) FROM room                UNION ALL
    SELECT 'room_member',          count(*) FROM room_member         UNION ALL
    SELECT 'room_notice',          count(*) FROM room_notice         UNION ALL
    SELECT 'room_vote',            count(*) FROM room_vote           UNION ALL
    SELECT 'vote_option',          count(*) FROM vote_option         UNION ALL
    SELECT 'vote_result',          count(*) FROM vote_result
) t ORDER BY tbl;
