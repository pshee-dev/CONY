package com.cony.manage.infrastructure.payment.client;

import com.cony.manage.global.common.ApiResponse;
import com.cony.manage.infrastructure.payment.config.PaymentServerProperties;
import com.cony.manage.infrastructure.payment.dto.OnSaleCountResponseDto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaymentClientTest {

        @Mock
        private RestTemplate restTemplate;

        @Mock
        private PaymentServerProperties paymentServerProperties;

        @InjectMocks
        private PaymentClient paymentClient;

        private static final String TEST_API_KEY = "test-internal-key";
        private static final String HEADER_INTERNAL_KEY = "X-Internal-Key";

        @BeforeEach
        void setUp() {
                // @Value로 주입되는 필드 값을 ReflectionTestUtils로 설정
                ReflectionTestUtils.setField(paymentClient, "internalApiKey", TEST_API_KEY);
        }

        @Test
        @DisplayName("판매중 개수 조회 요청 시 X-Internal-Key 헤더가 포함되어야 한다")
        void getOnSaleCount_ShouldIncludeInternalKeyHeader() {
                // given
                Long userId = 1L;
                String mockUrl = "http://payment-server/v1/users/1/sales/on-sale/count";

                when(paymentServerProperties.getOnSaleCountUrl(userId)).thenReturn(mockUrl);

                ApiResponse<OnSaleCountResponseDto> mockResponse = ApiResponse.success("Successful",
                                new OnSaleCountResponseDto(5L));
                when(restTemplate.exchange(
                                eq(mockUrl),
                                eq(HttpMethod.GET),
                                any(HttpEntity.class),
                                any(ParameterizedTypeReference.class))).thenReturn(ResponseEntity.ok(mockResponse));

                // when
                paymentClient.getOnSaleCount(userId);

                // then
                ArgumentCaptor<HttpEntity> httpEntityCaptor = ArgumentCaptor.forClass(HttpEntity.class);
                verify(restTemplate).exchange(
                                eq(mockUrl),
                                eq(HttpMethod.GET),
                                httpEntityCaptor.capture(),
                                any(ParameterizedTypeReference.class));

                HttpEntity capturedEntity = httpEntityCaptor.getValue();
                assertThat(capturedEntity.getHeaders().containsKey(HEADER_INTERNAL_KEY)).isTrue();
                assertThat(capturedEntity.getHeaders().getFirst(HEADER_INTERNAL_KEY)).isEqualTo(TEST_API_KEY);
        }

        @Test
        @DisplayName("판매 존재 여부 확인 요청 시 X-Internal-Key 헤더가 포함되어야 한다")
        void isSaleExists_ShouldIncludeInternalKeyHeader() {
                // given
                Long gifticonId = 100L;
                String mockUrl = "http://payment-server/sales/by-gifticon/100/exists";

                when(paymentServerProperties.getCheckSaleExistsUrl(gifticonId)).thenReturn(mockUrl);

                ApiResponse<Boolean> mockResponse = ApiResponse.success("Exists", true);
                when(restTemplate.exchange(
                                eq(mockUrl),
                                eq(HttpMethod.GET),
                                any(HttpEntity.class),
                                any(ParameterizedTypeReference.class))).thenReturn(ResponseEntity.ok(mockResponse));

                // when
                paymentClient.isSaleExists(gifticonId);

                // then
                ArgumentCaptor<HttpEntity> httpEntityCaptor = ArgumentCaptor.forClass(HttpEntity.class);
                verify(restTemplate).exchange(
                                eq(mockUrl),
                                eq(HttpMethod.GET),
                                httpEntityCaptor.capture(),
                                any(ParameterizedTypeReference.class));

                HttpEntity capturedEntity = httpEntityCaptor.getValue();
                assertThat(capturedEntity.getHeaders().containsKey(HEADER_INTERNAL_KEY)).isTrue();
                assertThat(capturedEntity.getHeaders().getFirst(HEADER_INTERNAL_KEY)).isEqualTo(TEST_API_KEY);
        }
}
