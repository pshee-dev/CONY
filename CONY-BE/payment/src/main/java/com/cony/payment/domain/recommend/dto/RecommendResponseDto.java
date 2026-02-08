package com.cony.payment.domain.recommend.dto;

import com.cony.payment.domain.recommend.enums.RecommendContext;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;
import java.util.List;

@Getter
@Builder
@Schema(description = "추천 리스트 응답 DTO")
public class RecommendResponseDto {
    @Schema(description = "추천 컨텍스트 (MARKET: 마켓 상품, OWNED: 보유 기프티콘)", example = "MARKET")
    private RecommendContext context;

    @Schema(description = "요청한 제한 개수", example = "10")
    private Integer limit;

    @Schema(description = "추천 상품 목록")
    private List<GifticonSummaryDto> items;

    @Getter
    @Builder
    @Schema(description = "추천 기프티콘 요약 정보")
    public static class GifticonSummaryDto {
        @Schema(description = "판매 ID (MARKET 전용, 구매 상세 이동 시 필요)", example = "1")
        private Long saleId;

        @Schema(description = "기프티콘 ID", example = "123")
        private Long gifticonId;

        @Schema(description = "브랜드명", example = "스타벅스")
        private String brandName;

        @Schema(description = "상품명", example = "아메리카노 T")
        private String productName;

        @Schema(description = "남은 유효기간 (D-Day)", example = "30")
        private Integer dDay;

        @Schema(description = "유효기간 만료일", example = "2024-12-31")
        private LocalDate expiryDate;

        @Schema(description = "정가", example = "4500")
        private Integer originalPrice;

        @Schema(description = "할인율 (MARKET 전용)", example = "15")
        private Integer discountRate; // market만

        @Schema(description = "판매가 (MARKET 전용)", example = "3800")
        private Integer salePrice; // market만

        @Schema(description = "이미지 URL", example = "https://example.com/image.jpg")
        private String imageUrl;
    }
}
