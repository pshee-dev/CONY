package com.cony.manage.global.test;

import com.cony.manage.domain.gifticon.service.GifticonService;
import com.cony.manage.global.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Test", description = "테스트용 API")
@RestController
@RequestMapping("/v1/test/notifications")
@RequiredArgsConstructor
public class NotificationTestController {

    private final GifticonService gifticonService;

    @Operation(summary = "만료 임박 알림 테스트", description = "스케줄러 동작을 수동으로 트리거하여 만료 임박 알림을 전송합니다.")
    @PostMapping("/expiration")
    public ApiResponse<Void> triggerExpirationNotification() {
        gifticonService.sendExpirationNotifications();
        return ApiResponse.success("만료 임박 알림 전송 로직이 실행되었습니다.");
    }
}
