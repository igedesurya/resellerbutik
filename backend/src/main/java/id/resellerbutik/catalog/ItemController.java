package id.resellerbutik.catalog;

import id.resellerbutik.common.AuthUser;
import id.resellerbutik.common.PageQuery;
import id.resellerbutik.common.PageResponse;
import id.resellerbutik.domain.ItemStatus;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/items")
public class ItemController {

    private final ItemService items;

    public ItemController(ItemService items) {
        this.items = items;
    }

    @GetMapping
    public PageResponse<ItemDtos.ItemResponse> list(
            @RequestParam(required = false) ItemStatus status,
            @RequestParam(required = false) UUID boutiqueId,
            PageQuery query,
            @AuthenticationPrincipal AuthUser user) {
        return items.list(status, boutiqueId, query, user);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('OWNER','STAFF')")
    public ItemDtos.ItemResponse create(
            @RequestParam String boutiqueId,
            @RequestParam(required = false) String name,
            @RequestParam String listPrice,
            @RequestParam(required = false) String costPrice,
            @RequestParam(required = false) String note,
            @RequestParam(value = "photo", required = false) MultipartFile photo,
            @AuthenticationPrincipal AuthUser user) {
        return items.create(boutiqueId, name, listPrice, costPrice, note, photo, user);
    }

    @PutMapping(value = "/{id}/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('OWNER','STAFF')")
    public ItemDtos.ItemResponse photo(
            @PathVariable UUID id,
            @RequestParam("photo") MultipartFile photo,
            @AuthenticationPrincipal AuthUser user) {
        return items.replacePhoto(id, photo, user);
    }

    @PostMapping("/{id}/sell")
    @PreAuthorize("hasAnyRole('OWNER','STAFF')")
    public ItemDtos.ItemResponse sell(
            @PathVariable UUID id,
            @RequestBody ItemDtos.SellRequest request,
            @AuthenticationPrincipal AuthUser user) {
        return items.sell(id, request.soldPrice(), request.soldAt(), user);
    }

    @PostMapping("/{id}/return")
    @PreAuthorize("hasAnyRole('OWNER','STAFF')")
    public ItemDtos.ItemResponse returnToBoutique(@PathVariable UUID id, @AuthenticationPrincipal AuthUser user) {
        return items.returnToBoutique(id, user);
    }

    @PostMapping(value = "/{id}/damage", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('OWNER','STAFF')")
    public ItemDtos.ItemResponse damage(
            @PathVariable UUID id,
            @RequestParam(required = false) String amount,
            @RequestParam(required = false) String note,
            @RequestParam(value = "photo", required = false) MultipartFile photo,
            @AuthenticationPrincipal AuthUser user) {
        return items.damage(id, amount, note, photo, user);
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('OWNER','STAFF')")
    public ItemDtos.ItemResponse cancel(
            @PathVariable UUID id,
            @RequestBody ItemDtos.CancelRequest request,
            @AuthenticationPrincipal AuthUser user) {
        return items.cancel(id, request.disposition(), user);
    }
}
