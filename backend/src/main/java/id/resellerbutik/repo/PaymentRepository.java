package id.resellerbutik.repo;

import id.resellerbutik.domain.Payment;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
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

    List<Payment> findByBoutiqueIdOrderByPaidAtDesc(UUID boutiqueId);

    List<Payment> findByPaidAtGreaterThanEqualAndPaidAtLessThanOrderByPaidAtDesc(Instant start, Instant end);

    @Query("select coalesce(sum(p.amount), 0) from Payment p where p.paidAt >= :start and p.paidAt < :end")
    BigDecimal sumPaid(@Param("start") Instant start, @Param("end") Instant end);

    @Query("select coalesce(sum(p.amount), 0) from Payment p")
    BigDecimal sumPaidAll();
}
