package id.resellerbutik.security;

import id.resellerbutik.config.AppProperties;
import id.resellerbutik.domain.RefreshToken;
import id.resellerbutik.domain.UserAccount;
import id.resellerbutik.repo.RefreshTokenRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private final AppProperties properties;
    private final RefreshTokenRepository refreshTokens;
    private final SecretKey key;

    public JwtService(AppProperties properties, RefreshTokenRepository refreshTokens) {
        this.properties = properties;
        this.refreshTokens = refreshTokens;
        byte[] secret = properties.jwt().secret().getBytes(StandardCharsets.UTF_8);
        if (secret.length < 32) {
            throw new IllegalStateException("app.jwt.secret must be at least 32 bytes");
        }
        this.key = Keys.hmacShaKeyFor(secret);
    }

    public String accessToken(UserAccount user) {
        Instant now = Instant.now();
        Instant exp = now.plus(properties.jwt().accessMinutes(), ChronoUnit.MINUTES);
        return Jwts.builder()
                .subject(user.getId().toString())
                .claim("typ", "access")
                .issuedAt(Date.from(now))
                .expiration(Date.from(exp))
                .signWith(key)
                .compact();
    }

    public String refreshToken(UserAccount user) {
        Instant now = Instant.now();
        Instant exp = now.plus(properties.jwt().refreshDays(), ChronoUnit.DAYS);
        String jti = UUID.randomUUID().toString();
        RefreshToken stored = new RefreshToken();
        stored.setUserId(user.getId());
        stored.setJti(jti);
        stored.setExpiresAt(exp);
        stored.setRevoked(false);
        refreshTokens.save(stored);
        return Jwts.builder()
                .id(jti)
                .subject(user.getId().toString())
                .claim("typ", "refresh")
                .issuedAt(Date.from(now))
                .expiration(Date.from(exp))
                .signWith(key)
                .compact();
    }

    public long accessSeconds() {
        return properties.jwt().accessMinutes() * 60L;
    }

    public Optional<Claims> parseQuietly(String token) {
        try {
            return Optional.of(parse(token));
        } catch (JwtException | IllegalArgumentException ex) {
            return Optional.empty();
        }
    }

    public Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .clockSkewSeconds(30)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
