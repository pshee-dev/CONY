package com.cony.payment.domain.recommend.controller;

import com.cony.payment.domain.recommend.dto.RecommendRequestDto;
import com.cony.payment.domain.recommend.dto.RecommendResponseDto;
import com.cony.payment.domain.recommend.service.RecommendService;
import com.cony.payment.global.auth.annotation.AuthUser;
import com.cony.payment.global.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/recommend")
@RequiredArgsConstructor
@Tag(name = "Recommendation", description = "기프티콘 추천 API")
public class RecommendController {

    private final RecommendService recommendService;

    /**
     * 추천 리스트 조회 API
     * [POST] /recommend?context=market|owned&limit=10
     */
    @PostMapping
    @Operation(summary = "추천 리스트 조회", description = "사용자에게 맞춤형 기프티콘 추천 리스트를 제공합니다.")
    public ApiResponse<RecommendResponseDto> getRecommendations(@RequestBody RecommendRequestDto request, @AuthUser Long userId) {
        log.info("recommend: {}", request.toString());
        RecommendResponseDto response = recommendService.getRecommendations(userId, request);
        return ApiResponse.success("추천 리스트 조회 성공", response);
    }
}
