package com.cfs.flowpay.refund;

import com.cfs.flowpay.common.ApiException;
import com.cfs.flowpay.common.Idempotency;
import com.cfs.flowpay.common.Ids;
import com.cfs.flowpay.kafka.EventConsumerService;
import com.cfs.flowpay.merchant.Merchant;
import com.cfs.flowpay.merchant.MerchantService;
import com.cfs.flowpay.payment.Payment;
import com.cfs.flowpay.payment.PaymentService;
import com.cfs.flowpay.transaction.LedgerService;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class RefundService {

    private final RefundRepository repo;
    private final MerchantService merchants;
    private final PaymentService payment;
    private final EventConsumerService event;
    private final LedgerService ledger;


    public RefundService(RefundRepository repo, MerchantService merchants, PaymentService payment, EventConsumerService event, LedgerService ledger) {
        this.repo = repo;
        this.merchants = merchants;
        this.payment = payment;
        this.event = event;
        this.ledger = ledger;
    }

    @Transactional
    public Refund create(String m, String key, RefundDTOs.Create request)
    {
        Idempotency.validate(key);
        Merchant merchant = merchants.lock(m);
        Refund old = repo.findByMerchantIdAndIdempotencyKey(m, key).orElse(null);
        if(old!=null)
        {
            if(!old.paymentId.equals(request.paymentId()) || old.amount != request.amount())
            {
                throw ApiException.conflict("Idempotency Key reused with different refund");
            }
            return old;
        }

        Payment p = payment.get(m, request.paymentId());
        if(!p.status.equals("SUCCESS"))
        {
            throw ApiException.conflict("Only successful payments can be refunded");
        }
        if(request.amount() > p.amount - p.refunded)
        {
            throw ApiException.conflict("Refund exceeds remaining amount");
        }

        long before = p.refunded;
        long after = before + request.amount();
        long feeReturned = (p.fee * after/p.amount) - (p.fee * before/p.amount);
        long debit = request.amount() - feeReturned;
        if(debit > merchant.balance){
            throw ApiException.conflict("Insufficient balance available");
        }

        Refund r = new Refund();
        r.id = Ids.next("rfnd");
        r.paymentId = p.id;
        r.idempotencyKey = key;
        r.merchantId = m;
        r.amount = request.amount();
        p.refunded = after;
        repo.save(r);

        ledger.record(merchant, r.id, "REFUND", -debit);
        //event.create();

        return r;

    }

    public List<Refund> list(String m)
    {
        return repo.findByMerchantIdOrderByCreatedAtDesc(m);
    }


}
