package id.resellerbutik.catalog;

import id.resellerbutik.common.ApiException;
import id.resellerbutik.common.AuthUser;
import id.resellerbutik.common.Money;
import id.resellerbutik.common.PageQuery;
import id.resellerbutik.common.PageResponse;
import id.resellerbutik.common.Specs;
import id.resellerbutik.common.Text;
import id.resellerbutik.domain.Boutique;
import id.resellerbutik.domain.Item;
import id.resellerbutik.domain.ItemStatus;
import id.resellerbutik.domain.PayableSource;
import id.resellerbutik.domain.Role;
import id.resellerbutik.domain.Sale;
import id.resellerbutik.domain.SettlementType;
import id.resellerbutik.domain.VoidDisposition;
import id.resellerbutik.finance.FinanceService;
import id.resellerbutik.photo.PhotoStorage;
import id.resellerbutik.repo.BoutiqueRepository;
import id.resellerbutik.repo.ItemRepository;
import id.resellerbutik.repo.SaleRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ItemService {

    private final ItemRepository items;
    private final BoutiqueRepository boutiques;
    private final SaleRepository sales;
    private final PhotoStorage photos;
    private final FinanceService finance;

    public ItemService(
            ItemRepository items,
            BoutiqueRepository boutiques,
            SaleRepository sales,
            PhotoStorage photos,
            FinanceService finance) {
        this.items = items;
        this.boutiques = boutiques;
        this.sales = sales;
        this.photos = photos;
        this.finance = finance;
    }

    private static final Sort NEWEST = Sort.by(Sort.Order.desc("receivedAt"), Sort.Order.desc("id"));

    /**
     * One page of items, filtered and searched in the database.
     * A boutique account is always scoped to its own items, whatever it passes as boutiqueId.
     */
    @Transactional(readOnly = true)
    public PageResponse<ItemDtos.ItemResponse> list(
            ItemStatus status, UUID boutiqueId, PageQuery query, AuthUser user) {
        UUID scope = user.role() == Role.BOUTIQUE ? user.boutiqueId() : boutiqueId;
        Specification<Item> where = Specification.allOf(
                Specs.equal("status", status),
                Specs.equal("boutiqueId", scope),
                Specs.anyOf(
                        Specs.contains(query.q(), "name"),
                        Specs.containsIn(query.q(), "boutiqueId", Boutique.class, "name")));
        return PageResponse.of(items.findAll(where, query.pageable(NEWEST)), this::map);
    }

    @Transactional
    public ItemDtos.ItemResponse create(
            String boutiqueIdRaw,
            String nameRaw,
            String listPriceRaw,
            String costPriceRaw,
            String noteRaw,
            MultipartFile photo,
            AuthUser user) {
        requireStaff(user);
        UUID boutiqueId = parseId(boutiqueIdRaw, "Butik wajib dipilih.");
        Boutique boutique = activeBoutique(boutiqueId);
        BigDecimal listPrice = Money.parseRequired(listPriceRaw, "Harga jual wajib diisi.");
        BigDecimal costPrice = Money.parseOptional(costPriceRaw, "Harga ke butik tidak valid.");
        if (boutique.getSettlementType() == SettlementType.FIXED_COST && costPrice == null) {
            throw ApiException.bad("Harga ke butik wajib diisi.");
        }
        String name = Text.orDefault(nameRaw, "Barang");
        if (name.length() > 160) {
            throw ApiException.bad("Nama barang terlalu panjang.");
        }
        String note = Text.blankToNull(noteRaw);
        if (note != null && note.length() > 500) {
            throw ApiException.bad("Catatan terlalu panjang.");
        }
        Item item = new Item();
        item.setBoutiqueId(boutique.getId());
        item.setName(name);
        if (photo != null && !photo.isEmpty()) {
            item.setPhotoId(photos.store(photo).getId());
        }
        item.setStatus(ItemStatus.IN_STOCK);
        item.setCostPrice(boutique.getSettlementType() == SettlementType.FIXED_COST ? costPrice : null);
        item.setListPrice(listPrice);
        item.setNote(note);
        item.setReceivedAt(Instant.now());
        item.setCreatedBy(user.id());
        items.save(item);
        return mapOne(item.getId());
    }

    @Transactional
    public ItemDtos.ItemResponse replacePhoto(UUID id, MultipartFile photo, AuthUser user) {
        requireStaff(user);
        Item item = lockVisible(id, user);
        item.setPhotoId(photos.store(photo).getId());
        return mapOne(item.getId());
    }

    @Transactional
    public ItemDtos.ItemResponse sell(UUID id, BigDecimal soldPrice, Instant soldAt, AuthUser user) {
        requireStaff(user);
        Item item = lockVisible(id, user);
        if (item.getStatus() != ItemStatus.IN_STOCK) {
            throw ApiException.bad("Barang ini tidak bisa dijual.");
        }
        BigDecimal price = Money.requirePositive(soldPrice, "Harga jual wajib diisi.");
        Boutique boutique = boutiques.findById(item.getBoutiqueId())
                .orElseThrow(() -> ApiException.notFound("Butik tidak ditemukan."));
        if (boutique.getSettlementType() == SettlementType.FIXED_COST
                && (item.getCostPrice() == null || item.getCostPrice().signum() <= 0)) {
            throw ApiException.bad("Harga ke butik wajib diisi.");
        }
        BigDecimal share = SettlementCalculator.share(
                boutique.getSettlementType(),
                boutique.getSharePercent(),
                item.getCostPrice(),
                price);
        Sale sale = new Sale();
        sale.setId(UUID.randomUUID());
        sale.setItemId(item.getId());
        sale.setSoldPrice(price);
        sale.setBoutiqueShareAmount(share);
        Instant now = Instant.now();
        if (soldAt != null && soldAt.isAfter(now.plusSeconds(300))) {
            throw ApiException.bad("Waktu laku tidak boleh di masa depan.");
        }
        sale.setSoldAt(soldAt == null ? now : soldAt);
        sale.setVoided(false);
        sale.setCreatedBy(user.id());
        sales.saveAndFlush(sale);
        item.setStatus(ItemStatus.SOLD);
        finance.accrue(boutique.getId(), item.getId(), sale.getId(), PayableSource.SALE, share, user.id());
        return mapOne(item.getId());
    }

    @Transactional
    public ItemDtos.ItemResponse returnToBoutique(UUID id, AuthUser user) {
        requireStaff(user);
        Item item = lockVisible(id, user);
        if (item.getStatus() != ItemStatus.IN_STOCK) {
            throw ApiException.bad("Hanya barang di stok yang bisa dikembalikan.");
        }
        item.setStatus(ItemStatus.RETURNED);
        return mapOne(item.getId());
    }

    @Transactional
    public ItemDtos.ItemResponse damage(
            UUID id,
            String amountRaw,
            String noteRaw,
            MultipartFile photo,
            AuthUser user) {
        requireStaff(user);
        Item item = lockVisible(id, user);
        if (item.getStatus() != ItemStatus.IN_STOCK) {
            throw ApiException.bad("Hanya barang di stok yang bisa ditandai rusak.");
        }
        BigDecimal amount = Money.parseOptional(amountRaw, "Nominal ganti rugi tidak valid.");
        if (amount == null) {
            amount = item.getCostPrice();
        }
        amount = Money.requirePositive(amount, "Nominal ganti rugi wajib diisi.");
        String note = Text.blankToNull(noteRaw);
        if (note != null && note.length() > 500) {
            throw ApiException.bad("Catatan terlalu panjang.");
        }
        item.setStatus(ItemStatus.DAMAGED);
        finance.recordDamage(item, amount, note, photo, user);
        return mapOne(item.getId());
    }

    @Transactional
    public ItemDtos.ItemResponse cancel(UUID id, String dispositionRaw, AuthUser user) {
        requireStaff(user);
        Item item = lockVisible(id, user);
        if (item.getStatus() != ItemStatus.SOLD) {
            throw ApiException.bad("Barang ini belum laku.");
        }
        VoidDisposition disposition;
        try {
            disposition = VoidDisposition.valueOf(dispositionRaw);
        } catch (IllegalArgumentException | NullPointerException ex) {
            throw ApiException.bad("Pilih barang kembali ke stok atau dikembalikan ke butik.");
        }
        Sale sale = sales.findByItemIdAndVoidedFalse(item.getId())
                .orElseThrow(() -> ApiException.bad("Penjualan tidak ditemukan."));
        finance.voidSale(sale.getId());
        sale.setVoided(true);
        sale.setVoidedAt(Instant.now());
        sale.setVoidDisposition(disposition);
        item.setStatus(disposition == VoidDisposition.RESTOCK ? ItemStatus.IN_STOCK : ItemStatus.RETURNED);
        return mapOne(item.getId());
    }

    private Item lockVisible(UUID id, AuthUser user) {
        Item item = items.lockById(id).orElseThrow(() -> ApiException.notFound("Barang tidak ditemukan."));
        if (user.role() == Role.BOUTIQUE && !item.getBoutiqueId().equals(user.boutiqueId())) {
            throw ApiException.notFound("Barang tidak ditemukan.");
        }
        return item;
    }

    private Boutique activeBoutique(UUID id) {
        Boutique boutique = boutiques.findById(id).orElseThrow(() -> ApiException.notFound("Butik tidak ditemukan."));
        if (!boutique.isActive()) {
            throw ApiException.bad("Butik ini sudah tidak aktif.");
        }
        return boutique;
    }

    private UUID parseId(String raw, String message) {
        String value = Text.blankToNull(raw);
        if (value == null) {
            throw ApiException.bad(message);
        }
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException ex) {
            throw ApiException.bad(message);
        }
    }

    private void requireStaff(AuthUser user) {
        if (!user.staff()) {
            throw ApiException.forbidden();
        }
    }

    private ItemDtos.ItemResponse mapOne(UUID id) {
        return map(List.of(items.findById(id).orElseThrow())).getFirst();
    }

    private List<ItemDtos.ItemResponse> map(List<Item> rows) {
        if (rows.isEmpty()) {
            return List.of();
        }
        Map<UUID, Boutique> boutiqueMap = boutiques.findAllById(rows.stream().map(Item::getBoutiqueId).distinct().toList())
                .stream()
                .collect(Collectors.toMap(Boutique::getId, Function.identity()));
        Map<UUID, Sale> saleMap = sales.findByItemIdInAndVoidedFalse(rows.stream().map(Item::getId).toList()).stream()
                .collect(Collectors.toMap(Sale::getItemId, Function.identity(), (left, right) -> left));
        return rows.stream().map(item -> {
            Boutique boutique = boutiqueMap.get(item.getBoutiqueId());
            Sale sale = saleMap.get(item.getId());
            return new ItemDtos.ItemResponse(
                    item.getId(),
                    item.getBoutiqueId(),
                    boutique == null ? "" : boutique.getName(),
                    item.getName(),
                    item.getPhotoId(),
                    item.getStatus().name(),
                    item.getCostPrice(),
                    item.getListPrice(),
                    item.getNote(),
                    item.getReceivedAt(),
                    sale == null ? null : sale.getSoldPrice(),
                    sale == null ? null : sale.getBoutiqueShareAmount(),
                    sale == null ? null : sale.getId());
        }).toList();
    }
}
