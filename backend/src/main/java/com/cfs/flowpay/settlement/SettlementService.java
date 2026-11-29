package com.cfs.flowpay.settlement;

import com.cfs.flowpay.common.ApiException;
import com.cfs.flowpay.common.Idempotency;
import com.cfs.flowpay.common.Ids;
import com.cfs.flowpay.merchant.Merchant;
import com.cfs.flowpay.merchant.MerchantService;
import com.cfs.flowpay.transaction.LedgerService;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SettlementService {

    private final SettlementRepository repo;
    private final MerchantService merchants;
    private final LedgerService ledger;

    public SettlementService(SettlementRepository repo, MerchantService merchants, LedgerService ledger) {
        this.repo = repo;
        this.merchants = merchants;
        this.ledger = ledger;
    }

    @Transactional
    public Settlement create(String m, String key)
    {
        Idempotency.validate(key);
        Merchant merchant = merchants.lock(m);
        Settlement old = repo.findByMerchantIdAndIdempotencyKey(m, key).orElse(null);
        if(old!=null) return old;
        if(merchant.balance <= 0) throw ApiException.conflict("No available balance to settle");
        Settlement s = new Settlement();
        s.id = Ids.next("stl");
        s.amount = merchant.balance;
        s.idempotencyKey = key;
        s.merchantId = m;
        repo.save(s);
        ledger.record(merchant, s.id, "SETTLEMENT", -s.amount);
        return s;
    }

    public List<Settlement> list(String m)
    {
        return repo.findByMerchantIdOrderByCreatedAtDesc(m);
    }

}
