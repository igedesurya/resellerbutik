package id.resellerbutik.catalog;

import id.resellerbutik.domain.SettlementType;
import java.math.BigDecimal;
import java.math.RoundingMode;

public final class SettlementCalculator {

    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private SettlementCalculator() {
    }

    public static BigDecimal share(
            SettlementType type,
            BigDecimal sharePercent,
            BigDecimal costPrice,
            BigDecimal soldPrice) {
        if (type == SettlementType.FIXED_COST) {
            if (costPrice == null) {
                throw new IllegalArgumentException("cost");
            }
            return costPrice.setScale(2, RoundingMode.HALF_UP);
        }
        return soldPrice.multiply(sharePercent).divide(HUNDRED, 2, RoundingMode.HALF_UP);
    }
}
