package com.cony.payment.domain.recommend.dto;

import com.cony.payment.domain.recommend.enums.RecommendContext;
import lombok.Builder;
import lombok.Getter;
import lombok.ToString;

@Getter
@Builder
@ToString
public class RecommendRequestDto {
    private RecommendContext context;
    private Integer limit;
    private Double lat;
    private Double lon;

}
