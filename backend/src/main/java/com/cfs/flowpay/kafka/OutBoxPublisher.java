package com.cfs.flowpay.kafka;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.concurrent.TimeUnit;

@Component
@ConditionalOnProperty(name = "app.kafka-enabled", havingValue = "true")
public class OutBoxPublisher {

    private final EventRepository repo;
    private final KafkaTemplate<String, String> kafka;

    public OutBoxPublisher(EventRepository repo, KafkaTemplate<String, String> kafka) {
        this.repo = repo;
        this.kafka = kafka;
    }

    public void publish(String id) throws Exception
    {
        Event e = repo.lockById(id).orElseThrow();
        if(e.publishedAt != null) return;
        kafka.send(KafkaConfig.TOPIC, e.merchantId, e.id).get(12, TimeUnit.SECONDS);
        e.publishedAt = Instant.now();
    }

}
