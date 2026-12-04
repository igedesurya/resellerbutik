package id.resellerbutik.storefront;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * What a customer may see. Deliberately small: no boutique, cost, share, notes or dates, so the
 * public catalog can never leak who consigned an item or what the shop pays for it.
 */
public final class CatalogDtos {

    private CatalogDtos() {
    }

    public record CatalogItem(UUID id, String name, BigDecimal price, UUID photoId) {
    }

    public record Shop(String name, String whatsapp, String instagram, String tiktok, String shopee) {
    }
}
