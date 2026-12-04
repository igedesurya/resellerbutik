package id.resellerbutik.common;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.data.jpa.domain.Specification;

/**
 * Small, generic WHERE builders on top of JPA Specifications.
 *
 * <p>Every helper returns {@code null} when its filter is absent, and
 * {@link Specification#allOf} skips nulls, so callers compose filters without if/else:
 *
 * <pre>{@code
 * Specification<Item> where = Specification.allOf(
 *         Specs.equal("status", status),
 *         Specs.equal("boutiqueId", scope),
 *         Specs.anyOf(
 *                 Specs.contains(query.q(), "name"),
 *                 Specs.containsIn(query.q(), "boutiqueId", Boutique.class, "name")));
 * }</pre>
 *
 * <p>Text search is a case-insensitive {@code lower(col) like '%q%'} with LIKE wildcards in the
 * user's text escaped. On Postgres the V2 migration adds trigram indexes on {@code lower(name)} so
 * these predicates use an index instead of a full scan.
 */
public final class Specs {

    private static final char ESCAPE = '\\';

    private Specs() {
    }

    public static <T> Specification<T> equal(String attribute, Object value) {
        if (value == null) {
            return null;
        }
        return (root, query, cb) -> cb.equal(root.get(attribute), value);
    }

    /** Matches when any of the attributes contains {@code q}. */
    public static <T> Specification<T> contains(String q, String... attributes) {
        String pattern = likePattern(q);
        if (pattern == null) {
            return null;
        }
        return (root, query, cb) -> {
            List<Predicate> any = new ArrayList<>();
            for (String attribute : attributes) {
                any.add(cb.like(cb.lower(root.get(attribute)), pattern, ESCAPE));
            }
            return cb.or(any.toArray(Predicate[]::new));
        };
    }

    /**
     * Matches rows whose foreign key points at a related row whose attribute contains {@code q}:
     * {@code fk in (select r.id from Related r where lower(r.attr) like :q)}.
     * Lets search reach a related table's text without mapping a JPA association.
     */
    public static <T, R> Specification<T> containsIn(
            String q, String foreignKey, Class<R> related, String relatedAttribute) {
        String pattern = likePattern(q);
        if (pattern == null) {
            return null;
        }
        return (root, query, cb) -> {
            Path<Object> fk = root.get(foreignKey);
            return fk.in(idsMatching(query, cb, fk.getJavaType(), related, relatedAttribute, pattern));
        };
    }

    /** {@code select r.id from Related r where lower(r.attr) like :pattern}, typed like the key. */
    private static <K, R> Subquery<K> idsMatching(
            CriteriaQuery<?> query,
            CriteriaBuilder cb,
            Class<K> keyType,
            Class<R> related,
            String attribute,
            String pattern) {
        Subquery<K> ids = query.subquery(keyType);
        Root<R> other = ids.from(related);
        ids.select(other.get("id"))
                .where(cb.like(cb.lower(other.get(attribute)), pattern, ESCAPE));
        return ids;
    }

    /** OR of the given specs, ignoring nulls; null when none are present. */
    @SafeVarargs
    public static <T> Specification<T> anyOf(Specification<T>... specs) {
        List<Specification<T>> present = new ArrayList<>();
        for (Specification<T> spec : specs) {
            if (spec != null) {
                present.add(spec);
            }
        }
        return present.isEmpty() ? null : Specification.anyOf(present);
    }

    /**
     * {@code %q%}, lower-cased, with {@code \ % _} escaped so user text is matched literally.
     * Null when {@code q} is blank.
     */
    public static String likePattern(String q) {
        String value = Text.blankToNull(q);
        if (value == null) {
            return null;
        }
        String escaped = value.toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return "%" + escaped + "%";
    }
}
