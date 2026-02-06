package com.cony.payment.domain.report.dto;

import com.cony.payment.domain.report.enums.ReportCategory;
import com.cony.payment.domain.report.enums.ReportSubCategory;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class ReportRequestDto {
    @NotNull(message = "판매글 ID는 필수입니다.")
    private Long saleId;

    @NotNull(message = "신고 대분류는 필수입니다.")
    private ReportCategory category;

    @NotNull(message = "신고 소분류는 필수입니다.")
    private ReportSubCategory subCategory;

    private String customReason;  // CUSTOM 선택 시 직접 입력
}