package com.cony.manage.domain.room.repository;

import com.cony.manage.domain.room.entity.BannedRoomMember;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BannedRoomMemberRepository extends JpaRepository<BannedRoomMember, Long> {

    // 특정 방에서 멤버가 차단되었는지 확인
    boolean existsByRoomIdAndUserId(Long roomId, Long userId);

    // 방 삭제 시 해당 방의 차단 목록 전체 삭제
    void deleteAllByRoomId(Long roomId);
}
