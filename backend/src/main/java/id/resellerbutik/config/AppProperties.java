package id.resellerbutik.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        Jwt jwt,
        Owner owner,
        Storage storage,
        String zone,
        Cors cors,
        Cookie cookie,
        Shop shop) {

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

    /**
     * Public shop details shown on the catalog. {@code whatsapp} is digits with country code
     * (6281234567890); {@code instagram} and {@code tiktok} are account names without the @.
     */
    public record Shop(String name, String whatsapp, String instagram, String tiktok) {
    }
}
