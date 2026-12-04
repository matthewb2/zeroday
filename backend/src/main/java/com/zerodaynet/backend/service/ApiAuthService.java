package com.zerodaynet.backend.service;

import com.zerodaynet.backend.entity.UserEntity;
import com.zerodaynet.backend.repository.UserRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ApiAuthService {

    private final TokenService tokenService;
    private final UserRepository userRepository;

    public ApiAuthService(TokenService tokenService, UserRepository userRepository) {
        this.tokenService = tokenService;
        this.userRepository = userRepository;
    }

    public UserEntity requireUser(String authorizationHeader) {
        String token = extractBearerToken(authorizationHeader);
        if (token == null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        }

        try {
            Claims claims = tokenService.parseClaims(token);
            Object idObj = claims.get("_id");
            Long userId = toLong(idObj);
            if (userId == null) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "유효하지 않은 토큰입니다.");
            }
            return userRepository.findById(userId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "유효하지 않은 토큰입니다."));
        } catch (ExpiredJwtException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "토큰이 만료되었습니다.");
        } catch (JwtException | IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "유효하지 않은 토큰입니다.");
        }
    }

    public void requireOwnerOrAdmin(UserEntity actor, UserEntity owner) {
        if (isAdmin(actor)) return;
        if (owner != null && owner.getId() != null && owner.getId().equals(actor.getId())) return;
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "작성자 또는 관리자만 수정/삭제할 수 있습니다.");
    }

    public boolean isAdmin(UserEntity user) {
        return user != null && "admin".equalsIgnoreCase(user.getType());
    }

    private String extractBearerToken(String authorization) {
        if (authorization == null) return null;
        String value = authorization.trim();
        if (value.regionMatches(true, 0, "Bearer ", 0, 7)) {
            return value.substring(7).trim();
        }
        return value.isEmpty() ? null : value;
    }

    private Long toLong(Object value) {
        if (value instanceof Number n) return n.longValue();
        try {
            return Long.parseLong(String.valueOf(value));
        } catch (Exception e) {
            return null;
        }
    }
}
