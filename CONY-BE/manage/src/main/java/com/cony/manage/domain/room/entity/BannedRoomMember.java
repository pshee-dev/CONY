package com.cony.manage.domain.room.entity;

import com.cony.manage.domain.user.entity.User;
import com.cony.manage.global.entity.BaseTimeEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
@Table(name = "BANNED_ROOM_MEMBER", uniqueConstraints = {
        @UniqueConstraint(name = "uk_banned_member_room_id_user_id", columnNames = { "shared_room_id", "user_id" })
})
public class BannedRoomMember extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "banned_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "shared_room_id", nullable = false)
    private Room room;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // 생성 메서드
    public static BannedRoomMember create(Room room, User user) {
        return BannedRoomMember.builder()
                .room(room)
                .user(user)
                .build();
    }
}
