package com.zerodaynet.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class EmailVerificationService {

    public enum Purpose {
        FIND_ID,
        RESET_PASSWORD
    }

    private record VerificationEntry(String code, Purpose purpose, Instant expiresAt, boolean verified, String resetToken) {}

    private final JavaMailSender mailSender;
    private final String from;
    private final Map<String, VerificationEntry> store = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();

    public EmailVerificationService(
            JavaMailSender mailSender,
            @Value("${app.mail.from:}") String from
    ) {
        this.mailSender = mailSender;
        this.from = from;
    }

    public void sendCode(String email, Purpose purpose) {
        String code = String.format("%06d", random.nextInt(1_000_000));
        String key = key(email, purpose);
        store.put(key, new VerificationEntry(code, purpose, Instant.now().plusSeconds(300), false, null));

        SimpleMailMessage message = new SimpleMailMessage();
        if (from != null && !from.isBlank()) {
            message.setFrom(from);
        }
        message.setTo(email);
        message.setSubject("[ZeroDayNet] 이메일 인증 코드");
        message.setText(buildBody(code, purpose));
        mailSender.send(message);
    }

    public VerificationResult verifyCode(String email, String code, Purpose purpose) {
        String key = key(email, purpose);
        VerificationEntry entry = store.get(key);
        if (entry == null || entry.expiresAt().isBefore(Instant.now())) {
            store.remove(key);
            return new VerificationResult(false, null, "인증 코드가 만료되었거나 존재하지 않습니다.");
        }
        if (!entry.code().equals(code)) {
            return new VerificationResult(false, null, "인증 코드가 일치하지 않습니다.");
        }

        String resetToken = purpose == Purpose.RESET_PASSWORD ? UUID.randomUUID().toString() : null;
        store.put(key, new VerificationEntry(entry.code(), purpose, Instant.now().plusSeconds(600), true, resetToken));
        return new VerificationResult(true, resetToken, null);
    }

    public boolean consumeResetToken(String email, String resetToken) {
        String key = key(email, Purpose.RESET_PASSWORD);
        VerificationEntry entry = store.get(key);
        if (entry == null || entry.expiresAt().isBefore(Instant.now())) {
            store.remove(key);
            return false;
        }
        if (!entry.verified() || resetToken == null || !resetToken.equals(entry.resetToken())) {
            return false;
        }
        store.remove(key);
        return true;
    }

    private String key(String email, Purpose purpose) {
        return email.trim().toLowerCase() + ":" + purpose.name();
    }

    private String buildBody(String code, Purpose purpose) {
        String action = purpose == Purpose.FIND_ID ? "아이디 찾기" : "비밀번호 재설정";
        return """
                ZeroDayNet %s 인증 코드입니다.

                인증 코드: %s

                이 코드는 5분 동안 유효합니다.
                본인이 요청하지 않았다면 이 메일을 무시하세요.
                """.formatted(action, code);
    }

    public record VerificationResult(boolean success, String resetToken, String message) {}
}
