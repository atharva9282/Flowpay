package com.cfs.flowpay.kafka;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.kafka-enabled", havingValue = "true")
public class EventListener {

    private final EventConsumerService consumerService;

    public EventListener(EventConsumerService consumerService) {
        this.consumerService = consumerService;
    }

    @KafkaListener(topics = KafkaConfig.TOPIC)
    public void onEvent(String eventId)
    {
        consumerService.consume(eventId);
    }
}
