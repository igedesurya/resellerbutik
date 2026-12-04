package id.resellerbutik.repo;

import id.resellerbutik.domain.Payment;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentRepository extends JpaRepository<Payment, UUID> {

    @Query("""
            select p from Payment p
            where p.boutiqueId = :boutiqueId
            order by p.paidAt asc, p.id asc
            """)
    List<Payment> findForAllocation(@Param("boutiqueId") UUID boutiqueId);

    Page<Payment> findByBoutiqueId(UUID boutiqueId, Pageable pageable);

    /** Total paid per boutique: one grouped query instead of one per boutique. */
    @Query("select p.boutiqueId, coalesce(sum(p.amount), 0) from Payment p "
            + "where (:boutiqueId is null or p.boutiqueId = :boutiqueId) group by p.boutiqueId")
    List<Object[]> sumByBoutique(@Param("boutiqueId") UUID boutiqueId);

    @Query("select coalesce(sum(p.amount), 0) from Payment p where p.paidAt >= :start and p.paidAt < :end")
    BigDecimal sumPaid(@Param("start") Instant start, @Param("end") Instant end);

    @Query("select coalesce(sum(p.amount), 0) from Payment p")
    BigDecimal sumPaidAll();
}
