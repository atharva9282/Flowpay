package com.cfs.flowpay.webhook;

import com.cfs.flowpay.merchant.MerchantService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/webhooks")
public class WebhookController {

    private final WebhookService service;
    private final MerchantService merchants;

    public WebhookController(WebhookService service, MerchantService merchants) {
        this.service = service;
        this.merchants = merchants;
    }

    @GetMapping
    public List<Webhook> list(@RequestHeader("X-Api-Key") String k)
    {
        return service.list(merchants.authenticate(k).id);
    }

    @PostMapping("/{id}/retry")
    public Webhook retry(@RequestHeader("X-Api-Key") String k, @PathVariable String id)
    {
        return service.retry(merchants.authenticate(k).id, id);
    }
}
