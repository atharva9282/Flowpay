package com.cfs.flowpay.order;

import com.cfs.flowpay.common.ApiException;
import com.cfs.flowpay.common.Ids;
import com.cfs.flowpay.merchant.MerchantService;
import com.cfs.flowpay.payment.PaymentRepository;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PaymentOrderService {

    private final MerchantService merchants;
    private final PaymentOrderRepository repo;


    public PaymentOrderService(MerchantService merchants, PaymentOrderRepository repo) {
        this.merchants = merchants;
        this.repo = repo;
    }

    @Transactional
    public PaymentOrder create(String merchantId, OrderDTOs.Create r)
    {
        merchants.lock(merchantId);

        PaymentOrder paymentOrder = new PaymentOrder();
        paymentOrder.id = Ids.next("order");
        paymentOrder.amount = r.amount();
        paymentOrder.recipient = r.recipient();
        paymentOrder.merchantId = merchantId;

        return repo.save(paymentOrder);

    }

    public PaymentOrder get(String merchantId, String id)
    {
        PaymentOrder po = repo.findById(id).orElseThrow(ApiException::missing);
        if(!po.merchantId.equals(merchantId)){
            throw ApiException.missing();
        }

        return po;
    }

    public List<PaymentOrder> list(String merchantId)
    {
        return repo.findByMerchantIdOrderByCreatedAtDesc(merchantId);
    }
}
