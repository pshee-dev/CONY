package com.cony.payment.domain.payment.controller;

import com.cony.payment.domain.payment.controller.docs.PaymentControllerDocs;
import com.cony.payment.domain.payment.dto.PaymentReadyRequest;
import com.cony.payment.domain.payment.service.PaymentService;
import com.cony.payment.global.auth.annotation.AuthUser;
import com.cony.payment.global.common.ApiResponse;
import com.cony.payment.infrastructure.kakaopay.dto.KakaoPayApproveResponse;
import com.cony.payment.infrastructure.kakaopay.dto.KakaoPayReadyResponse;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.io.IOException;

@Slf4j
@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
public class PaymentController implements PaymentControllerDocs {

    private final PaymentService paymentService;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Override
    @PostMapping("/ready")
    public ApiResponse<KakaoPayReadyResponse> ready(
            @Valid @RequestBody PaymentReadyRequest request,
            @AuthUser Long userId) {
        log.info("결제 준비 요청: userId={}, amount={}", userId, request.getAmount());

        KakaoPayReadyResponse response = paymentService.ready(userId, request.getAmount());

        return ApiResponse.success("결제 준비가 완료되었습니다.", response);
    }

    @Override
    @GetMapping("/approve")
    public void approve(
            @RequestParam("pg_token") String pgToken,
            @RequestParam("partner_order_id") String partnerOrderId,
            @RequestHeader(value = "User-Agent", required = false) String userAgent,
            HttpServletResponse response) throws IOException {

        log.info("결제 승인 요청: pgToken={}, orderId={}, userAgent={}", pgToken, partnerOrderId, userAgent);

        try {
            KakaoPayApproveResponse approveResponse = paymentService.payApprove(pgToken, partnerOrderId);
            
            // 앱(React Native)인지 웹인지 구분
            boolean isApp = userAgent != null && (userAgent.contains("ReactNative") || userAgent.contains("ConyApp"));
            
            if (isApp) {
                // 앱 전용: 앱에서 감지 가능한 특정 경로로 리다이렉트 (pg_token 포함)
                String appRedirectUrl = String.format("%s/payment/success?pg_token=%s&partner_order_id=%s&amount=%d",
                        frontendUrl, pgToken, partnerOrderId, approveResponse.getAmount().getTotal());
                log.info("앱 전용 리다이렉트: {}", appRedirectUrl);
                response.sendRedirect(appRedirectUrl);
            } else {
                // 웹 전용: 루트 페이지로 리다이렉트 (status=success)
                response.sendRedirect(frontendUrl + "/?status=success&orderId=" + partnerOrderId + "&amount=" + approveResponse.getAmount().getTotal());
            }
            
        } catch (Exception e) {
            log.error("결제 승인 실패", e);
            
            // 앱인지 웹인지 구분
            boolean isApp = userAgent != null && (userAgent.contains("ReactNative") || userAgent.contains("ConyApp"));
            
            if (isApp) {
                // 앱 전용: 앱에서 감지 가능한 특정 경로로 리다이렉트
                String appRedirectUrl = String.format("%s/payment/fail?partner_order_id=%s",
                        frontendUrl, partnerOrderId != null ? partnerOrderId : "");
                log.info("앱 전용 실패 리다이렉트: {}", appRedirectUrl);
                response.sendRedirect(appRedirectUrl);
            } else {
                // 웹 전용: 루트 페이지로 리다이렉트 (status=fail)
                response.sendRedirect(frontendUrl + "/?status=fail");
            }
        }
    }

    @Override
    @GetMapping("/cancel")
    public void cancel(
            @RequestParam(value = "partner_order_id", required = false) String partnerOrderId,
            @RequestHeader(value = "User-Agent", required = false) String userAgent,
            HttpServletResponse response) throws IOException {
        log.info("결제 취소: orderId={}, userAgent={}", partnerOrderId, userAgent);

        if (partnerOrderId != null) {
            paymentService.cancel(partnerOrderId);
        }

        // 앱인지 웹인지 구분
        boolean isApp = userAgent != null && (userAgent.contains("ReactNative") || userAgent.contains("ConyApp"));
        
        if (isApp) {
            // 앱 전용: 앱에서 감지 가능한 특정 경로로 리다이렉트
            String appRedirectUrl = String.format("%s/payment/cancel?partner_order_id=%s",
                    frontendUrl, partnerOrderId != null ? partnerOrderId : "");
            log.info("앱 전용 취소 리다이렉트: {}", appRedirectUrl);
            response.sendRedirect(appRedirectUrl);
        } else {
            // 웹 전용: 루트 페이지로 리다이렉트
            response.sendRedirect(frontendUrl + "/?status=cancel");
        }
    }

    @Override
    @GetMapping("/fail")
    public void fail(
            @RequestParam(value = "partner_order_id", required = false) String partnerOrderId,
            @RequestHeader(value = "User-Agent", required = false) String userAgent,
            HttpServletResponse response) throws IOException {
        log.info("결제 실패: orderId={}, userAgent={}", partnerOrderId, userAgent);

        if (partnerOrderId != null) {
            paymentService.fail(partnerOrderId);
        }

        // 앱인지 웹인지 구분
        boolean isApp = userAgent != null && (userAgent.contains("ReactNative") || userAgent.contains("ConyApp"));
        
        if (isApp) {
            // 앱 전용: 앱에서 감지 가능한 특정 경로로 리다이렉트
            String appRedirectUrl = String.format("%s/payment/fail?partner_order_id=%s",
                    frontendUrl, partnerOrderId != null ? partnerOrderId : "");
            log.info("앱 전용 실패 리다이렉트: {}", appRedirectUrl);
            response.sendRedirect(appRedirectUrl);
        } else {
            // 웹 전용: 루트 페이지로 리다이렉트
            response.sendRedirect(frontendUrl + "/?status=fail");
        }
    }
}