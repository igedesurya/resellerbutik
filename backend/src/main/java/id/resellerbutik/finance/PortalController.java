package id.resellerbutik.finance;

import id.resellerbutik.common.AuthUser;
import id.resellerbutik.common.PageQuery;
import id.resellerbutik.common.PageResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/portal")
@PreAuthorize("hasRole('BOUTIQUE')")
public class PortalController {

    private final FinanceService finance;

    public PortalController(FinanceService finance) {
        this.finance = finance;
    }

    @GetMapping("/summary")
    public FinanceDtos.PortalSummary summary(@AuthenticationPrincipal AuthUser user) {
        return finance.portalSummary(user);
    }

    @GetMapping("/payments")
    public PageResponse<FinanceDtos.PaymentView> payments(
            PageQuery query, @AuthenticationPrincipal AuthUser user) {
        return finance.portalPayments(user, query);
    }

    @GetMapping("/payables")
    public PageResponse<FinanceDtos.PayableView> payables(
            PageQuery query, @AuthenticationPrincipal AuthUser user) {
        return finance.portalPayables(user, query);
    }
}
