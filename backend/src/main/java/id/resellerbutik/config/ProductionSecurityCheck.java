package id.resellerbutik.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

@Component
public class ProductionSecurityCheck implements ApplicationRunner {

    static final String DEV_SECRET = "dev-only-change-this-secret-key-32b!!";

    private final Environment environment;
    private final AppProperties properties;

    public ProductionSecurityCheck(Environment environment, AppProperties properties) {
        this.environment = environment;
        this.properties = properties;
    }

    @Override
    public void run(ApplicationArguments args) {
        boolean production = false;
        for (String profile : environment.getActiveProfiles()) {
            if ("prod".equals(profile)) {
                production = true;
                break;
            }
        }
        if (!production) {
            return;
        }
        if (properties.jwt().secret() == null
                || properties.jwt().secret().length() < 32
                || DEV_SECRET.equals(properties.jwt().secret())) {
            throw new IllegalStateException("Set a unique JWT_SECRET of at least 32 bytes before production.");
        }
        if (properties.owner().password() == null
                || properties.owner().password().length() < 12
                || "owner123".equals(properties.owner().password())) {
            throw new IllegalStateException("Set APP_OWNER_PASSWORD to at least 12 characters before production.");
        }
        if (!properties.cookie().secure()) {
            throw new IllegalStateException("Refresh cookies must be Secure in production.");
        }
        if (properties.cors().origins() == null || properties.cors().origins().isBlank()
                || properties.cors().origins().contains("*")) {
            throw new IllegalStateException("Set CORS_ORIGINS to the real site address. Wildcards are not allowed.");
        }
    }
}
