package com.cfs.flowpay.refund;

import com.cfs.flowpay.merchant.MerchantService;
import com.cfs.flowpay.payment.PaymentService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/refunds")
public class RefundController {

    private final RefundService service;
    private final MerchantService merchants;

    public RefundController(RefundService service, MerchantService merchants) {
        this.service = service;
        this.merchants = merchants;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Refund create(
            @RequestHeader("X-Api-Key") String key,
            @RequestHeader("Idempotency-Key") String ik,
            @RequestBody  RefundDTOs.Create request
    )
    {
        return service.create(merchants.authenticate(key).id, ik, request);
    }

    @GetMapping
    public List<Refund> get(
            @RequestHeader("X-Api-Key") String key
    )
    {
        return service.list(merchants.authenticate(key).id);
    }
}
