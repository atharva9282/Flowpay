package com.cfs.flowpay.transaction;

import com.cfs.flowpay.merchant.MerchantService;
import com.cfs.flowpay.payment.Payment;
import com.cfs.flowpay.payment.PaymentService;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final PaymentService payment;
    private final TransactionService transaction;
    private final MerchantService merchants;

    public TransactionController(PaymentService payment, TransactionService transaction, MerchantService merchants) {
        this.payment = payment;
        this.transaction = transaction;
        this.merchants = merchants;
    }

    @GetMapping
    public List<Payment> list(@RequestHeader("X-Api-Key") String key,
                              @RequestParam(required = false) String status,
                              @RequestParam(required = false)LocalDate from,
                              @RequestParam(required = false)LocalDate to)
    {
        return transaction.list(merchants.authenticate(key).id, status, from, to);
    }

    @GetMapping("/ledger")
    public List<LedgerEntry> ledger(@RequestHeader("X-Api-Key") String key)
    {
        return transaction.ledger(merchants.authenticate(key).id);
    }

    @GetMapping("/{id}")
    public Payment details(@RequestHeader("X-Api-Key") String key, @PathVariable String id)
    {
        return payment.get(merchants.authenticate(key).id, id);
    }

}
