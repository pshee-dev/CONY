package com.cony.payment.domain.test.controller;

import com.cony.payment.domain.sale.scheduler.AutoSaleScheduler;
import com.cony.payment.global.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@Tag(name = "Test", description = "테스트용 API")
@RestController
@RequestMapping("/v1/test")
@RequiredArgsConstructor
public class TestController {

    private final AutoSaleScheduler autoSaleScheduler;

    @Operation(summary = "자동판매 스케줄러 강제 실행 (시연용)", description = "Payment 서버의 자동판매 스케줄러를 즉시 실행합니다. (Manage 서버 연동 포함)")
    @PostMapping("/scheduler/auto-sale")
    public ApiResponse<Void> triggerAutoSaleScheduler() {
        log.info(">>>> [Test] Trigger Auto Sale Scheduler Started <<<<");

        autoSaleScheduler.runAutoSaleProcess();

        log.info(">>>> [Test] Trigger Auto Sale Scheduler Finished <<<<");
        return ApiResponse.success("자동판매 스케줄러가 실행되었습니다.");
    }
}
