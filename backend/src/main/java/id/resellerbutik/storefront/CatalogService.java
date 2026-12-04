package id.resellerbutik.storefront;

import id.resellerbutik.common.ApiException;
import id.resellerbutik.common.PageQuery;
import id.resellerbutik.common.PageResponse;
import id.resellerbutik.common.Specs;
import id.resellerbutik.config.AppProperties;
import id.resellerbutik.domain.Boutique;
import id.resellerbutik.domain.Item;
import id.resellerbutik.domain.ItemStatus;
import id.resellerbutik.photo.PhotoStorage;
import id.resellerbutik.repo.BoutiqueRepository;
import id.resellerbutik.repo.ItemRepository;
import jakarta.persistence.criteria.Subquery;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The public shop window: items that are on the rack right now, have a photo, and belong to an
 * active boutique. Everything else (sold, returned, damaged, hidden boutiques) is simply absent.
 */
@Service
public class CatalogService {

    /** Customers browse in small pages; the staff limit of 100 is not needed here. */
    static final int MAX_PAGE = 48;

    private static final Sort NEWEST = Sort.by(Sort.Order.desc("receivedAt"), Sort.Order.desc("id"));

    private final ItemRepository items;
    private final BoutiqueRepository boutiques;
    private final PhotoStorage photos;
    private final AppProperties properties;

    public CatalogService(
            ItemRepository items, BoutiqueRepository boutiques, PhotoStorage photos, AppProperties properties) {
        this.items = items;
        this.boutiques = boutiques;
        this.photos = photos;
        this.properties = properties;
    }

    @Transactional(readOnly = true)
    public PageResponse<CatalogDtos.CatalogItem> list(PageQuery query) {
        PageQuery bounded = new PageQuery(query.q(), query.page(), Math.min(query.size(), MAX_PAGE));
        Specification<Item> where = Specification.allOf(onShelf(), Specs.contains(bounded.q(), "name"));
        return PageResponse.of(items.findAll(where, bounded.pageable(NEWEST)), rows -> rows.stream()
                .map(item -> new CatalogDtos.CatalogItem(
                        item.getId(), item.getName(), item.getListPrice(), item.getPhotoId()))
                .toList());
    }

    /** Serves a photo only while its item is in the public catalog. */
    @Transactional(readOnly = true)
    public PhotoStorage.Stored photo(UUID photoId) {
        Item item = items.findByPhotoId(photoId).orElse(null);
        if (item == null || item.getStatus() != ItemStatus.IN_STOCK) {
            throw ApiException.notFound("Foto tidak ditemukan.");
        }
        Boutique boutique = boutiques.findById(item.getBoutiqueId()).orElse(null);
        if (boutique == null || !boutique.isActive()) {
            throw ApiException.notFound("Foto tidak ditemukan.");
        }
        return photos.file(photoId);
    }

    public CatalogDtos.Shop shop() {
        AppProperties.Shop shop = properties.shop();
        if (shop == null) {
            return new CatalogDtos.Shop("Butik", null, null, null, null);
        }
        String name = shop.name() == null || shop.name().isBlank() ? "Butik" : shop.name().trim();
        return new CatalogDtos.Shop(
                name,
                clean(shop.whatsapp(), "\\D"),
                clean(shop.instagram(), "[^A-Za-z0-9._]"),
                clean(shop.tiktok(), "[^A-Za-z0-9._]"),
                clean(shop.shopee(), "[^A-Za-z0-9._]"));
    }

    /** Keeps only the characters a phone number or account name may have; null when nothing is left. */
    private static String clean(String value, String disallowed) {
        if (value == null) {
            return null;
        }
        String kept = value.trim().replaceFirst("^@", "").replaceAll(disallowed, "");
        return kept.isEmpty() ? null : kept;
    }

    private static Specification<Item> onShelf() {
        return (root, query, cb) -> {
            Subquery<UUID> active = query.subquery(UUID.class);
            var boutique = active.from(Boutique.class);
            active.select(boutique.get("id")).where(cb.isTrue(boutique.get("active")));
            return cb.and(
                    cb.equal(root.get("status"), ItemStatus.IN_STOCK),
                    cb.isNotNull(root.get("photoId")),
                    root.get("boutiqueId").in(active));
        };
    }
}
