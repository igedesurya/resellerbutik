package id.resellerbutik.repo;

import id.resellerbutik.domain.Payable;
import id.resellerbutik.domain.PayableStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PayableRepository extends JpaRepository<Payable, UUID> {

    Optional<Payable> findBySaleId(UUID saleId);

    @Query("""
            select p from Payable p
            where p.boutiqueId = :boutiqueId and p.status = :status
            order by p.createdAt asc, p.id asc
            """)
    List<Payable> findOpen(
            @Param("boutiqueId") UUID boutiqueId,
            @Param("status") PayableStatus status);

    List<Payable> findByStatusOrderByCreatedAtAsc(PayableStatus status);

    List<Payable> findByBoutiqueIdAndStatusOrderByCreatedAtAsc(UUID boutiqueId, PayableStatus status);
}
