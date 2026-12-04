package id.resellerbutik.user;

import id.resellerbutik.domain.Role;
import java.util.UUID;

public final class UserDtos {

    private UserDtos() {
    }

    public record CreateUserRequest(String username, String password, String name) {
    }

    public record ActiveRequest(boolean active) {
    }

    public record ResetPasswordRequest(String password) {
    }

    public record UserView(UUID id, String username, String name, Role role, UUID boutiqueId, boolean active) {
    }
}
