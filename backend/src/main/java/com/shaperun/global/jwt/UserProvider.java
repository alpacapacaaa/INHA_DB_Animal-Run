package com.shaperun.global.jwt;

import com.shaperun.domain.user.entity.User;
import com.shaperun.domain.user.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class UserProvider {

    private final HttpServletRequest request;
    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;

    public Long getUserId() {
        String authorization = request.getHeader("Authorization");

        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new IllegalArgumentException("로그인이 필요합니다.");
        }

        String token = authorization.substring(7);
        String email = jwtTokenProvider.getUserId(token);

        User user = userRepository.findByEmail(email)
            .orElseThrow(() ->
                new IllegalArgumentException("존재하지 않는 사용자입니다.")
            );

        return user.getUserId();
    }
}
