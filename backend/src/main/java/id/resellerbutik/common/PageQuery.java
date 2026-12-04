package id.resellerbutik.common;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/**
 * Shared list parameters for every paged endpoint: {@code ?q=&page=&size=}.
 * Bound straight from query params, so a controller only declares {@code PageQuery query}.
 *
 * <p>{@code page} is 0-based. {@code size} is clamped to 1..{@value #MAX_SIZE} so a client can
 * never ask for the whole table in one request.
 */
public record PageQuery(String q, Integer page, Integer size) {

    public static final int DEFAULT_SIZE = 24;
    public static final int MAX_SIZE = 100;

    public PageQuery {
        q = Text.blankToNull(q);
        if (q != null && q.length() > 100) {
            q = q.substring(0, 100);
        }
        page = page == null || page < 0 ? 0 : page;
        size = size == null || size < 1 ? DEFAULT_SIZE : Math.min(size, MAX_SIZE);
    }

    public static PageQuery first(int size) {
        return new PageQuery(null, 0, size);
    }

    public boolean hasSearch() {
        return q != null;
    }

    public Pageable pageable(Sort sort) {
        return PageRequest.of(page, size, sort);
    }

    public long offset() {
        return (long) page * size;
    }
}
