package com.cony.manage.domain.gifticon.service;

import com.cony.manage.domain.gifticon.entity.Gifticon;
import com.cony.manage.domain.gifticon.enums.GifticonStatus;
import com.cony.manage.domain.gifticon.repository.GifticonRepository;
import com.cony.manage.domain.room.entity.Room;
import com.cony.manage.domain.room.entity.RoomMember;
import com.cony.manage.domain.room.repository.RoomMemberRepository;
import com.cony.manage.domain.user.entity.User;
import com.cony.manage.domain.user.repository.UserRepository;
import com.cony.manage.global.error.CustomException;
import com.cony.manage.global.error.ErrorCode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GifticonServiceTest {

    @InjectMocks
    private GifticonServiceImpl gifticonService;

    @Mock
    private GifticonRepository gifticonRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private RoomMemberRepository roomMemberRepository;

    @Test
    @DisplayName("기프티콘 상태 변경 (ON_SALE) 성공 - 자동판매 설정 초기화됨")
    void updateGifticonStatus_onSale_success() {
        // given
        Long gifticonId = 1L;
        Gifticon gifticon = mock(Gifticon.class);
        given(gifticon.isDeleted()).willReturn(false);
        given(gifticonRepository.findById(gifticonId)).willReturn(Optional.of(gifticon));

        // when
        gifticonService.updateGifticonStatus(gifticonId, GifticonStatus.ON_SALE);

        // then
        verify(gifticon).changeStatus(GifticonStatus.ON_SALE);
        verify(gifticon).clearAutoSaleSetting(); // Check if this is called
    }

    @Test
    @DisplayName("기프티콘 상태 변경 (NOT_USED) 성공")
    void updateGifticonStatus_notUsed_success() {
        // given
        Long gifticonId = 1L;
        Gifticon gifticon = mock(Gifticon.class);
        given(gifticon.isDeleted()).willReturn(false);
        given(gifticonRepository.findById(gifticonId)).willReturn(Optional.of(gifticon));

        // when
        gifticonService.updateGifticonStatus(gifticonId, GifticonStatus.NOT_USED);

        // then
        verify(gifticon).changeStatus(GifticonStatus.NOT_USED);
        verify(gifticon, times(0)).clearAutoSaleSetting(); // Should NOT be called
    }

    @Test
    @DisplayName("기프티콘 소유권 이전 성공 - 소유자/룸 변경 및 상태 초기화")
    void transferGifticonOwnership_success() {
        // given
        Long gifticonId = 1L;
        Long newUserId = 2L;

        Gifticon gifticon = mock(Gifticon.class);
        given(gifticon.isDeleted()).willReturn(false);
        given(gifticonRepository.findById(gifticonId)).willReturn(Optional.of(gifticon));

        User newUser = mock(User.class);
        given(userRepository.findById(newUserId)).willReturn(Optional.of(newUser));

        Room newRoom = mock(Room.class);
        RoomMember roomMember = mock(RoomMember.class);
        given(roomMember.getRoom()).willReturn(newRoom);
        given(roomMemberRepository.findAllByUserId(newUserId)).willReturn(List.of(roomMember));

        // when
        gifticonService.transferGifticonOwnership(gifticonId, newUserId);

        // then
        verify(gifticon).transferOwnership(newUser, newRoom);
    }

    @Test
    @DisplayName("기프티콘 소유권 이전 실패 - 기프티콘 없음")
    void transferGifticonOwnership_fail_gifticonNotFound() {
        // given
        Long gifticonId = 99L;
        Long newUserId = 2L;
        given(gifticonRepository.findById(gifticonId)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> gifticonService.transferGifticonOwnership(gifticonId, newUserId))
                .isInstanceOf(CustomException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.GIFTICON_NOT_FOUND);
    }
}
