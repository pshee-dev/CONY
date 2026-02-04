package com.cony.manage.domain.room.repository;

import com.cony.manage.domain.room.entity.Room;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RoomRepository extends JpaRepository<Room, Long> {
    // 초대 코드로 방을 조회합니다.
    Optional<Room> findByRoomCode(String roomCode);
}
