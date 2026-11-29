package id.resellerbutik.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        Jwt jwt,
        Owner owner,
        Storage storage,
        String zone,
        Cors cors,
        Cookie cookie) {

    public record Jwt(String secret, int accessMinutes, int refreshDays) {
    }

    public record Owner(String username, String password) {
    }

    public record Storage(String dir) {
    }

    public record Cors(String origins) {
    }

    public record Cookie(boolean secure) {
    }
}
