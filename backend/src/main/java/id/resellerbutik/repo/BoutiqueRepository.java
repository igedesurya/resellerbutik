package id.resellerbutik.repo;

import id.resellerbutik.domain.Boutique;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BoutiqueRepository extends JpaRepository<Boutique, UUID>, JpaSpecificationExecutor<Boutique> {

    List<Boutique> findAllByOrderByNameAsc();

    List<Boutique> findByActiveTrueOrderByNameAsc();

    /** Serialises money movements per boutique, so two payments or sales cannot allocate the same balance twice. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Boutique b where b.id = :id")
    Optional<Boutique> lockById(@Param("id") UUID id);
}
