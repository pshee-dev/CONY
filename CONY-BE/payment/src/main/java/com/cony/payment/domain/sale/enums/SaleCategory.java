package com.cony.payment.domain.sale.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum

SaleCategory {
    ALL("전체"),
    CAFE("카페"),
    ICE_CREAM("아이스크림/빙수"),
    CHICKEN("치킨"),
    CONVENIENCE("편의점");

    private final String description;
}
