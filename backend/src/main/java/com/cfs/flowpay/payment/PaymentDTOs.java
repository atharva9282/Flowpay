package com.cfs.flowpay.payment;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class PaymentDTOs {

    public enum Method{
        UPI,
        CARD,
        WALLET,
        NETBANKING
    }

    public enum Scenario{
        SUCCESS,
        FAILURE,
        TIMEOUT,
        DELAYED
    }

    public record Create(
            @NotBlank String orderId,
            @NotNull Method method,
            @NotNull Scenario scenario
    ){}
}
