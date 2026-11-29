package id.resellerbutik.common;

import id.resellerbutik.domain.Role;
import java.util.UUID;

public record AuthUser(UUID id, String username, String name, Role role, UUID boutiqueId) {

    public boolean staff() {
        return role == Role.OWNER || role == Role.STAFF;
    }
}
