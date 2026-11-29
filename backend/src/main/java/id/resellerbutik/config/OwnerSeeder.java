package id.resellerbutik.config;

import id.resellerbutik.domain.Role;
import id.resellerbutik.domain.UserAccount;
import id.resellerbutik.repo.UserAccountRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class OwnerSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(OwnerSeeder.class);

    private final UserAccountRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties properties;

    public OwnerSeeder(
            UserAccountRepository users,
            PasswordEncoder passwordEncoder,
            AppProperties properties) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (users.existsByRole(Role.OWNER)) {
            return;
        }
        UserAccount owner = new UserAccount();
        owner.setUsername(properties.owner().username().trim());
        owner.setPasswordHash(passwordEncoder.encode(properties.owner().password()));
        owner.setName("Pemilik");
        owner.setRole(Role.OWNER);
        owner.setActive(true);
        users.save(owner);
        log.info("Created the first owner account {}", owner.getUsername());
    }
}
