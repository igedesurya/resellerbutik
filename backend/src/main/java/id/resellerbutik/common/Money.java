package id.resellerbutik.common;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class Money {

    public static final BigDecimal ZERO = new BigDecimal("0.00");
    private static final BigDecimal MAX = new BigDecimal("1000000000.00");

    private Money() {
    }

    public static BigDecimal scale(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal requirePositive(BigDecimal value, String message) {
        if (value == null) {
            throw ApiException.bad(message);
        }
        if (value.scale() > 2) {
            // "150.000" typed the Indonesian way would otherwise be read as Rp150.
            throw ApiException.bad("Nominal tidak valid. Tulis tanpa titik, contoh 150000.");
        }
        BigDecimal scaled = scale(value);
        if (scaled.signum() <= 0) {
            throw ApiException.bad(message);
        }
        if (scaled.compareTo(MAX) > 0) {
            throw ApiException.bad("Nominal terlalu besar.");
        }
        return scaled;
    }

    public static BigDecimal parseRequired(String raw, String message) {
        String value = Text.blankToNull(raw);
        if (value == null) {
            throw ApiException.bad(message);
        }
        return parse(value, message);
    }

    public static BigDecimal parseOptional(String raw, String message) {
        String value = Text.blankToNull(raw);
        if (value == null) {
            return null;
        }
        return parse(value, message);
    }

    private static BigDecimal parse(String raw, String message) {
        try {
            return requirePositive(new BigDecimal(raw), message);
        } catch (NumberFormatException ex) {
            throw ApiException.bad(message);
        }
    }

    public static BigDecimal nz(BigDecimal value) {
        return value == null ? ZERO : value;
    }
}
