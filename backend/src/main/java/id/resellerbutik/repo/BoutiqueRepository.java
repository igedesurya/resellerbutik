package id.resellerbutik.repo;

import id.resellerbutik.domain.Boutique;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BoutiqueRepository extends JpaRepository<Boutique, UUID> {

    List<Boutique> findAllByOrderByNameAsc();
}
