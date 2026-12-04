package id.resellerbutik.boutique;

import id.resellerbutik.domain.SettlementType;
import java.math.BigDecimal;
import java.util.UUID;

public final class BoutiqueDtos {

    private BoutiqueDtos() {
    }

    public record UpsertRequest(
            String name,
            String phone,
            SettlementType settlementType,
            BigDecimal sharePercent,
            String notes,
            Boolean active) {
    }

    public record BoutiqueView(
            UUID id,
            String name,
            String phone,
            SettlementType settlementType,
            BigDecimal sharePercent,
            String notes,
            boolean active,
            Account account) {
    }

    /** The boutique's login, if one was made. */
    public record Account(UUID userId, String username, boolean active) {
    }

    /** Light row for dropdowns: only active boutiques, no paging needed. */
    public record Option(UUID id, String name, SettlementType settlementType) {
    }
}
