package id.resellerbutik.repo;

import id.resellerbutik.domain.Sale;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SaleRepository extends JpaRepository<Sale, UUID> {

    Optional<Sale> findByItemIdAndVoidedFalse(UUID itemId);

    List<Sale> findByItemIdInAndVoidedFalse(Collection<UUID> itemIds);

    List<Sale> findBySoldAtGreaterThanEqualAndSoldAtLessThanOrderBySoldAtDesc(Instant start, Instant end);

    List<Sale> findByVoidedTrueAndVoidedAtGreaterThanEqualAndVoidedAtLessThanOrderByVoidedAtDesc(Instant start, Instant end);

    @Query("select coalesce(sum(s.soldPrice), 0) from Sale s where s.soldAt >= :start and s.soldAt < :end")
    BigDecimal sumSold(@Param("start") Instant start, @Param("end") Instant end);

    @Query("select coalesce(sum(s.soldPrice), 0) from Sale s where s.voided = true and s.voidedAt >= :start and s.voidedAt < :end")
    BigDecimal sumRefunded(@Param("start") Instant start, @Param("end") Instant end);

    @Query("select coalesce(sum(s.boutiqueShareAmount), 0) from Sale s where s.soldAt >= :start and s.soldAt < :end")
    BigDecimal sumShareAccrued(@Param("start") Instant start, @Param("end") Instant end);

    @Query("select coalesce(sum(s.boutiqueShareAmount), 0) from Sale s where s.voided = true and s.voidedAt >= :start and s.voidedAt < :end")
    BigDecimal sumShareReversed(@Param("start") Instant start, @Param("end") Instant end);

    @Query("select coalesce(sum(s.soldPrice), 0) from Sale s")
    BigDecimal sumSoldAll();

    @Query("select coalesce(sum(s.soldPrice), 0) from Sale s where s.voided = true")
    BigDecimal sumRefundedAll();
}
