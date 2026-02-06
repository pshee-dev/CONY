package com.cony.manage.domain.room.repository;

import com.cony.manage.domain.room.entity.RoomMember;
import com.cony.manage.domain.room.enums.RoomRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface RoomMemberRepository extends JpaRepository<RoomMember, Long> {

    @Query("SELECT rm FROM RoomMember rm JOIN FETCH rm.room r WHERE rm.user.id = :userId")
    List<RoomMember> findAllByUserId(@Param("userId") Long userId);

    boolean existsByRoomIdAndUserId(Long roomId, Long userId);

    Optional<RoomMember> findByRoomIdAndUserId(Long roomId, Long userId);

    @Query("SELECT rm.room.id, COUNT(rm) FROM RoomMember rm WHERE rm.room.id IN :roomIds GROUP BY rm.room.id")
    List<Object[]> countMembersByRoomIds(@Param("roomIds") List<Long> roomIds);

    // 방의 모든 멤버를 조회합니다 (User 정보 페치 조인).
    @Query("SELECT rm FROM RoomMember rm JOIN FETCH rm.user WHERE rm.room.id = :roomId")
    List<RoomMember> findAllByRoomId(@Param("roomId") Long roomId);

    /**
     * 사용자가 참여 중인 공유방 개수 조회 (마이페이지용)
     */
    long countByUserId(Long userId);

    /**
     * 사용자가 특정 역할로 공유방에 참여 중인지 확인 (탈퇴 검증용)
     */
    boolean existsByUserIdAndRole(Long userId, RoomRole role);

    /**
     * 사용자가 특정 역할로 기본방을 제외한 공유방에 참여 중인지 확인 (탈퇴 검증용)
     */
    @Query("SELECT CASE WHEN COUNT(rm) > 0 THEN true ELSE false END " +
           "FROM RoomMember rm WHERE rm.user.id = :userId AND rm.role = :role AND rm.room.isDefault = false")
    boolean existsByUserIdAndRoleAndRoomIsDefaultFalse(@Param("userId") Long userId, @Param("role") RoomRole role);

    // 방에 참여 중인 멤버 수를 조회합니다 (정원 초과 확인용).
    long countByRoomId(Long roomId);

    // 방의 모든 멤버를 삭제합니다 (방 삭제 시 사용).
    void deleteAllByRoomId(Long roomId);
}
