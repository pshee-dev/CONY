package com.cony.payment.global.interceptor;

import com.cony.payment.global.error.CustomException;
import com.cony.payment.global.error.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class InternalApiInterceptorTest {

    private InternalApiInterceptor interceptor;
    private final String VALID_API_KEY = "test-api-key";

    @BeforeEach
    void setUp() {
        interceptor = new InternalApiInterceptor();
        // Reflection을 사용하여 private 필드인 internalApiKey 설정
        ReflectionTestUtils.setField(interceptor, "internalApiKey", VALID_API_KEY);
    }

    @Test
    @DisplayName("유효한 내부 API 키가 헤더에 있으면 통과한다")
    void preHandle_withValidKey_shouldReturnTrue() throws Exception {
        // given
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("X-Internal-Key", VALID_API_KEY);
        MockHttpServletResponse response = new MockHttpServletResponse();

        // when
        boolean result = interceptor.preHandle(request, response, new Object());

        // then
        assertThat(result).isTrue();
    }

    @Test
    @DisplayName("내부 API 키가 헤더에 없으면 예외가 발생한다")
    void preHandle_withoutKey_shouldThrowException() {
        // given
        MockHttpServletRequest request = new MockHttpServletRequest();
        // Header not set
        MockHttpServletResponse response = new MockHttpServletResponse();

        // when & then
        assertThatThrownBy(() -> interceptor.preHandle(request, response, new Object()))
                .isInstanceOf(CustomException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.UNAUTHORIZED_ACCESS);
    }

    @Test
    @DisplayName("내부 API 키가 일치하지 않으면 예외가 발생한다")
    void preHandle_withInvalidKey_shouldThrowException() {
        // given
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("X-Internal-Key", "invalid-key");
        MockHttpServletResponse response = new MockHttpServletResponse();

        // when & then
        assertThatThrownBy(() -> interceptor.preHandle(request, response, new Object()))
                .isInstanceOf(CustomException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.UNAUTHORIZED_ACCESS);
    }

    @Test
    @DisplayName("서버에 내부 API 키가 설정되지 않았으면 예외가 발생한다")
    void preHandle_serverKeyNotConfigured_shouldThrowException() {
        // given
        InternalApiInterceptor unconfiguredInterceptor = new InternalApiInterceptor();
        // internalApiKey not set (null)

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("X-Internal-Key", VALID_API_KEY);
        MockHttpServletResponse response = new MockHttpServletResponse();

        // when & then
        assertThatThrownBy(() -> unconfiguredInterceptor.preHandle(request, response, new Object()))
                .isInstanceOf(CustomException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.INTERNAL_SERVER_ERROR);
    }
}
