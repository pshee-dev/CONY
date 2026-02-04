package com.cony.manage.domain.room.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@Schema(description = "방 참여 요청 데이터")
public class RoomJoinRequestDto {

    @NotBlank(message = "참여 코드는 필수입니다.")
    @Schema(description = "방 초대 코드", example = "1a2b3c4d")
    private String roomCode;
}
