package id.resellerbutik.repo;

import id.resellerbutik.domain.Boutique;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface BoutiqueRepository extends JpaRepository<Boutique, UUID>, JpaSpecificationExecutor<Boutique> {

    List<Boutique> findAllByOrderByNameAsc();

    List<Boutique> findByActiveTrueOrderByNameAsc();
}
