package id.resellerbutik.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import id.resellerbutik.domain.SettlementType;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class SettlementCalculatorTest {

    @Test
    void fixedCostUsesTheAgreedCost() {
        BigDecimal share = SettlementCalculator.share(
                SettlementType.FIXED_COST,
                null,
                new BigDecimal("100000"),
                new BigDecimal("150000"));
        assertThat(share).isEqualByComparingTo("100000.00");
    }

    @Test
    void revenueSplitUsesTheSoldPrice() {
        BigDecimal share = SettlementCalculator.share(
                SettlementType.REVENUE_SPLIT,
                new BigDecimal("70"),
                null,
                new BigDecimal("200000"));
        assertThat(share).isEqualByComparingTo("140000.00");
    }

    @Test
    void revenueSplitRoundsHalfUp() {
        BigDecimal share = SettlementCalculator.share(
                SettlementType.REVENUE_SPLIT,
                new BigDecimal("33.33"),
                null,
                new BigDecimal("10"));
        assertThat(share).isEqualByComparingTo("3.33");
    }
}
