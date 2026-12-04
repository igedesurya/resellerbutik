package id.resellerbutik.photo;

import id.resellerbutik.common.ApiException;
import id.resellerbutik.common.AuthUser;
import id.resellerbutik.config.AppProperties;
import id.resellerbutik.domain.DamageReport;
import id.resellerbutik.domain.Expense;
import id.resellerbutik.domain.Item;
import id.resellerbutik.domain.Photo;
import id.resellerbutik.domain.Role;
import id.resellerbutik.repo.DamageReportRepository;
import id.resellerbutik.repo.ExpenseRepository;
import id.resellerbutik.repo.ItemRepository;
import id.resellerbutik.repo.PhotoRepository;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import org.springframework.core.io.FileSystemResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class PhotoStorage {

    private final PhotoRepository photos;
    private final ItemRepository items;
    private final DamageReportRepository damages;
    private final ExpenseRepository expenses;
    private final Path directory;

    public PhotoStorage(
            PhotoRepository photos,
            ItemRepository items,
            DamageReportRepository damages,
            ExpenseRepository expenses,
            AppProperties properties) {
        this.photos = photos;
        this.items = items;
        this.damages = damages;
        this.expenses = expenses;
        this.directory = Path.of(properties.storage().dir()).toAbsolutePath().normalize();
    }

    public Photo store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.bad("Foto wajib diisi.");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw ApiException.bad("Foto tidak bisa dibaca.");
        }
        String contentType = sniff(bytes);
        String name = UUID.randomUUID() + extension(contentType);
        try {
            Files.createDirectories(directory);
            Files.write(directory.resolve(name), bytes);
        } catch (IOException ex) {
            throw new ApiException(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR, "Foto gagal disimpan.");
        }
        Photo photo = new Photo();
        photo.setStorageName(name);
        photo.setContentType(contentType);
        return photos.save(photo);
    }

    public Stored load(UUID id, AuthUser user) {
        assertVisible(id, user);
        return file(id);
    }

    /** The stored file for a photo, with no access check: callers decide who may see it. */
    public Stored file(UUID id) {
        Photo photo = photos.findById(id).orElseThrow(() -> ApiException.notFound("Foto tidak ditemukan."));
        if (photo.getStorageName() == null
                || !photo.getStorageName().matches("[0-9a-fA-F-]{36}\\.(jpg|png|webp)")) {
            throw ApiException.notFound("Foto tidak ditemukan.");
        }
        Path path = directory.resolve(photo.getStorageName()).normalize();
        if (!path.startsWith(directory) || !Files.exists(path)) {
            throw ApiException.notFound("Foto tidak ditemukan.");
        }
        return new Stored(photo.getContentType(), new FileSystemResource(path));
    }

    private void assertVisible(UUID photoId, AuthUser user) {
        Item item = items.findByPhotoId(photoId).orElse(null);
        if (item != null) {
            assertItemVisible(item, user);
            return;
        }
        DamageReport damage = damages.findByPhotoId(photoId).orElse(null);
        if (damage != null) {
            Item damagedItem = items.findById(damage.getItemId())
                    .orElseThrow(() -> ApiException.notFound("Foto tidak ditemukan."));
            assertItemVisible(damagedItem, user);
            return;
        }
        Expense expense = expenses.findByPhotoId(photoId).orElse(null);
        if (expense != null) {
            if (user.role() == Role.BOUTIQUE) {
                throw ApiException.notFound("Foto tidak ditemukan.");
            }
            return;
        }
        throw ApiException.notFound("Foto tidak ditemukan.");
    }

    private void assertItemVisible(Item item, AuthUser user) {
        if (user.role() == Role.BOUTIQUE && !item.getBoutiqueId().equals(user.boutiqueId())) {
            throw ApiException.notFound("Foto tidak ditemukan.");
        }
    }

    private String sniff(byte[] bytes) {
        if (bytes.length > 5 * 1024 * 1024) {
            throw ApiException.bad("Foto maksimal 5 MB.");
        }
        if (bytes.length >= 12 && isHeic(bytes)) {
            throw ApiException.bad("Format HEIC belum didukung. Simpan foto sebagai JPG.");
        }
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (bytes.length >= 4
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47) {
            return "image/png";
        }
        if (bytes.length >= 12
                && bytes[0] == 'R'
                && bytes[1] == 'I'
                && bytes[2] == 'F'
                && bytes[3] == 'F'
                && bytes[8] == 'W'
                && bytes[9] == 'E'
                && bytes[10] == 'B'
                && bytes[11] == 'P') {
            return "image/webp";
        }
        throw ApiException.bad("File harus berupa foto JPG, PNG, atau WebP.");
    }

    private boolean isHeic(byte[] bytes) {
        String brand = new String(bytes, 4, 8, StandardCharsets.ISO_8859_1).toLowerCase();
        return brand.contains("heic") || brand.contains("heif") || brand.contains("mif1");
    }

    private String extension(String contentType) {
        return switch (contentType) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
    }

    public record Stored(String contentType, FileSystemResource resource) {
    }
}
