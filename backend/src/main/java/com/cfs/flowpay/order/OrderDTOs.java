package com.cfs.flowpay.order;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public class OrderDTOs {

    public record Create(
            @Min(100) @Max(10000000) long amount,
            String recipient
    ){};
}
