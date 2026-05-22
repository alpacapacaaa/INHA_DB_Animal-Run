/*package com.shaperun.domain.course.service;

import com.shaperun.domain.course.dto.request.CourseReviewRequest;
import com.shaperun.domain.course.dto.request.CourseReviewUpdateRequest;
import com.shaperun.domain.course.dto.response.CourseReviewResponse;
import com.shaperun.domain.course.entity.Course;
import com.shaperun.domain.course.entity.CourseReview;
import com.shaperun.domain.course.repository.CourseRepository;
import com.shaperun.domain.course.repository.CourseReviewRepository;
import com.shaperun.global.jwt.UserProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CourseReviewService {

    private final CourseRepository courseRepository;
    private final CourseReviewRepository courseReviewRepository;
    private final UserProvider userProvider;
    // 리뷰 작성
    @Transactional
    public void createReview(CourseReviewRequest request) {
        Long userId = userProvider.getUserId();

        boolean alreadyReviewed =
                courseReviewRepository.findByUserIdAndCourseId(
                        userId,
                        request.courseId()
                ).isPresent();

        if (alreadyReviewed) {
            throw new IllegalArgumentException(
                    "이미 리뷰를 작성한 코스입니다."
            );
        }

        Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "존재하지 않는 코스입니다."
                        )
                );

        CourseReview review = CourseReview.builder()
                .userId(userId)
                .gradeByUser(request.gradeByUser())
                .content(request.content())
                .course(course)
                .build();

        courseReviewRepository.save(review);

        updateCourseGrade(course);
    }

    // 리뷰 삭제
    @Transactional
    public void deleteReview(Long reviewId) {
        Long userId = userProvider.getUserId();

        CourseReview review =
                courseReviewRepository.findById(reviewId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "존재하지 않는 리뷰입니다."
                                )
                        );

        if (!review.getUserId().equals(userId)) {
            throw new IllegalArgumentException(
                    "본인의 리뷰만 삭제할 수 있습니다."
            );
        }

        Course course = review.getCourse();

        courseReviewRepository.delete(review);

        updateCourseGrade(course);
    }

    // 리뷰 조회
    @Transactional(readOnly = true)
    public Page<CourseReviewResponse> getReviews(
            Long courseId,
            int page,
            int size
    ) {

        Pageable pageable =
                PageRequest.of(
                        page,
                        size,
                        Sort.by(Sort.Direction.DESC, "reviewedDate")
                );

        return courseReviewRepository.findByCourseId(
                        courseId,
                        pageable
                )
                .map(CourseReviewResponse::new);
    }

    @Transactional
    public void updateReview(
            Long reviewId,
            CourseReviewUpdateRequest request
    ) {
        Long userId = userProvider.getUserId();

        CourseReview review =
                courseReviewRepository.findById(reviewId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "존재하지 않는 리뷰입니다."
                                )
                        );

        if (!review.getUserId().equals(userId)) {
            throw new IllegalArgumentException(
                    "본인의 리뷰만 수정할 수 있습니다."
            );
        }

        review.updateReview(
                request.gradeByUser(),
                request.content()
        );

        updateCourseGrade(review.getCourse());
    }

    // 평균 평점 재계산
    private void updateCourseGrade(Course course) {

        Double average =
            courseReviewRepository.calculateAverageGrade(
                course.getId()
            );

        if (average == null) {
            average = 0.0;
        }

        course.updateGradeByUser(average);
    }
}
*/
