package com.zerodaynet.backend.controller;

import com.zerodaynet.backend.dto.TokenResponse;
import com.zerodaynet.backend.entity.UserEntity;
import com.zerodaynet.backend.repository.UserRepository;
import com.zerodaynet.backend.service.TokenService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final TokenService tokenService;
    private final UserRepository userRepository;

    public AuthController(TokenService tokenService, UserRepository userRepository) {
        this.tokenService = tokenService;
        this.userRepository = userRepository;
    }

    @GetMapping("/refresh")
    public ResponseEntity<Map<String, Object>> refresh(
            @RequestHeader(value = "Authorization", required = false) String authorization
    ) {
        String token = extractBearerToken(authorization);
        if (token == null || token.isBlank()) {
            return unauthorized("인증 정보가 없습니다.", "EmptyAuthorization");
        }

        try {
            Claims claims = tokenService.parseClaims(token);
            Object idObj = claims.get("_id");
            if (idObj == null) {
                return unauthorized("유효하지 않은 토큰입니다.", "JsonWebTokenError");
            }

            Long userId = toLong(idObj);
            if (userId == null) {
                return unauthorized("유효하지 않은 토큰입니다.", "JsonWebTokenError");
            }

            UserEntity user = userRepository.findById(userId).orElse(null);
            if (user == null) {
                return unauthorized("유효하지 않은 토큰입니다.", "JsonWebTokenError");
            }

            TokenResponse tokens = tokenService.issueTokens(user, "1d");
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("ok", 1);
            body.put("accessToken", tokens.accessToken());
            body.put("refreshToken", tokens.refreshToken());
            return ResponseEntity.ok(body);
        } catch (ExpiredJwtException e) {
            return unauthorized("토큰이 만료되었습니다.", "TokenExpiredError");
        } catch (JwtException | IllegalArgumentException e) {
            return unauthorized("유효하지 않은 토큰입니다.", "JsonWebTokenError");
        }
    }

    private String extractBearerToken(String authorization) {
        if (authorization == null) return null;
        String value = authorization.trim();
        if (value.regionMatches(true, 0, "Bearer ", 0, 7)) {
            return value.substring(7).trim();
        }
        return value;
    }

    private Long toLong(Object value) {
        if (value instanceof Number n) return n.longValue();
        try {
            return Long.parseLong(String.valueOf(value));
        } catch (Exception e) {
            return null;
        }
    }

    private ResponseEntity<Map<String, Object>> unauthorized(String message, String errorName) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", 0);
        body.put("message", message);
        body.put("errorName", errorName);
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(body);
    }
}
