package id.resellerbutik.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public AuthDtos.AuthResponse login(
            @RequestBody AuthDtos.LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store");
        AuthService.Issued issued = authService.login(
                request.username(), request.password(), httpRequest.getRemoteAddr());
        response.addHeader(AuthService.cookieHeader(), authService.cookie(issued.refreshToken(), false).toString());
        return issued.body();
    }

    @PostMapping("/refresh")
    public AuthDtos.AuthResponse refresh(
            @CookieValue(name = AuthService.COOKIE, required = false) String token,
            HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store");
        AuthService.Issued issued = authService.refresh(token);
        response.addHeader(AuthService.cookieHeader(), authService.cookie(issued.refreshToken(), false).toString());
        return issued.body();
    }

    @PostMapping("/logout")
    public void logout(
            @CookieValue(name = AuthService.COOKIE, required = false) String token,
            HttpServletResponse response) {
        authService.logout(token);
        response.addHeader(AuthService.cookieHeader(), authService.cookie("", true).toString());
    }
}
