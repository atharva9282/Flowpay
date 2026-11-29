package com.cfs.flowpay.webhook;

import com.cfs.flowpay.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "webhooks")
public class Webhook extends BaseEntity {

    @Column(nullable = false, length = 48, unique = true)
    public String eventId;

    @Column(nullable = false, length = 48)
    public String merchantId;

    @Column(length = 48)
    public String url;

    @Column(length = 20)
    public String status = "PENDING";

    @Column(nullable = false, length = 500)
    public String lastError;

    @Column(nullable = false)
    public int attempts;

    Instant nextAttemptAt = Instant.now();



}
