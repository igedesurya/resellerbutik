package id.resellerbutik.user;

import id.resellerbutik.common.ApiException;
import id.resellerbutik.common.AuthUser;
import id.resellerbutik.common.PageQuery;
import id.resellerbutik.common.PageResponse;
import id.resellerbutik.common.Specs;
import id.resellerbutik.common.Text;
import id.resellerbutik.domain.Role;
import id.resellerbutik.domain.UserAccount;
import id.resellerbutik.repo.UserAccountRepository;
import java.util.Collection;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserAccountRepository users;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserAccountRepository users, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    private static final Sort BY_NAME = Sort.by(Sort.Order.asc("name"), Sort.Order.asc("id"));

    @Transactional(readOnly = true)
    public PageResponse<UserDtos.UserView> list(Role role, PageQuery query) {
        Specification<UserAccount> where = Specification.allOf(
                Specs.equal("role", role),
                Specs.contains(query.q(), "name", "username"));
        return PageResponse.of(
                users.findAll(where, query.pageable(BY_NAME)),
                rows -> rows.stream().map(UserService::toView).toList());
    }

    @Transactional(readOnly = true)
    public Map<UUID, UserAccount> accountsFor(Collection<UUID> boutiqueIds) {
        return users.findByBoutiqueIdIn(boutiqueIds).stream()
                .collect(Collectors.toMap(UserAccount::getBoutiqueId, Function.identity(), (a, b) -> a));
    }

    @Transactional
    public UserDtos.UserView createStaff(UserDtos.CreateUserRequest request) {
        return toView(create(request, Role.STAFF, null));
    }

    @Transactional
    public UserDtos.UserView createBoutiqueUser(UUID boutiqueId, UserDtos.CreateUserRequest request) {
        if (users.existsByBoutiqueId(boutiqueId)) {
            throw ApiException.bad("Butik ini sudah punya akun.");
        }
        return toView(create(request, Role.BOUTIQUE, boutiqueId));
    }

    @Transactional
    public UserDtos.UserView setActive(UUID id, boolean active, AuthUser actor) {
        if (actor.id().equals(id) && !active) {
            throw ApiException.bad("Tidak bisa menonaktifkan akun sendiri.");
        }
        UserAccount user = users.findById(id).orElseThrow(() -> ApiException.notFound("Pengguna tidak ditemukan."));
        if (user.getRole() == Role.OWNER) {
            throw ApiException.bad("Akun pemilik tidak bisa diubah di sini.");
        }
        user.setActive(active);
        return toView(user);
    }

    @Transactional
    public UserDtos.UserView resetPassword(UUID id, String password) {
        UserAccount user = users.findById(id).orElseThrow(() -> ApiException.notFound("Pengguna tidak ditemukan."));
        if (user.getRole() == Role.OWNER) {
            throw ApiException.bad("Akun pemilik tidak bisa diubah di sini.");
        }
        validatePassword(password, user.getUsername());
        user.setPasswordHash(passwordEncoder.encode(password));
        return toView(user);
    }

    public UserAccount create(UserDtos.CreateUserRequest request, Role role, UUID boutiqueId) {
        String username = normalizeUsername(request.username());
        if (users.existsByUsername(username)) {
            throw ApiException.bad("Nama pengguna sudah dipakai.");
        }
        validatePassword(request.password(), username);
        String name = Text.blankToNull(request.name());
        if (name == null || name.length() > 120) {
            throw ApiException.bad("Nama wajib diisi.");
        }
        UserAccount user = new UserAccount();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setName(name);
        user.setRole(role);
        user.setBoutiqueId(boutiqueId);
        user.setActive(true);
        return users.save(user);
    }

    private void validatePassword(String password, String username) {
        if (password == null || password.length() < 8 || password.length() > 200) {
            throw ApiException.bad("Kata sandi 8 sampai 200 karakter.");
        }
        if (password.equalsIgnoreCase(username)) {
            throw ApiException.bad("Kata sandi tidak boleh sama dengan nama pengguna.");
        }
    }

    private String normalizeUsername(String raw) {
        String username = Text.blankToNull(raw);
        if (username == null || !username.matches("[a-zA-Z0-9._-]{3,80}")) {
            throw ApiException.bad("Nama pengguna 3-80 karakter: huruf, angka, titik, atau garis.");
        }
        return username;
    }

    static UserDtos.UserView toView(UserAccount user) {
        return new UserDtos.UserView(
                user.getId(),
                user.getUsername(),
                user.getName(),
                user.getRole(),
                user.getBoutiqueId(),
                user.isActive());
    }
}
