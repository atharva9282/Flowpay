package com.cfs.flowpay.order;

import com.cfs.flowpay.merchant.MerchantService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final PaymentOrderService service;
    private final MerchantService merchants;

    public OrderController(PaymentOrderService service, MerchantService merchants) {
        this.service = service;
        this.merchants = merchants;
    }

    @PostMapping("/create")
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentOrder create(@RequestHeader("X-Api-Key") String key, @RequestBody @Valid OrderDTOs.Create r)
    {
        return service.create(merchants.authenticate(key).id, r);
    }

    @GetMapping("/{id}")
    public PaymentOrder get(@RequestHeader("X-Api-Key") String key, @PathVariable String id)
    {
        return service.get(merchants.authenticate(key).id, id);
    }

    @GetMapping
    public List<PaymentOrder> getAllOrders(@RequestHeader("X-Api-Key") String key)
    {
        return service.list(merchants.authenticate(key).id);
    }



}
