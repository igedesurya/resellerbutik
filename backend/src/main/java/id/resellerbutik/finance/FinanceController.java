package id.resellerbutik.finance;

import id.resellerbutik.common.AuthUser;
import id.resellerbutik.common.PageQuery;
import id.resellerbutik.common.PageResponse;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/finance")
@PreAuthorize("hasAnyRole('OWNER','STAFF')")
public class FinanceController {

    private final FinanceService finance;

    public FinanceController(FinanceService finance) {
        this.finance = finance;
    }

    @GetMapping("/summary")
    public FinanceDtos.Summary summary(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return finance.summary(from, to);
    }

    @GetMapping("/transactions")
    public PageResponse<FinanceDtos.Tx> transactions(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            PageQuery query) {
        return finance.transactions(from, to, query);
    }

    @GetMapping("/debts")
    public List<FinanceDtos.Debt> debts() {
        return finance.debts();
    }

    @GetMapping("/payables")
    public PageResponse<FinanceDtos.PayableView> payables(
            @RequestParam(required = false) UUID boutiqueId,
            PageQuery query) {
        return finance.openPayables(boutiqueId, query);
    }

    @PostMapping("/payments")
    public FinanceDtos.PaymentView pay(
            @RequestBody FinanceDtos.PayRequest request,
            @AuthenticationPrincipal AuthUser user) {
        return finance.pay(request, user);
    }

    @PostMapping(value = "/expenses", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UUID expense(
            @RequestParam String amount,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String note,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate spentOn,
            @RequestParam(value = "photo", required = false) MultipartFile photo,
            @AuthenticationPrincipal AuthUser user) {
        return finance.addExpense(amount, category, note, spentOn, photo, user);
    }
}
