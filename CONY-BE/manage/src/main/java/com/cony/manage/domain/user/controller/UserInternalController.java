package com.cony.manage.domain.user.controller;

import com.cony.manage.domain.user.dto.UpdateUserStatusRequestDto;
import com.cony.manage.domain.user.enums.UserStatus;
import com.cony.manage.domain.user.service.UserService;
import com.cony.manage.global.common.ApiResponse;
import io.swagger.v3.oas.annotations.Hidden;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@Hidden
@RestController
@RequestMapping("/v1/users")
@RequiredArgsConstructor
public class UserInternalController {

    private final UserService userService;

    @PutMapping("/{userId}/status")
    public ApiResponse<Void> updateUserStatus(
            @PathVariable Long userId,
            @RequestBody UpdateUserStatusRequestDto request) {
        userService.updateUserStatus(
                userId,
                UserStatus.valueOf(request.getStatus()),
                request.getReportCount(),
                request.getSuspensionEndAt());
        return ApiResponse.success("유저 상태가 동기화되었습니다.");
    }
}
