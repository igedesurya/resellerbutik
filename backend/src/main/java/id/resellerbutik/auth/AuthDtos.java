package id.resellerbutik.auth;

import id.resellerbutik.domain.Role;
import java.util.UUID;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record LoginRequest(String username, String password) {
    }

    public record UserResponse(
            UUID id,
            String username,
            String name,
            Role role,
            UUID boutiqueId,
            boolean active) {
    }

    public record AuthResponse(String accessToken, long expiresIn, UserResponse user) {
    }
}
