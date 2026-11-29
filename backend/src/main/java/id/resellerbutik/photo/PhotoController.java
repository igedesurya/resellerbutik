package id.resellerbutik.photo;

import id.resellerbutik.common.AuthUser;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PhotoController {

    private final PhotoStorage photos;

    public PhotoController(PhotoStorage photos) {
        this.photos = photos;
    }

    @GetMapping("/api/photos/{id}")
    public ResponseEntity<org.springframework.core.io.FileSystemResource> show(
            @PathVariable UUID id,
            @AuthenticationPrincipal AuthUser user) {
        PhotoStorage.Stored stored = photos.load(id, user);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(stored.contentType()))
                .cacheControl(CacheControl.noStore().cachePrivate())
                .header("Content-Disposition", "inline; filename=\"photo\"")
                .header("X-Content-Type-Options", "nosniff")
                .body(stored.resource());
    }
}
