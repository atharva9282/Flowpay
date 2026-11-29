package com.cfs.flowpay.transaction;

import com.cfs.flowpay.common.Ids;
import com.cfs.flowpay.merchant.Merchant;
import org.springframework.stereotype.Service;

@Service
public class LedgerService {

    private final LedgerEntryRepository repo;

    public LedgerService(LedgerEntryRepository repo) {
        this.repo = repo;
    }

    public void record(Merchant m, String reference, String type, long delta)
    {
        m.balance = Math.addExact(m.balance, delta);
        LedgerEntry t = new LedgerEntry();
        t.id = Ids.next("txn");
        t.merchantId = m.id;
        t.amount = delta;
        t.type = type;
        t.referenceId = reference;
        t.balanceAfter = m.balance;
        repo.save(t);
    }


}
