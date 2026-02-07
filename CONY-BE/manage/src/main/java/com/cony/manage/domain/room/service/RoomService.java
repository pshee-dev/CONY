package com.cony.manage.domain.room.service;

import com.cony.manage.domain.gifticon.entity.Gifticon;
import com.cony.manage.domain.gifticon.enums.GifticonStatus;
import com.cony.manage.domain.gifticon.repository.GifticonRepository;
import com.cony.manage.domain.room.dto.request.RoomCreateRequestDto;
import com.cony.manage.domain.room.dto.request.RoomJoinRequestDto;
import com.cony.manage.domain.room.dto.request.RoomUpdateRequestDto;
import com.cony.manage.domain.room.dto.response.GifticonRoomResponseDto;
import com.cony.manage.domain.room.dto.response.RoomMemberResponseDto;
import com.cony.manage.domain.room.dto.response.RoomResponseDto;
import com.cony.manage.domain.room.entity.Room;
import com.cony.manage.domain.room.entity.RoomMember;
import com.cony.manage.domain.room.entity.BannedRoomMember;
import com.cony.manage.domain.room.enums.GifticonSearchStatus;
import com.cony.manage.domain.room.enums.RoomRole;
import com.cony.manage.domain.room.repository.RoomMemberRepository;
import com.cony.manage.domain.room.repository.RoomRepository;
import com.cony.manage.domain.room.repository.BannedRoomMemberRepository;
import com.cony.manage.domain.user.entity.User;
import com.cony.manage.domain.user.repository.UserRepository;
import com.cony.manage.domain.gifticon.repository.GifticonImageRepository;
import com.cony.manage.domain.gifticon.enums.ImageType;
import com.cony.manage.infrastructure.image.FileUploader;
import com.cony.manage.global.error.CustomException;
import com.cony.manage.global.error.ErrorCode;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RoomService {

    private final RoomRepository roomRepository;
    private final RoomMemberRepository roomMemberRepository;
    private final BannedRoomMemberRepository bannedRoomMemberRepository;
    private final UserRepository userRepository;
    private final GifticonRepository gifticonRepository;
    private final GifticonImageRepository gifticonImageRepository;
    private final FileUploader fileUploader;

    // 내 방 목록 조회
    public List<RoomResponseDto> getMyRooms(Long userId) {
        List<RoomMember> members = roomMemberRepository.findAllByUserId(userId);

        if (members.isEmpty()) {
            return List.of();
        }

        List<Long> roomIds = members.stream()
                .map(rm -> rm.getRoom().getId())
                .collect(Collectors.toList());

        Map<Long, Integer> memberCountMap = roomMemberRepository.countMembersByRoomIds(roomIds).stream()
                .collect(Collectors.toMap(
                        result -> (Long) result[0],
                        result -> ((Long) result[1]).intValue()));

        // 정렬: 최신순 (생성일 기준 내림차순)
        return members.stream()
                .sorted(Comparator.comparing((RoomMember rm) -> rm.getRoom().getCreatedAt()).reversed())
                .map(rm -> {
                    Room room = rm.getRoom();
                    int count = memberCountMap.getOrDefault(room.getId(), 0);
                    boolean isOwner = room.getOwner().getId().equals(userId);
                    return RoomResponseDto.of(room, count, List.of(), isOwner);
                })
                .collect(Collectors.toList());
    }

    @Transactional
    public Long createRoom(Long userId, RoomCreateRequestDto requestDto) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));

        Room room = Room.builder()
                .name(requestDto.getName())
                .owner(user)
                .roomCode(UUID.randomUUID().toString().substring(0, 8))
                .maxMembers(10) // 기본값 10명 설정
                .build();

        roomRepository.save(room);

        RoomMember roomMember = RoomMember.builder()
                .room(room)
                .user(user)
                .role(RoomRole.OWNER)
                .build();

        roomMemberRepository.save(roomMember);

        return room.getId();
    }

    @Transactional
    public void updateRoomName(Long userId, Long roomId, RoomUpdateRequestDto requestDto) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));

        if (!room.getOwner().getId().equals(userId)) {
            throw new CustomException(ErrorCode.ACCESS_DENIED);
        }

        room.updateName(requestDto.getName());
    }

    // 방 참여 (초대 코드 입력)
    @Transactional
    public Long joinRoom(Long userId, RoomJoinRequestDto requestDto) {
        // 초대 코드로 방을 찾습니다. 없으면 에러 발생.
        Room room = roomRepository.findByRoomCode(requestDto.getRoomCode())
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_NOT_FOUND));

        // 이미 참여 중인 사용자인지 확인합니다.
        if (roomMemberRepository.existsByRoomIdAndUserId(room.getId(), userId)) {
            throw new CustomException(ErrorCode.ALREADY_JOINED_ROOM);
        }

        // 기본 방에는 참여 불가
        if (Boolean.TRUE.equals(room.getIsDefault())) {
            throw new CustomException(ErrorCode.CANNOT_INVITE_TO_DEFAULT_ROOM);
        }

        // 강퇴(차단)된 사용자인지 확인합니다.
        if (bannedRoomMemberRepository.existsByRoomIdAndUserId(room.getId(), userId)) {
            throw new CustomException(ErrorCode.BANNED_USER_IN_ROOM);
        }

        // 방 정원 초과 여부를 확인합니다.
        long memberCount = roomMemberRepository.countByRoomId(room.getId());
        if (memberCount >= room.getMaxMembers()) {
            throw new CustomException(ErrorCode.ROOM_FULL);
        }

        // 사용자 정보를 가져옵니다.
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND));

        // 방 참여 정보를 생성하고 저장합니다 (기본 롤: MEMBER).
        RoomMember roomMember = RoomMember.builder()
                .room(room)
                .user(user)
                .role(RoomRole.MEMBER)
                .build();

        roomMemberRepository.save(roomMember);

        return room.getId();
    }

    public RoomResponseDto getRoomDetail(Long userId, Long roomId) {
        RoomMember member = checkRoomAccess(userId, roomId);
        Room room = member.getRoom();
        boolean isOwner = member.getRole() == RoomRole.OWNER;
        return RoomResponseDto.of(room, 1, List.of(), isOwner);
    }

    // 방 멤버 목록 조회
    public List<RoomMemberResponseDto> getRoomMembers(Long userId, Long roomId) {
        // 접근 권한 확인
        checkRoomAccess(userId, roomId);

        // 방 멤버 조회 (User 정보 포함)
        List<RoomMember> members = roomMemberRepository.findAllByRoomId(roomId);

        return members.stream()
                .map(RoomMemberResponseDto::from)
                .collect(Collectors.toList());
    }

    public Page<GifticonRoomResponseDto> getGifticonsInRoom(Long userId, Long roomId,
            GifticonSearchStatus status,
            String keyword,
            Pageable pageable) {
        checkRoomAccess(userId, roomId);

        Specification<Gifticon> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // 1. 방 ID
            predicates.add(cb.equal(root.get("room").get("id"), roomId)); // Room.id (shared_room_id)

            // 2. 키워드 검색
            if (keyword != null && !keyword.isBlank()) {
                String likePattern = "%" + keyword + "%";
                predicates.add(cb.or(
                        cb.like(root.get("brandName"), likePattern),
                        cb.like(root.get("productName"), likePattern)));
            }

            // 3. 삭제된 기프티콘 제외
            predicates.add(cb.isFalse(root.get("isDeleted")));

            // 3. 상태 필터링
            if (status != null) {
                switch (status) {
                    case AVAILABLE:
                        // 사용 가능: (NOT_USED, IN_USE) 상태이고 만료되지 않음
                        predicates.add(root.get("status").in(
                                GifticonStatus.NOT_USED,
                                GifticonStatus.IN_USE));
                        predicates.add(cb.greaterThanOrEqualTo(root.get("expiryDate"), LocalDate.now()));
                        break;
                    case USED:
                        // 사용 완료: USED 상태이거나 만료됨
                        Predicate isUsed = cb.equal(root.get("status"), GifticonStatus.USED);
                        Predicate isExpired = cb.lessThan(root.get("expiryDate"), LocalDate.now());
                        predicates.add(cb.or(isUsed, isExpired));
                        break;
                    case ALL:
                    default:
                        break;
                }
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<Gifticon> gifticons = gifticonRepository.findAll(spec, pageable);

        if (gifticons.isEmpty()) {
            return Page.empty(pageable);
        }

        List<Long> gifticonIds = gifticons.getContent().stream()
                .map(Gifticon::getId)
                .collect(Collectors.toList());

        // THUMBNAIL 이미지 먼저 조회
        Map<Long, String> thumbnailMap = gifticonImageRepository.findAllByGifticonIdIn(gifticonIds, ImageType.THUMBNAIL)
                .stream()
                .filter(img -> img.getS3Key() != null && !img.getS3Key().isEmpty())
                .collect(Collectors.toMap(
                        img -> img.getGifticon().getId(),
                        img -> fileUploader.getPresignedUrl(img.getS3Key()),
                        (existing, replacement) -> existing));

        // THUMBNAIL이 없는 경우 ORIGINAL 이미지 사용
        Map<Long, String> originalMap = gifticonImageRepository.findAllByGifticonIdIn(gifticonIds, ImageType.ORIGINAL)
                .stream()
                .filter(img -> img.getS3Key() != null && !img.getS3Key().isEmpty())
                .filter(img -> !thumbnailMap.containsKey(img.getGifticon().getId())) // THUMBNAIL이 없는 경우만
                .collect(Collectors.toMap(
                        img -> img.getGifticon().getId(),
                        img -> fileUploader.getPresignedUrl(img.getS3Key()),
                        (existing, replacement) -> existing));

        // 두 맵을 합치기 (THUMBNAIL 우선)
        Map<Long, String> imageMap = new java.util.HashMap<>(thumbnailMap);
        imageMap.putAll(originalMap);

        return gifticons.map(g -> GifticonRoomResponseDto.from(g, imageMap.get(g.getId()), userId));
    }

    // 방 멤버 강퇴 (방장만 가능)
    @Transactional
    public void kickMember(Long userId, Long roomId, Long targetMemberId) {
        // 1. 요청자 권한 확인 (방장 여부)
        RoomMember requestor = checkRoomAccess(userId, roomId);
        if (requestor.getRole() != RoomRole.OWNER) {
            throw new CustomException(ErrorCode.ACCESS_DENIED);
        }

        // 2. 강퇴 대상 조회
        RoomMember targetMember = roomMemberRepository.findById(targetMemberId)
                .orElseThrow(() -> new CustomException(ErrorCode.ROOM_MEMBER_NOT_FOUND));

        // 3. 강퇴 대상이 해당 방의 멤버인지 확인
        if (!targetMember.getRoom().getId().equals(roomId)) {
            throw new CustomException(ErrorCode.ROOM_MEMBER_NOT_FOUND);
        }

        // 4. 차단 목록에 추가
        BannedRoomMember bannedMember = BannedRoomMember.create(targetMember.getRoom(), targetMember.getUser());
        bannedRoomMemberRepository.save(bannedMember);

        // 5. 멤버 삭제 (강퇴)
        roomMemberRepository.delete(targetMember);
    }

    // 방 삭제 (방장만 가능)
    @Transactional
    public void deleteRoom(Long userId, Long roomId) {
        // 1. 요청자 권한 확인 (방장 여부)
        RoomMember requestor = checkRoomAccess(userId, roomId);
        if (requestor.getRole() != RoomRole.OWNER) {
            throw new CustomException(ErrorCode.ACCESS_DENIED);
        }

        // 2. 방에 속한 모든 멤버 삭제 (Cascade)
        roomMemberRepository.deleteAllByRoomId(roomId);

        // 3. 강퇴(차단) 내역 삭제 (Cascade)
        bannedRoomMemberRepository.deleteAllByRoomId(roomId);

        // 4. 방 삭제
        roomRepository.deleteById(roomId);
    }

    private RoomMember checkRoomAccess(Long userId, Long roomId) {
        return roomMemberRepository.findByRoomIdAndUserId(roomId, userId)
                .orElseThrow(() -> new CustomException(ErrorCode.ACCESS_DENIED));
    }
}
