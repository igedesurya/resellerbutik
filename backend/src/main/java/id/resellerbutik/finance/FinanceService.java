package id.resellerbutik.finance;

import id.resellerbutik.common.ApiException;
import id.resellerbutik.common.AuthUser;
import id.resellerbutik.common.Money;
import id.resellerbutik.common.Text;
import id.resellerbutik.config.AppProperties;
import id.resellerbutik.domain.Boutique;
import id.resellerbutik.domain.DamageReport;
import id.resellerbutik.domain.Expense;
import id.resellerbutik.domain.Item;
import id.resellerbutik.domain.ItemStatus;
import id.resellerbutik.domain.Payable;
import id.resellerbutik.domain.PayableAllocation;
import id.resellerbutik.domain.PayableSource;
import id.resellerbutik.domain.PayableStatus;
import id.resellerbutik.domain.Payment;
import id.resellerbutik.domain.Role;
import id.resellerbutik.domain.Sale;
import id.resellerbutik.photo.PhotoStorage;
import id.resellerbutik.repo.BoutiqueRepository;
import id.resellerbutik.repo.DamageReportRepository;
import id.resellerbutik.repo.ExpenseRepository;
import id.resellerbutik.repo.ItemRepository;
import id.resellerbutik.repo.PayableAllocationRepository;
import id.resellerbutik.repo.PayableRepository;
import id.resellerbutik.repo.PaymentRepository;
import id.resellerbutik.repo.SaleRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FinanceService {

    private final PayableRepository payables;
    private final PayableAllocationRepository allocations;
    private final PaymentRepository payments;
    private final ExpenseRepository expenses;
    private final DamageReportRepository damages;
    private final SaleRepository sales;
    private final ItemRepository items;
    private final BoutiqueRepository boutiques;
    private final PhotoStorage photos;
    private final ZoneId zone;

    public FinanceService(
            PayableRepository payables,
            PayableAllocationRepository allocations,
            PaymentRepository payments,
            ExpenseRepository expenses,
            DamageReportRepository damages,
            SaleRepository sales,
            ItemRepository items,
            BoutiqueRepository boutiques,
            PhotoStorage photos,
            AppProperties properties) {
        this.payables = payables;
        this.allocations = allocations;
        this.payments = payments;
        this.expenses = expenses;
        this.damages = damages;
        this.sales = sales;
        this.items = items;
        this.boutiques = boutiques;
        this.photos = photos;
        this.zone = ZoneId.of(properties.zone());
    }

    @Transactional
    public Payable accrue(
            UUID boutiqueId,
            UUID itemId,
            UUID saleId,
            PayableSource source,
            BigDecimal amount,
            UUID actorId) {
        BigDecimal value = Money.scale(amount);
        if (value.signum() <= 0) {
            return null;
        }
        Payable payable = new Payable();
        payable.setId(UUID.randomUUID());
        payable.setBoutiqueId(boutiqueId);
        payable.setItemId(itemId);
        payable.setSaleId(saleId);
        payable.setSource(source);
        payable.setAmount(value);
        payable.setStatus(PayableStatus.OPEN);
        payable.setCreatedAt(Instant.now());
        payable.setCreatedBy(actorId);
        payables.save(payable);
        consumeCredit(payable);
        return payable;
    }

    @Transactional
    public void voidSale(UUID saleId) {
        Payable payable = payables.findBySaleId(saleId).orElse(null);
        if (payable == null || payable.getStatus() == PayableStatus.VOID) {
            return;
        }
        allocations.deleteByPayableId(payable.getId());
        payable.setStatus(PayableStatus.VOID);
        payables.save(payable);
    }

    @Transactional
    public FinanceDtos.PaymentView pay(FinanceDtos.PayRequest request, AuthUser actor) {
        if (request.boutiqueId() == null) {
            throw ApiException.bad("Butik wajib dipilih.");
        }
        Boutique boutique = boutiques.findById(request.boutiqueId())
                .orElseThrow(() -> ApiException.notFound("Butik tidak ditemukan."));
        BigDecimal amount = Money.requirePositive(request.amount(), "Nominal bayar wajib diisi.");
        String note = Text.blankToNull(request.note());
        if (note != null && note.length() > 500) {
            throw ApiException.bad("Catatan terlalu panjang.");
        }
        Payment payment = new Payment();
        payment.setId(UUID.randomUUID());
        payment.setBoutiqueId(boutique.getId());
        payment.setAmount(amount);
        payment.setPaidAt(onDate(request.paidOn()));
        payment.setNote(note);
        payment.setCreatedBy(actor.id());
        payments.save(payment);
        allocate(payment);
        return toPayment(payment, boutique.getName());
    }

    @Transactional
    public UUID addExpense(
            String amountRaw,
            String categoryRaw,
            String noteRaw,
            LocalDate spentOn,
            MultipartFile photo,
            AuthUser actor) {
        BigDecimal amount = Money.parseRequired(amountRaw, "Nominal pengeluaran wajib diisi.");
        String category = Text.orDefault(categoryRaw, "Lainnya");
        if (category.length() > 80) {
            throw ApiException.bad("Kategori terlalu panjang.");
        }
        String note = Text.blankToNull(noteRaw);
        if (note != null && note.length() > 500) {
            throw ApiException.bad("Catatan terlalu panjang.");
        }
        Expense expense = new Expense();
        expense.setAmount(amount);
        expense.setCategory(category);
        expense.setNote(note);
        expense.setSpentAt(onDate(spentOn));
        expense.setCreatedBy(actor.id());
        if (photo != null && !photo.isEmpty()) {
            expense.setPhotoId(photos.store(photo).getId());
        }
        return expenses.save(expense).getId();
    }

    @Transactional
    public DamageReport recordDamage(
            Item item,
            BigDecimal amount,
            String note,
            MultipartFile photo,
            AuthUser actor) {
        Payable payable = accrue(item.getBoutiqueId(), item.getId(), null, PayableSource.DAMAGE, amount, actor.id());
        DamageReport report = new DamageReport();
        report.setItemId(item.getId());
        report.setPayableId(payable.getId());
        report.setAmount(Money.scale(amount));
        report.setNote(Text.blankToNull(note));
        report.setCreatedBy(actor.id());
        if (photo != null && !photo.isEmpty()) {
            report.setPhotoId(photos.store(photo).getId());
        }
        return damages.save(report);
    }

    @Transactional(readOnly = true)
    public FinanceDtos.Summary summary(LocalDate from, LocalDate to) {
        Range range = range(from, to);
        BigDecimal salesIn = Money.nz(sales.sumSold(range.start(), range.end()));
        BigDecimal refundsOut = Money.nz(sales.sumRefunded(range.start(), range.end()));
        BigDecimal shareAccrued = Money.nz(sales.sumShareAccrued(range.start(), range.end()));
        BigDecimal shareReversed = Money.nz(sales.sumShareReversed(range.start(), range.end()));
        BigDecimal damageCost = Money.nz(damages.sumDamage(range.start(), range.end()));
        BigDecimal expensesOut = Money.nz(expenses.sumSpent(range.start(), range.end()));
        BigDecimal paymentsOut = Money.nz(payments.sumPaid(range.start(), range.end()));
        BigDecimal boutiqueShare = shareAccrued.subtract(shareReversed);
        BigDecimal profit = salesIn.subtract(refundsOut).subtract(boutiqueShare).subtract(damageCost).subtract(expensesOut);
        BigDecimal cashIn = salesIn;
        BigDecimal cashOut = refundsOut.add(expensesOut).add(paymentsOut);
        BigDecimal cashBalance = Money.nz(sales.sumSoldAll())
                .subtract(Money.nz(sales.sumRefundedAll()))
                .subtract(Money.nz(expenses.sumSpentAll()))
                .subtract(Money.nz(payments.sumPaidAll()));
        return new FinanceDtos.Summary(
                range.from(),
                range.to(),
                salesIn,
                refundsOut,
                boutiqueShare,
                damageCost,
                expensesOut,
                paymentsOut,
                cashIn,
                cashOut,
                profit,
                cashBalance,
                totalDebt(),
                items.countByStatus(ItemStatus.IN_STOCK));
    }

    @Transactional(readOnly = true)
    public List<FinanceDtos.Tx> transactions(LocalDate from, LocalDate to) {
        Range range = range(from, to);
        Map<UUID, Item> itemMap = items.findAll().stream().collect(Collectors.toMap(Item::getId, Function.identity()));
        Map<UUID, Boutique> boutiqueMap = boutiques.findAll().stream()
                .collect(Collectors.toMap(Boutique::getId, Function.identity()));
        List<FinanceDtos.Tx> rows = new ArrayList<>();
        for (Sale sale : sales.findBySoldAtGreaterThanEqualAndSoldAtLessThanOrderBySoldAtDesc(range.start(), range.end())) {
            Item item = itemMap.get(sale.getItemId());
            rows.add(new FinanceDtos.Tx(
                    sale.getSoldAt(),
                    "SALE",
                    "Penjualan " + (item == null ? "barang" : item.getName()),
                    sale.getSoldPrice(),
                    "IN",
                    boutiqueName(boutiqueMap, item)));
        }
        for (Sale sale : sales.findByVoidedTrueAndVoidedAtGreaterThanEqualAndVoidedAtLessThanOrderByVoidedAtDesc(
                range.start(), range.end())) {
            Item item = itemMap.get(sale.getItemId());
            rows.add(new FinanceDtos.Tx(
                    sale.getVoidedAt(),
                    "REFUND",
                    "Batal jual " + (item == null ? "barang" : item.getName()),
                    sale.getSoldPrice(),
                    "OUT",
                    boutiqueName(boutiqueMap, item)));
        }
        for (Expense expense : expenses.findBySpentAtGreaterThanEqualAndSpentAtLessThanOrderBySpentAtDesc(
                range.start(), range.end())) {
            rows.add(new FinanceDtos.Tx(
                    expense.getSpentAt(),
                    "EXPENSE",
                    "Pengeluaran " + expense.getCategory(),
                    expense.getAmount(),
                    "OUT",
                    null));
        }
        for (Payment payment : payments.findByPaidAtGreaterThanEqualAndPaidAtLessThanOrderByPaidAtDesc(
                range.start(), range.end())) {
            Boutique boutique = boutiqueMap.get(payment.getBoutiqueId());
            rows.add(new FinanceDtos.Tx(
                    payment.getPaidAt(),
                    "PAYMENT",
                    "Bayar " + (boutique == null ? "butik" : boutique.getName()),
                    payment.getAmount(),
                    "OUT",
                    boutique == null ? null : boutique.getName()));
        }
        rows.sort(Comparator.comparing(FinanceDtos.Tx::at).reversed());
        return rows;
    }

    @Transactional(readOnly = true)
    public List<FinanceDtos.Debt> debts() {
        return boutiques.findAllByOrderByNameAsc().stream()
                .map(boutique -> {
                    Balance balance = balance(boutique.getId());
                    return new FinanceDtos.Debt(boutique.getId(), boutique.getName(), balance.debt(), balance.credit());
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<FinanceDtos.PayableView> openPayables(UUID boutiqueId) {
        List<Payable> list = boutiqueId == null
                ? payables.findByStatusOrderByCreatedAtAsc(PayableStatus.OPEN)
                : payables.findByBoutiqueIdAndStatusOrderByCreatedAtAsc(boutiqueId, PayableStatus.OPEN);
        Map<UUID, Item> itemMap = items.findAllById(list.stream().map(Payable::getItemId).toList()).stream()
                .collect(Collectors.toMap(Item::getId, Function.identity()));
        Map<UUID, Boutique> boutiqueMap = boutiques.findAllById(list.stream().map(Payable::getBoutiqueId).toList())
                .stream()
                .collect(Collectors.toMap(Boutique::getId, Function.identity()));
        return list.stream().map(payable -> {
            BigDecimal allocated = Money.nz(allocations.sumByPayableId(payable.getId()));
            Item item = itemMap.get(payable.getItemId());
            Boutique boutique = boutiqueMap.get(payable.getBoutiqueId());
            return new FinanceDtos.PayableView(
                    payable.getId(),
                    payable.getBoutiqueId(),
                    boutique == null ? "" : boutique.getName(),
                    payable.getItemId(),
                    item == null ? "Barang" : item.getName(),
                    payable.getSource().name(),
                    payable.getAmount(),
                    payable.getAmount().subtract(allocated),
                    payable.getStatus().name(),
                    payable.getCreatedAt());
        }).toList();
    }

    @Transactional(readOnly = true)
    public FinanceDtos.PortalSummary portalSummary(AuthUser user) {
        requireBoutique(user);
        Boutique boutique = boutiques.findById(user.boutiqueId())
                .orElseThrow(() -> ApiException.notFound("Butik tidak ditemukan."));
        Balance balance = balance(boutique.getId());
        return new FinanceDtos.PortalSummary(
                boutique.getName(),
                balance.debt(),
                balance.credit(),
                items.countByBoutiqueIdAndStatus(boutique.getId(), ItemStatus.IN_STOCK),
                items.countByBoutiqueIdAndStatus(boutique.getId(), ItemStatus.SOLD),
                items.countByBoutiqueIdAndStatus(boutique.getId(), ItemStatus.RETURNED),
                items.countByBoutiqueIdAndStatus(boutique.getId(), ItemStatus.DAMAGED));
    }

    @Transactional(readOnly = true)
    public List<FinanceDtos.PaymentView> portalPayments(AuthUser user) {
        requireBoutique(user);
        Boutique boutique = boutiques.findById(user.boutiqueId())
                .orElseThrow(() -> ApiException.notFound("Butik tidak ditemukan."));
        return payments.findByBoutiqueIdOrderByPaidAtDesc(user.boutiqueId()).stream()
                .map(payment -> toPayment(payment, boutique.getName()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<FinanceDtos.PayableView> portalPayables(AuthUser user) {
        requireBoutique(user);
        return openPayables(user.boutiqueId());
    }

    private void consumeCredit(Payable payable) {
        BigDecimal need = payable.getAmount();
        for (Payment payment : payments.findForAllocation(payable.getBoutiqueId())) {
            if (need.signum() == 0) {
                break;
            }
            BigDecimal free = payment.getAmount().subtract(Money.nz(allocations.sumByPaymentId(payment.getId())));
            if (free.signum() <= 0) {
                continue;
            }
            BigDecimal take = free.min(need);
            saveAllocation(payable.getId(), payment.getId(), take);
            need = need.subtract(take);
        }
        if (need.signum() == 0) {
            payable.setStatus(PayableStatus.PAID);
            payables.save(payable);
        }
    }

    private void allocate(Payment payment) {
        BigDecimal left = payment.getAmount();
        for (Payable payable : payables.findOpen(payment.getBoutiqueId(), PayableStatus.OPEN)) {
            if (left.signum() == 0) {
                break;
            }
            BigDecimal due = payable.getAmount().subtract(Money.nz(allocations.sumByPayableId(payable.getId())));
            if (due.signum() <= 0) {
                payable.setStatus(PayableStatus.PAID);
                continue;
            }
            BigDecimal take = due.min(left);
            saveAllocation(payable.getId(), payment.getId(), take);
            left = left.subtract(take);
            if (take.compareTo(due) == 0) {
                payable.setStatus(PayableStatus.PAID);
            }
        }
    }

    private void saveAllocation(UUID payableId, UUID paymentId, BigDecimal amount) {
        PayableAllocation allocation = new PayableAllocation();
        allocation.setId(UUID.randomUUID());
        allocation.setPayableId(payableId);
        allocation.setPaymentId(paymentId);
        allocation.setAmount(Money.scale(amount));
        allocation.setCreatedAt(Instant.now());
        allocations.saveAndFlush(allocation);
    }

    private Balance balance(UUID boutiqueId) {
        BigDecimal remaining = Money.ZERO;
        for (Payable payable : payables.findOpen(boutiqueId, PayableStatus.OPEN)) {
            BigDecimal allocated = Money.nz(allocations.sumByPayableId(payable.getId()));
            remaining = remaining.add(payable.getAmount().subtract(allocated));
        }
        BigDecimal credit = Money.ZERO;
        for (Payment payment : payments.findForAllocation(boutiqueId)) {
            BigDecimal used = Money.nz(allocations.sumByPaymentId(payment.getId()));
            credit = credit.add(payment.getAmount().subtract(used));
        }
        BigDecimal net = remaining.subtract(credit);
        BigDecimal debt = net.signum() > 0 ? net : Money.ZERO;
        BigDecimal extra = net.signum() < 0 ? net.negate() : Money.ZERO;
        return new Balance(debt, extra);
    }

    private BigDecimal totalDebt() {
        BigDecimal total = Money.ZERO;
        for (Boutique boutique : boutiques.findAll()) {
            total = total.add(balance(boutique.getId()).debt());
        }
        return total;
    }

    private Instant onDate(LocalDate date) {
        LocalDate day = date == null ? LocalDate.now(zone) : date;
        return day.atStartOfDay(zone).toInstant();
    }

    private Range range(LocalDate from, LocalDate to) {
        LocalDate today = LocalDate.now(zone);
        LocalDate startDate = from == null ? today.withDayOfMonth(1) : from;
        LocalDate endDate = to == null ? today : to;
        if (endDate.isBefore(startDate)) {
            throw ApiException.bad("Rentang tanggal tidak valid.");
        }
        return new Range(
                startDate,
                endDate,
                startDate.atStartOfDay(zone).toInstant(),
                endDate.plusDays(1).atStartOfDay(zone).toInstant());
    }

    private String boutiqueName(Map<UUID, Boutique> boutiquesById, Item item) {
        if (item == null) {
            return null;
        }
        Boutique boutique = boutiquesById.get(item.getBoutiqueId());
        return boutique == null ? null : boutique.getName();
    }

    private void requireBoutique(AuthUser user) {
        if (user.role() != Role.BOUTIQUE || user.boutiqueId() == null) {
            throw ApiException.forbidden();
        }
    }

    private FinanceDtos.PaymentView toPayment(Payment payment, String boutiqueName) {
        return new FinanceDtos.PaymentView(
                payment.getId(),
                payment.getBoutiqueId(),
                boutiqueName,
                payment.getAmount(),
                payment.getPaidAt(),
                payment.getNote());
    }

    private record Balance(BigDecimal debt, BigDecimal credit) {
    }

    private record Range(LocalDate from, LocalDate to, Instant start, Instant end) {
    }
}
