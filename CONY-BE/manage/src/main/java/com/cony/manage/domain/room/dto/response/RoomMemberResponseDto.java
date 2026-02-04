package com.cony.manage.domain.room.dto.response;

import com.cony.manage.domain.room.entity.RoomMember;
import com.cony.manage.domain.room.enums.RoomRole;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@Schema(description = "방 멤버 정보 응답")
public class RoomMemberResponseDto {

    @Schema(description = "멤버 ID (RoomMember PK)", example = "1")
    private Long memberId;

    @Schema(description = "사용자 ID (User PK)", example = "10")
    private Long userId;

    @Schema(description = "사용자 이름(닉네임)", example = "김싸피")
    private String name;

    @Schema(description = "프로필 이미지 URL", example = "https://example.com/image.jpg")
    private String profileImageUrl;

    @Schema(description = "방 내 역할 (OWNER, MEMBER)", example = "MEMBER")
    private RoomRole role;

    public static RoomMemberResponseDto from(RoomMember roomMember) {
        return RoomMemberResponseDto.builder()
                .memberId(roomMember.getId())
                .userId(roomMember.getUser().getId())
                .name(roomMember.getUser().getName())
                .profileImageUrl(roomMember.getUser().getProfileImageUrl())
                .role(roomMember.getRole())
                .build();
    }
}
