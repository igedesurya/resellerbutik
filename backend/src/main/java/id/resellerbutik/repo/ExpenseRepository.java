package id.resellerbutik.repo;

import id.resellerbutik.domain.Expense;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ExpenseRepository extends JpaRepository<Expense, UUID> {

    Optional<Expense> findByPhotoId(UUID photoId);

    List<Expense> findBySpentAtGreaterThanEqualAndSpentAtLessThanOrderBySpentAtDesc(Instant start, Instant end);

    @Query("select coalesce(sum(e.amount), 0) from Expense e where e.spentAt >= :start and e.spentAt < :end")
    BigDecimal sumSpent(@Param("start") Instant start, @Param("end") Instant end);

    @Query("select coalesce(sum(e.amount), 0) from Expense e")
    BigDecimal sumSpentAll();
}
