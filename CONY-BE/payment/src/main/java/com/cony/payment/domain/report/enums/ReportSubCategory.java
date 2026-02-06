package com.cony.payment.domain.report.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 신고 소분류
 */
@Getter
@RequiredArgsConstructor
public enum ReportSubCategory {
    // 1. 쿠폰을 사용할 수 없어요
    ALREADY_USED(ReportCategory.UNUSABLE_COUPON, "이미 사용된 쿠폰이라고 나와요"),
    BARCODE_ERROR(ReportCategory.UNUSABLE_COUPON, "바코드가 인식이 안 돼요"),
    EXPIRED(ReportCategory.UNUSABLE_COUPON, "유효 기간이 만료되었어요"),

    // 2. 정보가 실제와 달라요
    SHORTER_VALIDITY(ReportCategory.INCORRECT_INFO, "유효기간이 안내된 것보다 짧아요"),
    LESS_BALANCE(ReportCategory.INCORRECT_INFO, "잔액이 표시된 금액보다 적어요"),
    WRONG_PRODUCT(ReportCategory.INCORRECT_INFO, "다른 상품이 등록되어 있어요"),
    DIFFERENT_CONDITIONS(ReportCategory.INCORRECT_INFO, "사용 가능 조건이 달라요"),

    // 3. 기타 불편한 점이 있어요
    SUSPECTED_FRAUD(ReportCategory.OTHER_ISSUES, "사기가 의심되는 판매자예요"),
    PAYMENT_ISSUE(ReportCategory.OTHER_ISSUES, "결제나 환불이 제대로 안 돼요"),
    CUSTOM(ReportCategory.OTHER_ISSUES, "직접 입력할게요");

    private final ReportCategory parentCategory;
    private final String description;
}
