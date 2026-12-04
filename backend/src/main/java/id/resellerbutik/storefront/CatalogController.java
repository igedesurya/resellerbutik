package id.resellerbutik.storefront;

import id.resellerbutik.common.PageQuery;
import id.resellerbutik.common.PageResponse;
import id.resellerbutik.photo.PhotoStorage;
import java.time.Duration;
import java.util.UUID;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Read-only endpoints for customers. No login; see {@link CatalogService} for what is exposed. */
@RestController
@RequestMapping("/api/public")
public class CatalogController {

    private final CatalogService catalog;

    public CatalogController(CatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/items")
    public PageResponse<CatalogDtos.CatalogItem> items(PageQuery query) {
        return catalog.list(query);
    }

    @GetMapping("/shop")
    public CatalogDtos.Shop shop() {
        return catalog.shop();
    }

    @GetMapping("/photos/{id}")
    public ResponseEntity<FileSystemResource> photo(@PathVariable UUID id) {
        PhotoStorage.Stored stored = catalog.photo(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(stored.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(10)).cachePublic())
                .header("Content-Disposition", "inline; filename=\"photo\"")
                .header("X-Content-Type-Options", "nosniff")
                .body(stored.resource());
    }
}
