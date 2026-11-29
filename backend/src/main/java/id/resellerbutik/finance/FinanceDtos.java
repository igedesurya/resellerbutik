package id.resellerbutik.finance;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public final class FinanceDtos {

    private FinanceDtos() {
    }

    public record PayRequest(UUID boutiqueId, BigDecimal amount, String note, LocalDate paidOn) {
    }

    public record Summary(
            LocalDate from,
            LocalDate to,
            BigDecimal salesIn,
            BigDecimal refundsOut,
            BigDecimal boutiqueShare,
            BigDecimal damageCost,
            BigDecimal expensesOut,
            BigDecimal paymentsOut,
            BigDecimal cashIn,
            BigDecimal cashOut,
            BigDecimal profit,
            BigDecimal cashBalance,
            BigDecimal totalDebt,
            long itemsInStock) {
    }

    public record Tx(
            Instant at,
            String kind,
            String label,
            BigDecimal amount,
            String direction,
            String boutiqueName) {
    }

    public record Debt(UUID boutiqueId, String name, BigDecimal debt, BigDecimal credit) {
    }

    public record PayableView(
            UUID id,
            UUID boutiqueId,
            String boutiqueName,
            UUID itemId,
            String itemName,
            String source,
            BigDecimal amount,
            BigDecimal remaining,
            String status,
            Instant createdAt) {
    }

    public record PaymentView(
            UUID id,
            UUID boutiqueId,
            String boutiqueName,
            BigDecimal amount,
            Instant paidAt,
            String note) {
    }

    public record PortalSummary(
            String boutiqueName,
            BigDecimal debt,
            BigDecimal credit,
            long inStock,
            long sold,
            long returned,
            long damaged) {
    }
}
