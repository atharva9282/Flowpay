package com.cfs.flowpay.webhook;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@ConditionalOnProperty(name = "app.jobs-enabled", havingValue = "true")
public class WebhookJobs {

    private final WebhookRepository repo;
    private final WebhookService service;

    public WebhookJobs(WebhookRepository repo, WebhookService service) {
        this.repo = repo;
        this.service = service;
    }

    public void deliver()
    {
        for(Webhook w: repo.findTop50ByStatusAndNextAttemptAtBeforeOrderByCreatedAtAsc("PENDING", Instant.now())){
            service.deliver(w.id);
        }
    }
}
