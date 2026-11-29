package id.resellerbutik.repo;

import id.resellerbutik.domain.DamageReport;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DamageReportRepository extends JpaRepository<DamageReport, UUID> {

    Optional<DamageReport> findByPhotoId(UUID photoId);

    @Query("select coalesce(sum(d.amount), 0) from DamageReport d where d.createdAt >= :start and d.createdAt < :end")
    BigDecimal sumDamage(@Param("start") Instant start, @Param("end") Instant end);
}
