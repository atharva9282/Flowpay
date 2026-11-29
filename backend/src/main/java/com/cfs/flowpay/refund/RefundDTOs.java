package com.cfs.flowpay.refund;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public class RefundDTOs {

    public record Create(
            @NotBlank String paymentId,
            @NotBlank @Min(1) @Max(100000000) long amount
    ){}
}
