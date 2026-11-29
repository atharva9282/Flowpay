package com.cfs.flowpay.merchant;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/merchants")
public class MerchantController {

    private final MerchantService service;

    public MerchantController(MerchantService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MerchantDTOs.Registered register(@Valid @RequestBody MerchantDTOs.Register r)
    {
        return service.registered(r);
    }

    @GetMapping("/me")
    public Merchant me(@RequestHeader("X-Api-Key") String key)
    {
        return service.authenticate(key);
    }

    @PutMapping("/me")
    public Merchant update(@RequestHeader("X-Api-Key") String key, @Valid @RequestBody MerchantDTOs.Update r){
        return service.update(service.authenticate(key).id, r);
    }
}
