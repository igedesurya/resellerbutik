package id.resellerbutik.user;

import id.resellerbutik.common.AuthUser;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService users;

    public UserController(UserService users) {
        this.users = users;
    }

    @GetMapping
    @PreAuthorize("hasRole('OWNER')")
    public List<UserDtos.UserView> list() {
        return users.list();
    }

    @PostMapping
    @PreAuthorize("hasRole('OWNER')")
    public UserDtos.UserView create(@RequestBody UserDtos.CreateUserRequest request) {
        return users.createStaff(request);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public UserDtos.UserView active(
            @PathVariable UUID id,
            @RequestBody UserDtos.ActiveRequest request,
            @AuthenticationPrincipal AuthUser actor) {
        return users.setActive(id, request.active(), actor);
    }

    @PatchMapping("/{id}/password")
    @PreAuthorize("hasRole('OWNER')")
    public UserDtos.UserView resetPassword(
            @PathVariable UUID id,
            @RequestBody UserDtos.ResetPasswordRequest request) {
        return users.resetPassword(id, request.password());
    }
}
