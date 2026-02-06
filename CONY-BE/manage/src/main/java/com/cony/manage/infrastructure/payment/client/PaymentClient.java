package com.cony.manage.infrastructure.payment.client;

import com.cony.manage.global.common.ApiResponse;
import com.cony.manage.infrastructure.payment.config.PaymentServerProperties;
import com.cony.manage.infrastructure.payment.dto.OnSaleCountResponseDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import org.springframework.web.util.UriComponentsBuilder;

@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentClient {

    private final RestTemplate restTemplate;
    private final PaymentServerProperties paymentServerProperties;

    @Value("${internal.api.key}")
    private String internalApiKey;

    private static final String HEADER_INTERNAL_KEY = "X-Internal-Key";

    /**
     * 회원 탈퇴 요청 (동기화)
     * @param userId 탈퇴할 사용자 ID
     */
    public void withdrawUser(Long userId) {
        String url = UriComponentsBuilder.fromHttpUrl(paymentServerProperties.getUrl())
                .path("/v1/users/{userId}/withdraw")
                .buildAndExpand(userId)
                .toUriString();

        log.info("Payment 서버 회원 탈퇴(동기화) 요청: userId={}, url={}", userId, url);

        try {
            restTemplate.exchange(
                    url,
                    HttpMethod.PUT,
                    createHttpEntity(),
                    new ParameterizedTypeReference<ApiResponse<Void>>() {}
            );
            log.info("Payment 서버 회원 탈퇴(동기화) 성공: userId={}", userId);

        } catch (Exception e) {
            log.error("Payment 서버 회원 탈퇴(동기화) 실패: userId={}", userId, e);
            // 탈퇴는 중요한 작업이므로 예외를 던져서 트랜잭션을 롤백하거나,
            // 정책에 따라 로그만 남기고 진행할 수 있습니다.
            // 여기서는 Manage 탈퇴는 성공해야 하므로 로그만 남깁니다 (재시도 로직 필요할 수 있음).
        }
    }

    /**
     * 사용자의 판매중인 상품 개수 조회
     *
     * @param userId 사용자 ID
     * @return 판매중 개수
     */
    public Long getOnSaleCount(Long userId) {
        String url = paymentServerProperties.getOnSaleCountUrl(userId);
        log.info("Payment 서버 판매중 개수 조회 요청: userId={}, url={}", userId, url);

        try {
            ResponseEntity<ApiResponse<OnSaleCountResponseDto>> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    createHttpEntity(),
                    new ParameterizedTypeReference<ApiResponse<OnSaleCountResponseDto>>() {
                    });

            if (response.getBody() != null && response.getBody().getData() != null) {
                Long count = response.getBody().getData().getOnSaleCount();
                log.info("Payment 서버 판매중 개수 조회 성공: userId={}, count={}", userId, count);
                return count;
            }

            return 0L;

        } catch (Exception e) {
            log.error("Payment 서버 판매중 개수 조회 실패: userId={}", userId, e);
            return 0L;
        }
    }

    /**
     * 기프티콘 ID로 판매글 취소 (기프티콘 사용 시 호출)
     *
     * @param gifticonId 기프티콘 ID
     */
    public void cancelSaleByGifticonId(Long gifticonId) {
        String url = paymentServerProperties.getCancelSaleByGifticonUrl(gifticonId);
        log.info("Payment 서버 판매 취소 요청: gifticonId={}, url={}", gifticonId, url);

        try {
            restTemplate.exchange(
                    url,
                    HttpMethod.DELETE,
                    createHttpEntity(),
                    new ParameterizedTypeReference<ApiResponse<Void>>() {
                    });
            log.info("Payment 서버 판매 취소 성공: gifticonId={}", gifticonId);

        } catch (Exception e) {
            // 판매글이 없거나 통신 실패해도 기프티콘 사용은 진행
            log.warn("Payment 서버 판매 취소 실패 (무시하고 진행): gifticonId={}, reason={}", gifticonId, e.getMessage());
        }
    }

    /**
     * 기프티콘 ID로 판매중/판매대기 여부 확인
     *
     * @param gifticonId 기프티콘 ID
     * @return 판매중이면 true
     */
    public boolean isSaleExists(Long gifticonId) {
        String url = paymentServerProperties.getCheckSaleExistsUrl(gifticonId);
        log.info("Payment 서버 판매 존재 여부 확인 요청: gifticonId={}, url={}", gifticonId, url);

        try {
            ResponseEntity<ApiResponse<Boolean>> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    createHttpEntity(),
                    new ParameterizedTypeReference<ApiResponse<Boolean>>() {
                    });

            if (response.getBody() != null && response.getBody().getData() != null) {
                boolean exists = response.getBody().getData();
                log.info("Payment 서버 판매 존재 여부 확인 성공: gifticonId={}, exists={}", gifticonId, exists);
                return exists;
            }

            return false;

        } catch (Exception e) {
            log.warn("Payment 서버 판매 존재 여부 확인 실패: gifticonId={}, reason={}", gifticonId, e.getMessage());
            return false; // 통신 실패 시 판매중이 아닌 것으로 간주 (사용 허용)
        }
    }

    /**
     * 현재 요청의 Authorization 헤더를 포함한 HttpEntity 생성
     */
    private HttpEntity<?> createHttpEntity() {
        HttpHeaders headers = new HttpHeaders();
        // 1. Authorization 헤더 전파
        try {
            ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder
                    .getRequestAttributes();
            if (attributes != null) {
                String authHeader = attributes.getRequest().getHeader("Authorization");
                if (authHeader != null && !authHeader.isEmpty()) {
                    headers.set("Authorization", authHeader);
                }
            }
        } catch (Exception e) {
            log.warn("Authorization 헤더 전파 중 오류 발생 (무시하고 진행): {}", e.getMessage());
        }

        // 2. Internal Key 헤더 추가
        if (internalApiKey != null && !internalApiKey.isEmpty()) {
            headers.set(HEADER_INTERNAL_KEY, internalApiKey);
        } else {
            log.warn("Internal API Key is missing in Manage Server configuration.");
        }

        return new HttpEntity<>(headers);
    }
}
