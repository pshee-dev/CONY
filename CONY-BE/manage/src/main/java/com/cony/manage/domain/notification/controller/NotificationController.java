package com.cony.manage.domain.notification.controller;

import com.cony.manage.domain.notification.dto.NotificationResponseDto;
import com.cony.manage.domain.notification.service.NotificationService;
import com.cony.manage.global.auth.annotation.AuthUser;
import com.cony.manage.global.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/manage/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ApiResponse<List<NotificationResponseDto>> getMyNotifications(@AuthUser Long userId) {
        return ApiResponse.success(notificationService.getMyNotifications(userId));
    }

    @PatchMapping("/{id}/read")
    public ApiResponse<Void> readNotification(@PathVariable Long id, @AuthUser Long userId) {
        notificationService.markAsRead(id, userId);
        return ApiResponse.success("알림 확인 처리되었습니다.");
    }

    @PatchMapping("/read-all")
    public ApiResponse<Void> readAllNotifications(@RequestBody List<Long> notificationIds, @AuthUser Long userId) {
        notificationService.markAllAsRead(notificationIds, userId);
        return ApiResponse.success("선택한 알림이 모두 읽음 처리되었습니다.");
    }
}
