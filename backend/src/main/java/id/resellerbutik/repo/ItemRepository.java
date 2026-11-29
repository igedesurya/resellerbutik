package id.resellerbutik.repo;

import id.resellerbutik.domain.Item;
import id.resellerbutik.domain.ItemStatus;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ItemRepository extends JpaRepository<Item, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from Item i where i.id = :id")
    Optional<Item> lockById(@Param("id") UUID id);

    Optional<Item> findByPhotoId(UUID photoId);

    List<Item> findByBoutiqueIdOrderByReceivedAtDesc(UUID boutiqueId);

    List<Item> findByBoutiqueIdAndStatusOrderByReceivedAtDesc(UUID boutiqueId, ItemStatus status);

    List<Item> findByStatusOrderByReceivedAtDesc(ItemStatus status);

    List<Item> findAllByOrderByReceivedAtDesc();

    long countByStatus(ItemStatus status);

    long countByBoutiqueIdAndStatus(UUID boutiqueId, ItemStatus status);
}
