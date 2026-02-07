package com.cony.manage.domain.room.dto.response;

import com.cony.manage.domain.gifticon.entity.Gifticon;
import com.cony.manage.domain.gifticon.enums.GifticonStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

@Getter
@Builder
@Schema(description = "방 내 기프티콘 조회 응답")
public class GifticonRoomResponseDto {
    @Schema(description = "기프티콘 ID", example = "10")
    private Long gifticonId;

    @Schema(description = "브랜드명", example = "스타벅스")
    private String brandName;

    @Schema(description = "상품명", example = "아이스 아메리카노")
    private String productName;

    @Schema(description = "이미지 URL")
    private String imageUrl;

    @Schema(description = "유효기간", example = "2024-12-31")
    private LocalDate expiryDate;

    @Schema(description = "D-Day", example = "D-30")
    private String dDay;

    @Schema(description = "기프티콘 상태", example = "AVAILABLE")
    private GifticonStatus status;

    @Schema(description = "원가", example = "4500")
    private Integer originalPrice;

    @Schema(description = "바코드 번호", example = "123456789012")
    private String barcodeNumber;

    @Schema(description = "본인 소유 여부", example = "true")
    @com.fasterxml.jackson.annotation.JsonProperty("isOwner")
    private Boolean isOwner;

    @Schema(description = "방 ID (공유방이면 ID, 기본방이면 null)", example = "1")
    private Long roomId;

    @Schema(description = "방 이름", example = "가족 공유방")
    private String roomName;

    public static GifticonRoomResponseDto from(Gifticon gifticon, String imageUrl, Long currentUserId) {
        return GifticonRoomResponseDto.builder()
                .gifticonId(gifticon.getId())
                .brandName(gifticon.getBrand().getName())
                .productName(gifticon.getProductName())
                .imageUrl(imageUrl)
                .expiryDate(gifticon.getExpiryDate())
                .dDay(calculateDday(gifticon.getExpiryDate()))
                .status(gifticon.getStatus())
                .originalPrice(gifticon.getOriginalPrice())
                .barcodeNumber(gifticon.getBarcodeNumber())
                .isOwner(gifticon.getUser().getId().equals(currentUserId))
                .roomId(gifticon.getRoom() != null && !Boolean.TRUE.equals(gifticon.getRoom().getIsDefault())
                        ? gifticon.getRoom().getId()
                        : null)
                .roomName(gifticon.getRoom() != null ? gifticon.getRoom().getName() : "기본 쿠폰함")
                .build();
    }

    private static String calculateDday(LocalDate expiryDate) {
        long days = ChronoUnit.DAYS.between(LocalDate.now(), expiryDate);
        if (days < 0) {
            return "EXPIRED";
        } else if (days == 0) {
            return "D-Day";
        } else {
            return "D-" + days;
        }
    }
}
