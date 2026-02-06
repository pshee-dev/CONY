package com.cony.payment.infrastructure.manage.client;

import com.cony.payment.global.common.ApiResponse;
import com.cony.payment.global.error.CustomException;
import com.cony.payment.global.error.ErrorCode;
import com.cony.payment.infrastructure.manage.config.ManageServerProperties;
import com.cony.payment.infrastructure.manage.dto.AutoSaleTargetResponse;
import com.cony.payment.infrastructure.manage.dto.GifticonResponse;
import com.cony.payment.infrastructure.manage.dto.NearbyStoreIdsResponse;
import com.cony.payment.infrastructure.manage.dto.UpdateUserStatusRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Manage 서버 API 호출 클라이언트
 * - 기프티콘 정보 조회
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ManageClient {

    private final RestTemplate restTemplate;
    private final ManageServerProperties manageServerProperties;

    @Value("${internal.api.key}")
    private String internalApiKey;

    private static final String HEADER_INTERNAL_KEY = "X-Internal-Key";

    /**
     * 기프티콘 상세 정보 조회
     * 
     * @param gifticonId 기프티콘 ID
     * @return 기프티콘 정보
     */
    public GifticonResponse getGifticon(Long gifticonId) {
        String url = manageServerProperties.getGifticonUrl(gifticonId);
        log.info("Manage 서버 기프티콘 조회 요청: gifticonId={}, url={}", gifticonId, url);

        try {
            ResponseEntity<ApiResponse<GifticonResponse>> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    createHttpEntity(),
                    new ParameterizedTypeReference<ApiResponse<GifticonResponse>>() {
                    });

            if (response.getBody() != null && response.getBody().getData() != null) {
                log.info("Manage 서버 기프티콘 조회 성공: gifticonId={}", gifticonId);
                return response.getBody().getData();
            }

            throw new CustomException(ErrorCode.GIFTICON_NOT_FOUND);

        } catch (HttpClientErrorException.NotFound e) {
            log.warn("기프티콘을 찾을 수 없음: gifticonId={}", gifticonId);
            throw new CustomException(ErrorCode.GIFTICON_NOT_FOUND);

        } catch (HttpClientErrorException e) {
            log.error("Manage 서버 호출 실패: status={}, body={}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new CustomException(ErrorCode.INTERNAL_SERVER_ERROR);

        } catch (Exception e) {
            log.error("Manage 서버 통신 오류: gifticonId={}", gifticonId, e);
            throw new CustomException(ErrorCode.INTERNAL_SERVER_ERROR);
        }
    }

    /**
     * 기프티콘 존재 여부 확인
     * 
     * @param gifticonId 기프티콘 ID
     * @return 존재 여부
     */
    public boolean existsGifticon(Long gifticonId) {
        try {
            getGifticon(gifticonId);
            return true;
        } catch (CustomException e) {
            if (e.getErrorCode() == ErrorCode.GIFTICON_NOT_FOUND) {
                return false;
            }
            throw e;
        }
    }

    /**
     * 기프티콘 다건 조회 (ID 목록으로) - 배치 API 사용
     * 
     * @param gifticonIds 기프티콘 ID 목록
     * @return 기프티콘 정보 맵 (gifticonId -> GifticonResponse)
     */
    public Map<Long, GifticonResponse> getGifticons(List<Long> gifticonIds) {
        if (gifticonIds == null || gifticonIds.isEmpty()) {
            return Collections.emptyMap();
        }

        String url = UriComponentsBuilder.fromHttpUrl(manageServerProperties.getUrl())
                .path("/v1/gifticons/batch")
                .queryParam("ids", gifticonIds.stream().map(String::valueOf).collect(Collectors.joining(",")))
                .build()
                .toUriString();

        log.info("Manage 서버 기프티콘 일괄 조회 요청: count={}, url={}", gifticonIds.size(), url);

        try {
            ResponseEntity<ApiResponse<List<GifticonResponse>>> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    createHttpEntity(), // 헤더 포함 (필수는 아니지만 일관성 유지)
                    new ParameterizedTypeReference<ApiResponse<List<GifticonResponse>>>() {
                    });

            if (response.getBody() != null && response.getBody().getData() != null) {
                List<GifticonResponse> list = response.getBody().getData();
                log.info("Manage 서버 기프티콘 일괄 조회 성공: received={}", list.size());

                return list.stream()
                        .collect(Collectors.toMap(GifticonResponse::getGifticonId, g -> g));
            }

            return Collections.emptyMap();

        } catch (Exception e) {
            log.error("Manage 서버 기프티콘 일괄 조회 실패", e);
            return Collections.emptyMap();
        }
    }

    /**
     * 시스템 제안 대상 기프티콘 조회 (알림 필요)
     * - 유효기간 1달 이내인데 자동판매 미설정된 기프티콘
     * 
     * @return 시스템 제안 대상 기프티콘 목록
     */
    public List<AutoSaleTargetResponse> getAutoSaleTargetsWithNotification() {
        String url = manageServerProperties.getUrl() + "/v1/gifticons/auto-sale/with-notification";
        log.info("Manage 서버 시스템 제안 대상 조회 (알림 필요): url={}", url);

        try {
            ResponseEntity<ApiResponse<List<AutoSaleTargetResponse>>> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    createHttpEntity(),
                    new ParameterizedTypeReference<ApiResponse<List<AutoSaleTargetResponse>>>() {
                    });

            if (response.getBody() != null && response.getBody().getData() != null) {
                log.info("시스템 제안 대상 조회 성공 (알림 필요): count={}", response.getBody().getData().size());
                return response.getBody().getData();
            }

            return Collections.emptyList();

        } catch (Exception e) {
            log.error("시스템 제안 대상 조회 실패 (알림 필요)", e);
            return Collections.emptyList();
        }
    }

    /**
     * 자동판매 대상 기프티콘 조회 (알림 불필요 - 바로 판매 등록)
     * - 사용자가 직접 자동판매 설정한 기프티콘 (판매일 도래)
     * 
     * @return 자동판매 대상 기프티콘 목록
     */
    public List<AutoSaleTargetResponse> getAutoSaleTargetsWithoutNotification() {
        String url = manageServerProperties.getUrl() + "/v1/gifticons/auto-sale/without-notification";
        log.info("Manage 서버 자동판매 대상 조회 (알림 불필요): url={}", url);

        try {
            ResponseEntity<ApiResponse<List<AutoSaleTargetResponse>>> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    createHttpEntity(),
                    new ParameterizedTypeReference<ApiResponse<List<AutoSaleTargetResponse>>>() {
                    });

            if (response.getBody() != null && response.getBody().getData() != null) {
                log.info("자동판매 대상 조회 성공 (알림 불필요): count={}", response.getBody().getData().size());
                return response.getBody().getData();
            }

            return Collections.emptyList();

        } catch (Exception e) {
            log.error("자동판매 대상 조회 실패 (알림 불필요)", e);
            return Collections.emptyList();
        }
    }

    /**
     * 자동판매 처리 완료 표시
     * - 판매 등록 완료 후 Manage 서버의 자동판매 설정 초기화
     * 
     * @param gifticonId 기프티콘 ID
     */
    public void markAutoSaleProcessed(Long gifticonId) {
        String url = manageServerProperties.getUrl() + "/v1/gifticons/" + gifticonId + "/auto-sale/processed";
        log.info("Manage 서버 자동판매 처리 완료 표시: gifticonId={}, url={}", gifticonId, url);

        try {
            restTemplate.postForEntity(url, createHttpEntity(), ApiResponse.class);
            log.info("자동판매 처리 완료 표시 성공: gifticonId={}", gifticonId);

        } catch (Exception e) {
            log.error("자동판매 처리 완료 표시 실패: gifticonId={}", gifticonId, e);
        }
    }

    /**
     * 현재 위치 기반 거리별 매장 ID 목록 조회
     * 
     * @param latitude  위도
     * @param longitude 경도
     * @return 거리 구간별(200m, 500m, 1000m) 매장 ID 리스트
     */
    public NearbyStoreIdsResponse getNearbyStoreIds(double latitude, double longitude) {
        String baseUrl = manageServerProperties.getUrl() + "/v1/stores/nearby";
        String url = UriComponentsBuilder.fromHttpUrl(baseUrl)
                .queryParam("latitude", latitude)
                .queryParam("longitude", longitude)
                .toUriString();

        log.info("Manage 서버 주변 매장 ID 조회 요청: lat={}, lon={}, url={}", latitude, longitude, url);

        try {
            ResponseEntity<ApiResponse<NearbyStoreIdsResponse>> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    createHttpEntity(),
                    new ParameterizedTypeReference<ApiResponse<NearbyStoreIdsResponse>>() {
                    });

            if (response.getBody() != null && response.getBody().getData() != null) {
                NearbyStoreIdsResponse data = response.getBody().getData();
                log.info("주변 매장 조회 성공: 200m({}개), 500m({}개), 1km({}개)",
                        data.getWithin200().size(),
                        data.getWithin500().size(),
                        data.getWithin1000().size());

                return data;
            }

            // 데이터가 없으면 빈 객체 반환 (Null Pointer 방지)
            return new NearbyStoreIdsResponse(
                    Collections.emptyList(),
                    Collections.emptyList(),
                    Collections.emptyList());
        } catch (Exception e) {
            log.error("주변 매장 ID 조회 실패: lat={}, lon={}", latitude, longitude, e);
            // 비즈니스 로직에 따라 빈 리스트를 줄지, 예외를 던질지 결정 (여기선 빈 리스트 반환으로 처리)
            return new NearbyStoreIdsResponse(
                    Collections.emptyList(),
                    Collections.emptyList(),
                    Collections.emptyList());
        }
    }

    /**
     * 기프티콘 상태 변경 요청
     * Manage 서버의 내부 API를 호출하여 기프티콘 상태를 변경합니다.
     * 판매 시작(ON_SALE), 취소(NOT_USED) 등의 상태 동기화에 사용됩니다.
     * 
     * @param gifticonId 기프티콘 ID
     * @param status     변경할 상태 문자열 (ON_SALE, NOT_USED 등)
     */
    public void updateGifticonStatus(Long gifticonId, String status) {
        String url = manageServerProperties.getUrl() + "/v1/gifticons/" + gifticonId + "/status?status=" + status;
        log.info("Manage 서버 기프티콘 상태 변경 요청: gifticonId={}, status={}", gifticonId, status);

        try {
            restTemplate.exchange(url, HttpMethod.PUT, createHttpEntityWithInternalKey(), Void.class);
            log.info("Manage 서버 기프티콘 상태 변경 성공");
        } catch (Exception e) {
            log.error("Manage 서버 기프티콘 상태 변경 실패", e);
            // 중요한 상태 동기화이므로 예외를 던지는 것이 좋을 수 있음
            throw new CustomException(ErrorCode.INTERNAL_SERVER_ERROR);
        }
    }

    /**
     * 기프티콘 소유권 이전 요청
     * Manage 서버의 내부 API를 호출하여 기프티콘의 소유권을 변경합니다.
     * 구매가 완료된 후 호출되며, 소유자 변경 및 보관함 이동이 수행됩니다.
     * 
     * @param gifticonId 기프티콘 ID
     * @param newUserId  새로운 소유자 ID
     */
    public void transferGifticonOwnership(Long gifticonId, Long newUserId) {
        String url = manageServerProperties.getUrl() + "/v1/gifticons/" + gifticonId + "/transfer";
        log.info("Manage 서버 기프티콘 소유권 이전 요청: gifticonId={}, newUserId={}", gifticonId, newUserId);

        Map<String, Long> body = Map.of("newUserId", newUserId);

        try {
            restTemplate.exchange(url, HttpMethod.PUT, createHttpEntityWithInternalKey(body), Void.class);
            log.info("Manage 서버 기프티콘 소유권 이전 성공");
        } catch (Exception e) {
            log.error("Manage 서버 기프티콘 소유권 이전 실패", e);
            throw new CustomException(ErrorCode.INTERNAL_SERVER_ERROR);
        }
    }

    /**
     * Manage 서버 유저 상태 동기화
     * 신고 승인/정지 해제 시 Manage 서버의 유저 상태를 동기화합니다.
     * 실패 시 예외를 전파하지 않고 로그만 남깁니다.
     */
    public void updateUserStatus(Long userId, String status, int reportCount, java.time.LocalDateTime suspensionEndAt) {
        String url = manageServerProperties.getUrl() + "/v1/users/" + userId + "/status";
        log.info("Manage 서버 유저 상태 동기화 요청: userId={}, status={}", userId, status);

        UpdateUserStatusRequest body = new UpdateUserStatusRequest(status, reportCount, suspensionEndAt);

        try {
            restTemplate.exchange(url, HttpMethod.PUT, createHttpEntityWithInternalKey(body), Void.class);
            log.info("Manage 서버 유저 상태 동기화 성공: userId={}", userId);
        } catch (Exception e) {
            log.warn("Manage 서버 유저 상태 동기화 실패: userId={}", userId, e);
        }
    }

    /**
     * 현재 요청의 Authorization 헤더를 포함한 HttpEntity 생성
     */
    private HttpEntity<?> createHttpEntity() {
        return createHttpEntityWithInternalKey(null);
    }

    private HttpEntity<?> createHttpEntityWithInternalKey() {
        return createHttpEntityWithInternalKey(null);
    }

    private <T> HttpEntity<T> createHttpEntityWithInternalKey(T body) {
        HttpHeaders headers = new HttpHeaders();
        // 1. Authorization 헤더 전파 (기존 로직 유지)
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
            log.warn("Authorization 헤더 전파 중 오류 발생: {}", e.getMessage());
        }

        // 2. Internal Key 헤더 추가
        if (internalApiKey != null && !internalApiKey.isEmpty()) {
            headers.set(HEADER_INTERNAL_KEY, internalApiKey);
        } else {
            log.warn("Internal API Key is missing in Payment Server configuration.");
        }

        return new HttpEntity<>(body, headers);
    }
}
