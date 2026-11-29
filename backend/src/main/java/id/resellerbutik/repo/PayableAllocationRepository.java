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

    @Modifying(flushAutomatically = true, clearAutomatically = false)
    @Query("delete from PayableAllocation a where a.payableId = :payableId")
    void deleteByPayableId(@Param("payableId") UUID payableId);
}
