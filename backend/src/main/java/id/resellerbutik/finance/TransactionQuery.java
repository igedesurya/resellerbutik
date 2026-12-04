package id.resellerbutik.finance;

import id.resellerbutik.common.PageQuery;
import id.resellerbutik.common.PageResponse;
import id.resellerbutik.common.Specs;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.stereotype.Repository;

/**
 * The money feed (sales, cancelled sales, expenses, payments) as one paged query.
 *
 * <p>The four sources are combined with UNION ALL inside Postgres; the date range is applied in
 * each branch (so each uses its own index), the search filter and ORDER BY/LIMIT/OFFSET on the
 * combined rows. Only one page of rows ever leaves the database.
 */
@Repository
class TransactionQuery {

    private static final String FEED = """
            select s.sold_at as at, 'SALE' as kind, 'Penjualan ' || i.name as label,
                   s.sold_price as amount, 'IN' as direction, b.name as boutique_name
              from sales s
              join items i on i.id = s.item_id
              join boutiques b on b.id = i.boutique_id
             where s.sold_at >= :start and s.sold_at < :end
            union all
            select s.voided_at, 'REFUND', 'Batal jual ' || i.name, s.sold_price, 'OUT', b.name
              from sales s
              join items i on i.id = s.item_id
              join boutiques b on b.id = i.boutique_id
             where s.voided = true and s.voided_at >= :start and s.voided_at < :end
            union all
            select e.spent_at, 'EXPENSE', 'Pengeluaran ' || e.category, e.amount, 'OUT', null
              from expenses e
             where e.spent_at >= :start and e.spent_at < :end
            union all
            select p.paid_at, 'PAYMENT', 'Bayar ' || b.name, p.amount, 'OUT', b.name
              from payments p
              join boutiques b on b.id = p.boutique_id
             where p.paid_at >= :start and p.paid_at < :end
            """;

    private static final String SEARCH =
            " where lower(t.label) like :q escape '\\' or lower(coalesce(t.boutique_name, '')) like :q escape '\\'";

    private final EntityManager em;

    TransactionQuery(EntityManager em) {
        this.em = em;
    }

    PageResponse<FinanceDtos.Tx> page(Instant start, Instant end, PageQuery query) {
        String pattern = Specs.likePattern(query.q());
        String where = pattern == null ? "" : SEARCH;

        Query count = em.createNativeQuery("select count(*) from (" + FEED + ") t" + where);
        bind(count, start, end, pattern);
        long total = ((Number) count.getSingleResult()).longValue();

        if (total == 0 || query.offset() >= total) {
            return PageResponse.of(List.of(), query, total);
        }

        Query rows = em.createNativeQuery("""
                select t.at, t.kind, t.label, t.amount, t.direction, t.boutique_name
                  from (%s) t%s
                 order by t.at desc, t.kind, t.label
                 limit :limit offset :offset
                """.formatted(FEED, where));
        bind(rows, start, end, pattern);
        rows.setParameter("limit", query.size());
        rows.setParameter("offset", query.offset());

        @SuppressWarnings("unchecked")
        List<Object[]> result = rows.getResultList();
        List<FinanceDtos.Tx> items = result.stream()
                .map(row -> new FinanceDtos.Tx(
                        toInstant(row[0]),
                        (String) row[1],
                        (String) row[2],
                        (BigDecimal) row[3],
                        (String) row[4],
                        (String) row[5]))
                .toList();
        return PageResponse.of(items, query, total);
    }

    private static void bind(Query query, Instant start, Instant end, String pattern) {
        query.setParameter("start", start);
        query.setParameter("end", end);
        if (pattern != null) {
            query.setParameter("q", pattern);
        }
    }

    private static Instant toInstant(Object value) {
        if (value instanceof Instant instant) {
            return instant;
        }
        if (value instanceof OffsetDateTime odt) {
            return odt.toInstant();
        }
        if (value instanceof Timestamp ts) {
            return ts.toInstant();
        }
        throw new IllegalStateException("Unexpected timestamp type: " + value.getClass());
    }
}
