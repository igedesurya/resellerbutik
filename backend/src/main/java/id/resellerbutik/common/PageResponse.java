package id.resellerbutik.common;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

/**
 * The one JSON shape every paged endpoint returns, so the frontend uses a single list helper.
 */
public record PageResponse<T>(
        List<T> items,
        int page,
        int size,
        long totalItems,
        int totalPages,
        boolean hasNext) {

    /**
     * Maps a whole page at once, so the mapper can batch-load related rows (no N+1).
     */
    public static <E, T> PageResponse<T> of(Page<E> page, Function<List<E>, List<T>> mapper) {
        return new PageResponse<>(
                mapper.apply(page.getContent()),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.hasNext());
    }

    public static <T> PageResponse<T> of(List<T> items, PageQuery query, long totalItems) {
        int totalPages = (int) ((totalItems + query.size() - 1) / query.size());
        return new PageResponse<>(
                items,
                query.page(),
                query.size(),
                totalItems,
                totalPages,
                query.page() + 1 < totalPages);
    }
}
