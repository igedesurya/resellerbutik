package id.resellerbutik.catalog;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class ItemDtos {

    private ItemDtos() {
    }

    public record SellRequest(BigDecimal soldPrice, Instant soldAt) {
    }

    public record CancelRequest(String disposition) {
    }

    public record ItemResponse(
            UUID id,
            UUID boutiqueId,
            String boutiqueName,
            String name,
            UUID photoId,
            String status,
            BigDecimal costPrice,
            BigDecimal listPrice,
            String note,
            Instant receivedAt,
            BigDecimal soldPrice,
            BigDecimal boutiqueShare,
            UUID saleId) {
    }
}
