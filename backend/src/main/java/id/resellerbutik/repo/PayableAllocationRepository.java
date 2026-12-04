package id.resellerbutik.repo;

import id.resellerbutik.domain.PayableAllocation;
import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PayableAllocationRepository extends JpaRepository<PayableAllocation, UUID> {

    @Query("select coalesce(sum(a.amount), 0) from PayableAllocation a where a.payableId = :payableId")
    BigDecimal sumByPayableId(@Param("payableId") UUID payableId);

    @Query("select coalesce(sum(a.amount), 0) from PayableAllocation a where a.paymentId = :paymentId")
    BigDecimal sumByPaymentId(@Param("paymentId") UUID paymentId);

    List<PayableAllocation> findByPaymentIdIn(Collection<UUID> paymentIds);

    /** Allocated amount per payable for a batch of payables. */
    @Query("select a.payableId, coalesce(sum(a.amount), 0) from PayableAllocation a "
            + "where a.payableId in :payableIds group by a.payableId")
    List<Object[]> sumByPayableIds(@Param("payableIds") Collection<UUID> payableIds);

    /** Allocated amount per boutique, counting only allocations to payables in the given status. */
    @Query("select p.boutiqueId, coalesce(sum(a.amount), 0) from PayableAllocation a, Payable p "
            + "where a.payableId = p.id and p.status = :status "
            + "and (:boutiqueId is null or p.boutiqueId = :boutiqueId) group by p.boutiqueId")
    List<Object[]> sumToPayablesByBoutique(
            @Param("boutiqueId") UUID boutiqueId,
            @Param("status") id.resellerbutik.domain.PayableStatus status);

    /** Allocated amount per boutique, by the payment side (used to compute unspent credit). */
    @Query("select pm.boutiqueId, coalesce(sum(a.amount), 0) from PayableAllocation a, Payment pm "
            + "where a.paymentId = pm.id "
            + "and (:boutiqueId is null or pm.boutiqueId = :boutiqueId) group by pm.boutiqueId")
    List<Object[]> sumFromPaymentsByBoutique(@Param("boutiqueId") UUID boutiqueId);

    @Modifying(flushAutomatically = true, clearAutomatically = false)
    @Query("delete from PayableAllocation a where a.payableId = :payableId")
    void deleteByPayableId(@Param("payableId") UUID payableId);
}
