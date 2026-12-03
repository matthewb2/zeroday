package com.zerodaynet.backend.service;

import com.zerodaynet.backend.dto.TokenResponse;
import com.zerodaynet.backend.entity.UserEntity;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;

@Service
public class TokenService {

    private final SecretKey key;
    private final String issuer;
    private final Duration defaultAccessExpiration;
    private final Duration defaultRefreshExpiration;

    public TokenService(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.issuer:FESP01}") String issuer,
            @Value("${jwt.access-token-expiration:1d}") String accessExpiration,
            @Value("${jwt.refresh-token-expiration:30d}") String refreshExpiration
    ) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.issuer = issuer;
        this.defaultAccessExpiration = parseDuration(accessExpiration, Duration.ofDays(1));
        this.defaultRefreshExpiration = parseDuration(refreshExpiration, Duration.ofDays(30));
    }

    public TokenResponse issueTokens(UserEntity user, String expiresIn) {
        Duration accessDuration = parseDuration(expiresIn, defaultAccessExpiration);
        Instant now = Instant.now();
        Instant accessExp = now.plus(accessDuration);
        Instant refreshExp = now.plus(defaultRefreshExpiration);

        String accessToken = Jwts.builder()
                .claim("_id", user.getId())
                .claim("type", user.getType())
                .issuedAt(Date.from(now))
                .expiration(Date.from(accessExp))
                .issuer(issuer)
                .signWith(key)
                .compact();

        String refreshToken = Jwts.builder()
                .claim("_id", user.getId())
                .claim("type", user.getType())
                .issuedAt(Date.from(now))
                .expiration(Date.from(refreshExp))
                .issuer(issuer)
                .signWith(key)
                .compact();

        return new TokenResponse(accessToken, refreshToken);
    }

    public Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    private Duration parseDuration(String value, Duration fallback) {
        if (value == null || value.trim().isEmpty()) return fallback;
        String v = value.trim().toLowerCase();
        try {
            if (v.endsWith("d")) return Duration.ofDays(Long.parseLong(v.substring(0, v.length() - 1)));
            if (v.endsWith("h")) return Duration.ofHours(Long.parseLong(v.substring(0, v.length() - 1)));
            if (v.endsWith("m")) return Duration.ofMinutes(Long.parseLong(v.substring(0, v.length() - 1)));
            if (v.endsWith("s")) return Duration.ofSeconds(Long.parseLong(v.substring(0, v.length() - 1)));
            return Duration.ofSeconds(Long.parseLong(v));
        } catch (Exception e) {
            return fallback;
        }
    }
}