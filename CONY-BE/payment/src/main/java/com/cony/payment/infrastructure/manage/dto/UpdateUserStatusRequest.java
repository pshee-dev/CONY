package com.cony.payment.infrastructure.manage.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class UpdateUserStatusRequest {
    private String status;
    private int reportCount;
    private LocalDateTime suspensionEndAt;
}
