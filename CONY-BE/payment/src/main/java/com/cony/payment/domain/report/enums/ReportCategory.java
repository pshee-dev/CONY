package com.cony.payment.domain.report.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 신고 대분류
 */
@Getter
@RequiredArgsConstructor
public enum ReportCategory {
    UNUSABLE_COUPON("쿠폰을 사용할 수 없어요"),
    INCORRECT_INFO("정보가 실제와 달라요"),
    OTHER_ISSUES("기타 불편한 점이 있어요");

    private final String description;
}
