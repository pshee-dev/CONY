package com.cony.manage.domain.gifticon.service;

import com.cony.manage.domain.gifticon.dto.*;
import com.cony.manage.domain.gifticon.enums.GifticonStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface GifticonService {
        List<GifticonAnalysisResponseDto> analyzeGifticon(List<MultipartFile> images);

        List<Long> registerGifticon(List<GifticonRegisterRequestDto> requests, Long userId, MultipartFile image,
                        MultipartFile thumbnail);

        Page<GifticonListResponseDto> getMyGifticons(Long userId, GifticonSearchCondition condition, Pageable pageable);

        GifticonDetailResponseDto getGifticonDetail(Long gifticonId, Long userId);

        Long updateGifticon(Long gifticonId, Long userId, GifticonUpdateRequestDto request, MultipartFile image,
                        MultipartFile thumbnail);

        void deleteGifticon(Long gifticonId, Long userId);

        Long useGifticon(Long gifticonId, Long userId, GifticonUseRequestDto request);

        void cancelUseGifticon(Long logId, Long userId, boolean isProduct);

        void updateUsageLog(Long logId, Long userId, GifticonLogUpdateRequestDto request);

        // 자동판매 관련
        List<AutoSaleTargetResponseDto> getAutoSaleTargetsWithoutNotification();

        List<AutoSaleTargetResponseDto> getAutoSaleTargetsWithNotification();

        void markAutoSaleProcessed(Long gifticonId);

        // 내부 호출용 (Batch)
        List<GifticonResponseDto> getGifticonsByIds(List<Long> gifticonIds);

        void updateGifticonStatus(Long gifticonId, GifticonStatus status);

        void transferGifticonOwnership(Long gifticonId, Long newUserId);

        Page<GifticonListResponseDto> getMySellingGifticons(Long userId, Pageable pageable);

        // 알림 관련
        void sendExpirationNotifications();
}
