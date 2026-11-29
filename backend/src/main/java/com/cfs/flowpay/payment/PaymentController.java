package com.cfs.flowpay.payment;

import com.cfs.flowpay.merchant.MerchantService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService service;
    private final MerchantService merchants;


    public PaymentController(PaymentService service, MerchantService merchants) {
        this.service = service;
        this.merchants = merchants;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Payment create(
            @RequestHeader("X-Api-Key") String key,
            @RequestHeader("Idempotency-Key") String ik,
            @Valid @RequestBody PaymentDTOs.Create r
    ){
        return service.create(merchants.authenticate(key).id, ik, r);
    }

    @GetMapping("/{id}")
    public Payment get(
            @RequestHeader("X-Api-Key") String key,
            @PathVariable String id
    ){
        return service.get(merchants.authenticate(key).id, id);
    }

    @GetMapping
    public List<Payment> getAllPayments(
            @RequestHeader("X-Api-Key") String key
    ){
        return service.list(merchants.authenticate(key).id);
    }

    @PostMapping("/{id}/process")
    public Payment process(
            @RequestHeader("X-Api-Key") String key,
            @PathVariable String id
    ){
        return service.process(merchants.authenticate(key).id, id);
    }

    @PostMapping("/{id}/check")
    public Payment check(
            @RequestHeader("X-Api-Key") String key,
            @PathVariable String id
    ){
        return service.reconcile(merchants.authenticate(key).id, id);
    }

}
