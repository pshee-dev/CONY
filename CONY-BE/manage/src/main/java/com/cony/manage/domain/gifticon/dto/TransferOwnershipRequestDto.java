package com.cony.manage.domain.gifticon.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class TransferOwnershipRequestDto {
    private Long newUserId;
}
