package com.cfs.flowpay.order;

import com.cfs.flowpay.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "orders")
public class PaymentOrder extends BaseEntity {

    @Column(nullable = false, length = 64)
    public String merchantId;

    @Column(nullable = false)
    public long amount;

    @Column(nullable = false, length = 3)
    public String currency = "INR";

    @Column(nullable = false, length = 100)
    public String recipient = "recipient";

    @Column(nullable = false, length = 20)
    public String status = "CREATED";


}
