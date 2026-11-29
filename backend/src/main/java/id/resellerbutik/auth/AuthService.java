package id.resellerbutik.auth;

import id.resellerbutik.common.ApiException;
import id.resellerbutik.common.Text;
import id.resellerbutik.config.AppProperties;
import id.resellerbutik.domain.Boutique;
import id.resellerbutik.domain.RefreshToken;
import id.resellerbutik.domain.Role;
import id.resellerbutik.domain.UserAccount;
import id.resellerbutik.repo.BoutiqueRepository;
import id.resellerbutik.repo.RefreshTokenRepository;
import id.resellerbutik.repo.UserAccountRepository;
import id.resellerbutik.security.JwtService;
import id.resellerbutik.security.LoginGuard;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    static final String COOKIE = "refresh_token";
    private static final String LOGIN_FAILED = "Nama pengguna atau kata sandi salah.";

    private final PasswordEncoder passwordEncoder;
    private final UserAccountRepository users;
    private final BoutiqueRepository boutiques;
    private final RefreshTokenRepository refreshTokens;
    private final JwtService jwtService;
    private final LoginGuard loginGuard;
    private final AppProperties properties;
    private final String dummyPasswordHash;

    public AuthService(
            PasswordEncoder passwordEncoder,
            UserAccountRepository users,
            BoutiqueRepository boutiques,
            RefreshTokenRepository refreshTokens,
            JwtService jwtService,
            LoginGuard loginGuard,
            AppProperties properties) {
        this.passwordEncoder = passwordEncoder;
        this.users = users;
        this.boutiques = boutiques;
        this.refreshTokens = refreshTokens;
        this.jwtService = jwtService;
        this.loginGuard = loginGuard;
        this.properties = properties;
        this.dummyPasswordHash = passwordEncoder.encode("not-a-real-password");
    }

    @Transactional
    public Issued login(String username, String password, String clientKey) {
        String name = Text.blankToNull(username);
        if (name == null || password == null || password.isBlank() || name.length() > 80 || password.length() > 200) {
            throw ApiException.bad("Nama pengguna dan kata sandi wajib diisi.");
        }
        String guardKey = clientKey + "|" + name;
        loginGuard.check(guardKey);
        UserAccount user = users.findByUsername(name).orElse(null);
        boolean passwordMatches = passwordEncoder.matches(
                password, user == null ? dummyPasswordHash : user.getPasswordHash());
        if (user == null || !user.isActive() || !passwordMatches || !boutiqueAllows(user)) {
            loginGuard.fail(guardKey);
            throw ApiException.unauthorized(LOGIN_FAILED);
        }
        loginGuard.success(guardKey);
        return issue(user);
    }

    @Transactional(noRollbackFor = ApiException.class)
    public Issued refresh(String token) {
        if (token == null || token.isBlank()) {
            throw ApiException.unauthorized("Sesi habis. Silakan masuk lagi.");
        }
        Claims claims;
        try {
            claims = jwtService.parse(token);
        } catch (JwtException | IllegalArgumentException ex) {
            throw ApiException.unauthorized("Sesi habis. Silakan masuk lagi.");
        }
        if (!"refresh".equals(claims.get("typ", String.class)) || claims.getId() == null || claims.getSubject() == null) {
            throw ApiException.unauthorized("Sesi habis. Silakan masuk lagi.");
        }
        RefreshToken stored = refreshTokens.findByJti(claims.getId())
                .orElseThrow(() -> ApiException.unauthorized("Sesi habis. Silakan masuk lagi."));
        if (!stored.getUserId().toString().equals(claims.getSubject())) {
            refreshTokens.revokeAllByUserId(stored.getUserId());
            throw ApiException.unauthorized("Sesi tidak berlaku. Silakan masuk lagi.");
        }
        if (stored.isRevoked()) {
            refreshTokens.revokeAllByUserId(stored.getUserId());
            throw ApiException.unauthorized("Sesi tidak berlaku. Silakan masuk lagi.");
        }
        if (stored.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.unauthorized("Sesi habis. Silakan masuk lagi.");
        }
        stored.setRevoked(true);
        UserAccount user = users.findById(stored.getUserId())
                .filter(UserAccount::isActive)
                .filter(this::boutiqueAllows)
                .orElseThrow(() -> ApiException.unauthorized("Sesi habis. Silakan masuk lagi."));
        return issue(user);
    }

    private boolean boutiqueAllows(UserAccount user) {
        if (user.getRole() != Role.BOUTIQUE) {
            return true;
        }
        Boutique boutique = boutiques.findById(user.getBoutiqueId()).orElse(null);
        return boutique != null && boutique.isActive();
    }

    @Transactional
    public void logout(String token) {
        if (token == null || token.isBlank()) {
            return;
        }
        try {
            Claims claims = jwtService.parse(token);
            refreshTokens.findByJti(claims.getId()).ifPresent(stored -> stored.setRevoked(true));
        } catch (JwtException | IllegalArgumentException ex) {
            // An expired cookie can still be cleared by the browser.
        }
    }

    public ResponseCookie cookie(String token, boolean clear) {
        long maxAge = clear ? 0 : Duration.ofDays(properties.jwt().refreshDays()).toSeconds();
        return ResponseCookie.from(COOKIE, clear ? "" : token)
                .httpOnly(true)
                .secure(properties.cookie().secure())
                .path("/api/auth")
                .maxAge(maxAge)
                .sameSite("Lax")
                .build();
    }

    public static AuthDtos.UserResponse toUser(UserAccount user) {
        return new AuthDtos.UserResponse(
                user.getId(),
                user.getUsername(),
                user.getName(),
                user.getRole(),
                user.getBoutiqueId(),
                user.isActive());
    }

    private Issued issue(UserAccount user) {
        String access = jwtService.accessToken(user);
        String refresh = jwtService.refreshToken(user);
        AuthDtos.AuthResponse body = new AuthDtos.AuthResponse(access, jwtService.accessSeconds(), toUser(user));
        return new Issued(body, refresh);
    }

    public record Issued(AuthDtos.AuthResponse body, String refreshToken) {
    }

    public static String setCookie(ResponseCookie cookie) {
        return cookie.toString();
    }

    public static String cookieHeader() {
        return HttpHeaders.SET_COOKIE;
    }

    public static UUID userId(Claims claims) {
        return UUID.fromString(claims.getSubject());
    }
}
