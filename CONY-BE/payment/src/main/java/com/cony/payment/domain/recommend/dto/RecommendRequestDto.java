package com.cony.payment.domain.recommend.dto;

import com.cony.payment.domain.recommend.enums.RecommendContext;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Builder;
import lombok.Getter;
import lombok.ToString;

@Getter
@Builder
@ToString
@Schema(description = "추천 리스트 요청 DTO")
public class RecommendRequestDto {
    @Schema(description = "추천 컨텍스트 (MARKET: 마켓 상품, OWNED: 보유 기프티콘)", example = "MARKET")
    private RecommendContext context;

    @Min(1)
    @Max(30)
    @Schema(description = "요청할 추천 개수 제한(1개 ~ 30개)", example = "10")
    private Integer limit;

    @Schema(description = "사용자 위도 (선택 사항)", example = "37.5665")
    private Double lat;

    @Schema(description = "사용자 경도 (선택 사항)", example = "126.9780")
    private Double lon;

}
