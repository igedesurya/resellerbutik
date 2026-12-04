package id.resellerbutik.repo;

import id.resellerbutik.domain.Payable;
import id.resellerbutik.domain.PayableStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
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

    @Query("select p from Payable p where p.status = :status "
            + "and (:boutiqueId is null or p.boutiqueId = :boutiqueId)")
    Page<Payable> pageByStatus(
            @Param("boutiqueId") UUID boutiqueId,
            @Param("status") PayableStatus status,
            Pageable pageable);

    /** Sum of payable amounts per boutique for one status. */
    @Query("select p.boutiqueId, coalesce(sum(p.amount), 0) from Payable p where p.status = :status "
            + "and (:boutiqueId is null or p.boutiqueId = :boutiqueId) group by p.boutiqueId")
    List<Object[]> sumByBoutique(@Param("boutiqueId") UUID boutiqueId, @Param("status") PayableStatus status);
}
