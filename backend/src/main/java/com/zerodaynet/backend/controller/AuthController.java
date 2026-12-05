package com.zerodaynet.backend.controller;

import com.zerodaynet.backend.dto.EmailCodeSendRequest;
import com.zerodaynet.backend.dto.EmailCodeVerifyRequest;
import com.zerodaynet.backend.dto.PasswordResetRequest;
import com.zerodaynet.backend.dto.TokenResponse;
import com.zerodaynet.backend.entity.UserEntity;
import com.zerodaynet.backend.repository.UserRepository;
import com.zerodaynet.backend.service.EmailVerificationService;
import com.zerodaynet.backend.service.TokenService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@Tag(name = "Auth", description = "인증/토큰/비밀번호 재설정 API")
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final TokenService tokenService;
    private final UserRepository userRepository;
    private final EmailVerificationService emailVerificationService;
    private final PasswordEncoder passwordEncoder;

    public AuthController(
            TokenService tokenService,
            UserRepository userRepository,
            EmailVerificationService emailVerificationService,
            PasswordEncoder passwordEncoder
    ) {
        this.tokenService = tokenService;
        this.userRepository = userRepository;
        this.emailVerificationService = emailVerificationService;
        this.passwordEncoder = passwordEncoder;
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

    @PostMapping("/email/send")
    public ResponseEntity<Map<String, Object>> sendEmailCode(@Valid @RequestBody EmailCodeSendRequest request) {
        EmailVerificationService.Purpose purpose = parsePurpose(request.type());
        if (purpose == null) {
            return badRequest("인증 유형이 올바르지 않습니다.");
        }

        String email = request.email().trim().toLowerCase();
        UserEntity user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            return notFound("해당 이메일로 가입된 계정을 찾을 수 없습니다.");
        }

        try {
            emailVerificationService.sendCode(email, purpose);
        } catch (Exception e) {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("ok", 0);
            body.put("message", "인증 메일 발송에 실패했습니다. 잠시 후 다시 시도해 주세요.");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", 1);
        body.put("message", "인증 코드를 이메일로 발송했습니다.");
        return ResponseEntity.ok(body);
    }

    @PostMapping("/email/verify")
    public ResponseEntity<Map<String, Object>> verifyEmailCode(@Valid @RequestBody EmailCodeVerifyRequest request) {
        EmailVerificationService.Purpose purpose = parsePurpose(request.type());
        if (purpose == null) {
            return badRequest("인증 유형이 올바르지 않습니다.");
        }

        String email = request.email().trim().toLowerCase();
        EmailVerificationService.VerificationResult result =
                emailVerificationService.verifyCode(email, request.code().trim(), purpose);

        if (!result.success()) {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("ok", 0);
            body.put("message", result.message());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", 1);
        body.put("message", "이메일 인증이 완료되었습니다.");

        if (purpose == EmailVerificationService.Purpose.FIND_ID) {
            UserEntity user = userRepository.findByEmail(email).orElse(null);
            if (user == null) {
                return notFound("해당 이메일로 가입된 계정을 찾을 수 없습니다.");
            }
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("email", user.getEmail());
            item.put("name", user.getName());
            item.put("type", user.getType());
            item.put("loginType", user.getLoginType());
            item.put("createdAt", user.getCreatedAt());
            body.put("item", item);
        } else {
            body.put("resetToken", result.resetToken());
        }

        return ResponseEntity.ok(body);
    }

    @PostMapping("/password/reset")
    public ResponseEntity<Map<String, Object>> resetPassword(@Valid @RequestBody PasswordResetRequest request) {
        String email = request.email().trim().toLowerCase();
        boolean ok = emailVerificationService.consumeResetToken(email, request.resetToken());
        if (!ok) {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("ok", 0);
            body.put("message", "재설정 토큰이 유효하지 않거나 만료되었습니다.");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
        }

        UserEntity user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            return notFound("해당 이메일로 가입된 계정을 찾을 수 없습니다.");
        }

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", 1);
        body.put("message", "비밀번호가 재설정되었습니다.");
        return ResponseEntity.ok(body);
    }

    private EmailVerificationService.Purpose parsePurpose(String type) {
        if (type == null) return null;
        return switch (type.trim().toLowerCase()) {
            case "find_id", "find-id", "findid" -> EmailVerificationService.Purpose.FIND_ID;
            case "reset_password", "reset-password", "resetpassword" -> EmailVerificationService.Purpose.RESET_PASSWORD;
            default -> null;
        };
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

    private ResponseEntity<Map<String, Object>> badRequest(String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", 0);
        body.put("message", message);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    private ResponseEntity<Map<String, Object>> notFound(String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", 0);
        body.put("message", message);
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(body);
    }
}
