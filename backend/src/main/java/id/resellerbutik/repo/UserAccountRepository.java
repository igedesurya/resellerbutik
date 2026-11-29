package id.resellerbutik.repo;

import id.resellerbutik.domain.UserAccount;
import id.resellerbutik.domain.Role;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserAccountRepository extends JpaRepository<UserAccount, UUID> {

    Optional<UserAccount> findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByRole(Role role);

    boolean existsByBoutiqueId(UUID boutiqueId);

    List<UserAccount> findAllByOrderByNameAsc();
}
