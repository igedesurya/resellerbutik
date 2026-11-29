package id.resellerbutik.boutique;

import id.resellerbutik.common.ApiException;
import id.resellerbutik.common.Text;
import id.resellerbutik.domain.Boutique;
import id.resellerbutik.domain.SettlementType;
import id.resellerbutik.repo.BoutiqueRepository;
import id.resellerbutik.user.UserDtos;
import id.resellerbutik.user.UserService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BoutiqueService {

    private final BoutiqueRepository boutiques;
    private final UserService users;

    public BoutiqueService(BoutiqueRepository boutiques, UserService users) {
        this.boutiques = boutiques;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public List<BoutiqueDtos.BoutiqueView> list() {
        return boutiques.findAllByOrderByNameAsc().stream().map(BoutiqueService::toView).toList();
    }

    @Transactional
    public BoutiqueDtos.BoutiqueView create(BoutiqueDtos.UpsertRequest request) {
        Boutique boutique = new Boutique();
        boutique.setActive(true);
        apply(boutique, request, true);
        return toView(boutiques.save(boutique));
    }

    @Transactional
    public BoutiqueDtos.BoutiqueView update(UUID id, BoutiqueDtos.UpsertRequest request) {
        Boutique boutique = boutiques.findById(id).orElseThrow(() -> ApiException.notFound("Butik tidak ditemukan."));
        apply(boutique, request, false);
        return toView(boutique);
    }

    @Transactional
    public UserDtos.UserView createAccount(UUID id, UserDtos.CreateUserRequest request) {
        if (!boutiques.existsById(id)) {
            throw ApiException.notFound("Butik tidak ditemukan.");
        }
        return users.createBoutiqueUser(id, request);
    }

    private void apply(Boutique boutique, BoutiqueDtos.UpsertRequest request, boolean creating) {
        String name = Text.blankToNull(request.name());
        if (name == null || name.length() > 160) {
            throw ApiException.bad("Nama butik wajib diisi.");
        }
        if (request.settlementType() == null) {
            throw ApiException.bad("Cara hitung wajib dipilih.");
        }
        String phone = Text.blankToNull(request.phone());
        if (phone != null && phone.length() > 40) {
            throw ApiException.bad("Nomor telepon terlalu panjang.");
        }
        String notes = Text.blankToNull(request.notes());
        if (notes != null && notes.length() > 500) {
            throw ApiException.bad("Catatan terlalu panjang.");
        }
        boutique.setName(name);
        boutique.setPhone(phone);
        boutique.setNotes(notes);
        boutique.setSettlementType(request.settlementType());
        if (request.settlementType() == SettlementType.REVENUE_SPLIT) {
            if (request.sharePercent() == null) {
                throw ApiException.bad("Persen bagi hasil wajib diisi.");
            }
            BigDecimal percent = request.sharePercent().setScale(2, RoundingMode.HALF_UP);
            if (percent.signum() < 0 || percent.compareTo(new BigDecimal("100")) > 0) {
                throw ApiException.bad("Persen bagi hasil antara 0 dan 100.");
            }
            boutique.setSharePercent(percent);
        } else {
            boutique.setSharePercent(null);
        }
        if (!creating && request.active() != null) {
            boutique.setActive(request.active());
        }
    }

    public static BoutiqueDtos.BoutiqueView toView(Boutique boutique) {
        return new BoutiqueDtos.BoutiqueView(
                boutique.getId(),
                boutique.getName(),
                boutique.getPhone(),
                boutique.getSettlementType(),
                boutique.getSharePercent(),
                boutique.getNotes(),
                boutique.isActive());
    }
}
