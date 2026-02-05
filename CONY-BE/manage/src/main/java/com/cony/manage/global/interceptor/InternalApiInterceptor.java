package com.cony.manage.global.interceptor;

import com.cony.manage.global.error.CustomException;
import com.cony.manage.global.error.ErrorCode;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * 내부 API 호출 보안 인터셉터
 * <p>
 * Payment 서버 등 내부 마이크로서비스 간의 통신 시 보안을 위해 사용됩니다.
 * HTTP 헤더 'X-Internal-Key'에 포함된 사전 공유 키(Pre-shared Key)를 검증합니다.
 * </p>
 */
@Slf4j
@Component
public class InternalApiInterceptor implements HandlerInterceptor {

    @Value("${internal.api.key}")
    private String internalApiKey;

    private static final String HEADER_INTERNAL_KEY = "X-Internal-Key";

    /**
     * 요청 전처리 (Pre-Handle)
     * <p>
     * 컨트롤러 핸들러 실행 전에 호출되어 헤더의 내부 API 키를 검증합니다.
     * 키가 일치하지 않거나 설정되어 있지 않으면 예외를 발생시킵니다.
     * </p>
     */
    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws Exception {
        String requestKey = request.getHeader(HEADER_INTERNAL_KEY);

        if (internalApiKey == null || internalApiKey.isEmpty()) {
            log.error("Internal API Key is not configured on server.");
            throw new CustomException(ErrorCode.INTERNAL_SERVER_ERROR);
        }

        if (requestKey == null || !requestKey.equals(internalApiKey)) {
            log.warn("Unauthorized internal API access attempt. IP: {}, URI: {}", request.getRemoteAddr(),
                    request.getRequestURI());
            throw new CustomException(ErrorCode.UNAUTHORIZED_ACCESS);
        }

        return true;
    }
}
