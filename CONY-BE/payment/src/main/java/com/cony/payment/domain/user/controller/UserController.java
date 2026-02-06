package com.cony.payment.domain.user.controller;

import com.cony.payment.domain.sale.enums.SaleStatus;
import com.cony.payment.domain.sale.repository.SaleRepository;
import com.cony.payment.domain.user.dto.OnSaleCountResponseDto;
import com.cony.payment.global.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import com.cony.payment.domain.user.entity.User;
import com.cony.payment.domain.user.repository.UserRepository;
import com.cony.payment.global.error.CustomException;
import com.cony.payment.global.error.ErrorCode;
import org.springframework.transaction.annotation.Transactional;

/**
 * 내부 API - Manage 서버에서 호출
 */
@RestController
@RequestMapping("/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final SaleRepository saleRepository;
    private final UserRepository userRepository;

    /**
     * 판매 중인 상품 개수 조회 (내부 API)
     */
    @GetMapping("/{userId}/sales/on-sale/count")
    public ApiResponse<OnSaleCountResponseDto> getOnSaleCount(@PathVariable Long userId) {
        long count = saleRepository.countBySellerIdAndStatus(userId, SaleStatus.ON_SALE);
        return ApiResponse.success("판매중 개수를 조회했습니다.", new OnSaleCountResponseDto(count));
    }

    /**
     * 회원 탈퇴 처리 (동기화)
     * - Manage 서버에서 탈퇴 시 Payment 서버 정보도 마스킹 처리
     */
    @PutMapping("/{userId}/withdraw")
    @Transactional
    public ApiResponse<Void> withdrawUser(@PathVariable Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));

        if (user.isWithdrawn()) {
            // 이미 탈퇴된 경우도 성공으로 처리 (멱등성)
            return ApiResponse.success("이미 탈퇴 처리된 회원입니다.");
        }

        user.withdraw(); // 개인정보 마스킹 및 상태 변경
        return ApiResponse.success("회원 탈퇴(동기화) 처리가 완료되었습니다.");
    }
}
