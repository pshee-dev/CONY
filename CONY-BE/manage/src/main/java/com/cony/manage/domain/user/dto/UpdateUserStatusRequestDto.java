package com.cony.manage.domain.user.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Getter
@NoArgsConstructor
public class UpdateUserStatusRequestDto {
    private String status;
    private int reportCount;
    private LocalDateTime suspensionEndAt;
}
