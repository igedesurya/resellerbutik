package id.resellerbutik.boutique;

import id.resellerbutik.user.UserDtos;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/boutiques")
public class BoutiqueController {

    private final BoutiqueService boutiques;

    public BoutiqueController(BoutiqueService boutiques) {
        this.boutiques = boutiques;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('OWNER','STAFF')")
    public List<BoutiqueDtos.BoutiqueView> list() {
        return boutiques.list();
    }

    @PostMapping
    @PreAuthorize("hasRole('OWNER')")
    public BoutiqueDtos.BoutiqueView create(@RequestBody BoutiqueDtos.UpsertRequest request) {
        return boutiques.create(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public BoutiqueDtos.BoutiqueView update(@PathVariable UUID id, @RequestBody BoutiqueDtos.UpsertRequest request) {
        return boutiques.update(id, request);
    }

    @PostMapping("/{id}/users")
    @PreAuthorize("hasRole('OWNER')")
    public UserDtos.UserView createAccount(
            @PathVariable UUID id,
            @RequestBody UserDtos.CreateUserRequest request) {
        return boutiques.createAccount(id, request);
    }
}
