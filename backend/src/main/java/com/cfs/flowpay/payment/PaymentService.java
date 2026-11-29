package com.cfs.flowpay.payment;

import com.cfs.flowpay.bank.MockBankService;
import com.cfs.flowpay.common.ApiException;
import com.cfs.flowpay.common.Idempotency;
import com.cfs.flowpay.common.Ids;
import com.cfs.flowpay.kafka.EventConsumerService;
import com.cfs.flowpay.merchant.Merchant;
import com.cfs.flowpay.merchant.MerchantService;
import com.cfs.flowpay.order.PaymentOrder;
import com.cfs.flowpay.order.PaymentOrderService;
import com.cfs.flowpay.transaction.LedgerService;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PaymentService {

    private final PaymentRepository repo;
    private final MerchantService merchantService;
    private final PaymentOrderService orderService;
    private final MockBankService bankService;
    private final EventConsumerService event;
    private final LedgerService ledger;

    public PaymentService(PaymentRepository repo, MerchantService merchantService, PaymentOrderService orderService, MockBankService bankService, EventConsumerService event, LedgerService ledger) {
        this.repo = repo;
        this.merchantService = merchantService;
        this.orderService = orderService;
        this.bankService = bankService;
        this.event = event;
        this.ledger = ledger;
    }

    public static long fee(long amount)
    {
        return (Math.multiplyExact(amount, 2) + 99)/100;
    }

    @Transactional
    public Payment create(String m, String key, PaymentDTOs.Create r)
    {
        Idempotency.validate(key);
        merchantService.lock(m);
        Payment existing = repo.findByMerchantIdAndIdempotencyKey(m, key).orElse(null);
        if(existing != null)
        {
            if(
                    !existing.orderId.equals(r.orderId())
                    || !existing.method.equals(r.method().name())
                    || !existing.scenario.equals(r.scenario().name())
            ){
                throw ApiException.conflict("Idempotency key reused with different request");
            }
            return existing;
        }

        PaymentOrder order = orderService.get(m, r.orderId());
        if(order.status.equals("PAID") ||
                repo.existsByOrderIdAndStatusIn(order.id, List.of("SUCCESS", "PENDING", "CREATED")))
        {
            throw ApiException.conflict("Order is already paid or is active");
        }

        Payment p = new Payment();
        p.id = Ids.next("pay");
        p.scenario = r.scenario().name();
        p.method = r.method().name();
        p.merchantId = m;
        p.orderId = r.orderId();
        p.amount = order.amount;
        p.idempotencyKey = key;

        return repo.save(p);
    }

    public Payment get(String m, String id)
    {
        Payment p = repo.findById(id).orElseThrow(ApiException::missing);
        if(!p.merchantId.equals(m)) throw ApiException.missing();
        return p;
    }

    @Transactional
    public Payment process(String m, String id)
    {
        Merchant merchant = merchantService.lock(m);
        Payment p = get(m, id);
        if(!p.status.equals("CREATED")) return p;
        MockBankService.Result result = bankService.initiate(p.scenario);
        p.resolveAt = result.resolveAt();
        finish(merchant, p, result.status());
        return p;
    }

    @Transactional
    public Payment reconcile(String m, String id)
    {
        Merchant merchant = merchantService.lock(m);
        Payment p = get(m, id);
        if(p.status.equals("PENDING"))
        {
            finish(merchant, p, bankService.check(p.resolveAt));
        }
        return p;
    }

    private void finish(Merchant m, Payment p, String status)
    {
        p.status = status;
        if(p.status.equals("SUCCESS"))
        {
            p.fee = fee(p.amount);
            orderService.get(m.id, p.orderId).status = "PAID";
            ledger.record(m, p.id, "PAYMENT", p.amount- p.fee);
            //event.create();
        }
        else if(p.status.equals("FAILED"))
        {
            //event.create();
        }
    }

    public List<Payment> list(String m)
    {
        return repo.findByMerchantIdOrderByCreatedAtDesc(m);
    }


}
