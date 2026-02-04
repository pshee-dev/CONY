package com.cony.payment.domain.user.service;

import com.cony.payment.domain.sale.entity.Sale;
import com.cony.payment.domain.sale.repository.SaleRepository;
import com.cony.payment.domain.user.dto.UserInteractionLogRequestDto;
import com.cony.payment.domain.user.dto.UserInteractionLogResponseDto;
import com.cony.payment.domain.user.entity.User;
import com.cony.payment.domain.user.entity.UserInteractionLog;
import com.cony.payment.domain.user.repository.UserInteractionLogRepository;
import com.cony.payment.domain.user.repository.UserRepository;
import com.cony.payment.global.auth.CustomUserDetails;
import com.cony.payment.global.error.CustomException;
import com.cony.payment.global.error.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserInteractionLogService {

    private final UserInteractionLogRepository userInteractionLogRepository;
    private final UserRepository userRepository;
    private final SaleRepository saleRepository;


    // 행동 로그 저장
    @Transactional
    public UserInteractionLogResponseDto createInteraction(UserInteractionLogRequestDto request) {
        Long userId = getCurrentUserId();

        // 유저/세일 존재 여부 검증 (없으면 404)
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));
        Sale sale = saleRepository.findById(request.getSaleId())
                .orElseThrow(() -> new CustomException(ErrorCode.SALE_NOT_FOUND));

        // 행동 로그 엔티티 생성 (연관관계 세팅)
        UserInteractionLog userLog = UserInteractionLog.builder()
                .user(user)
                .sale(sale)
                .eventType(request.getEventType())
                .build();

        userInteractionLogRepository.save(userLog);
        log.info("사용자 행동 로그 저장: interactionId={}, userId={}, saleId={}, eventType={}",
                userLog.getId(), userId, sale.getId(), request.getEventType());

        return UserInteractionLogResponseDto.from(userLog);
    }


    // 최근 행동 로그 30개 조회
    public List<UserInteractionLogResponseDto> getRecentInteractions() {
        Long userId = getCurrentUserId();

        return userInteractionLogRepository.findTop30ByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(UserInteractionLogResponseDto::from)
                .collect(Collectors.toList());
    }


    // 현재 로그인 유저의 userId 추출
    private Long getCurrentUserId() {
        // SecurityContextHolder에서 인증 객체를 꺼냄
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated() ||
                Objects.equals(authentication.getPrincipal(), "anonymousUser")) {
            throw new CustomException(ErrorCode.UNAUTHORIZED);
        }

        // Principal(인증 주체) 객체가 CustomUserDetails일 때 userId 파싱
        if (authentication.getPrincipal() instanceof CustomUserDetails userDetails) {
            return userDetails.getUserId();
        }

        // Principal에 Long만 넣는 경우 방어 로직
        if (authentication.getPrincipal() instanceof Long userId) {
            return userId;
        }

        throw new CustomException(ErrorCode.UNAUTHORIZED);
    }
}
