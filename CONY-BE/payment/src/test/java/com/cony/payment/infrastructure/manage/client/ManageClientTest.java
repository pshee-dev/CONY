package com.cony.payment.infrastructure.manage.client;

import com.cony.payment.infrastructure.manage.config.ManageServerProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpMethod;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestTemplate;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpEntity;
import static org.assertj.core.api.Assertions.assertThat;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class ManageClientTest {

    @InjectMocks
    private ManageClient manageClient;

    @Mock
    private RestTemplate restTemplate;

    @Mock
    private ManageServerProperties manageServerProperties;

    private final String MANAGE_URL = "http://localhost:8080";
    private final String API_KEY = "test-key";

    @BeforeEach
    void setUp() {
        given(manageServerProperties.getUrl()).willReturn(MANAGE_URL);
        ReflectionTestUtils.setField(manageClient, "internalApiKey", API_KEY);
    }

    @Test
    @DisplayName("기프티콘 상태 변경 요청 성공 - URL 및 메서드 검증")
    void updateGifticonStatus_success() {
        // given
        Long gifticonId = 1L;
        String status = "ON_SALE";
        String expectedUrl = MANAGE_URL + "/v1/gifticons/" + gifticonId + "/status?status=" + status;

        // when
        manageClient.updateGifticonStatus(gifticonId, status);

        // then
        ArgumentCaptor<HttpEntity> httpEntityCaptor = ArgumentCaptor.forClass(HttpEntity.class);
        verify(restTemplate).exchange(
                eq(expectedUrl),
                eq(HttpMethod.PUT),
                httpEntityCaptor.capture(),
                eq(Void.class));

        HttpEntity capturedEntity = httpEntityCaptor.getValue();
        assertThat(capturedEntity.getHeaders().containsKey("X-Internal-Key")).isTrue();
        assertThat(capturedEntity.getHeaders().getFirst("X-Internal-Key")).isEqualTo(API_KEY);
    }

    @Test
    @DisplayName("기프티콘 소유권 이전 요청 성공 - URL 및 Body 검증")
    void transferGifticonOwnership_success() {
        // given
        Long gifticonId = 1L;
        Long newUserId = 100L;
        String expectedUrl = MANAGE_URL + "/v1/gifticons/" + gifticonId + "/transfer";

        // when
        manageClient.transferGifticonOwnership(gifticonId, newUserId);

        // then
        ArgumentCaptor<HttpEntity> httpEntityCaptor = ArgumentCaptor.forClass(HttpEntity.class);
        verify(restTemplate).exchange(
                eq(expectedUrl),
                eq(HttpMethod.PUT),
                httpEntityCaptor.capture(),
                eq(Void.class));

        HttpEntity capturedEntity = httpEntityCaptor.getValue();
        assertThat(capturedEntity.getHeaders().containsKey("X-Internal-Key")).isTrue();
        assertThat(capturedEntity.getHeaders().getFirst("X-Internal-Key")).isEqualTo(API_KEY);
    }
}
