package id.resellerbutik.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "payables")
public class Payable {

    @Id
    private UUID id;

    @Column(name = "boutique_id", nullable = false)
    private UUID boutiqueId;

    @Column(name = "item_id")
    private UUID itemId;

    @Column(name = "sale_id")
    private UUID saleId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PayableSource source;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PayableStatus status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "created_by")
    private UUID createdBy;
}
