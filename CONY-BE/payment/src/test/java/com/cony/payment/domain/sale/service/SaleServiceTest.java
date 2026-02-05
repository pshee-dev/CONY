package com.cony.payment.domain.sale.service;

import com.cony.payment.domain.sale.dto.SaleRequestDto;
import com.cony.payment.domain.sale.entity.Sale;
import com.cony.payment.domain.sale.enums.SaleStatus;
import com.cony.payment.domain.sale.repository.SaleRepository;
import com.cony.payment.domain.user.repository.UserRepository;
import com.cony.payment.infrastructure.ai.client.AiClient;
import com.cony.payment.infrastructure.manage.client.ManageClient;
import com.cony.payment.infrastructure.manage.dto.GifticonResponse;
import com.cony.payment.domain.user.service.UserInteractionLogService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;

import java.time.LocalDate;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class SaleServiceTest {

    @InjectMocks
    private SaleService saleService;

    @Mock
    private SaleRepository saleRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ManageClient manageClient;
    @Mock
    private AiClient aiClient;
    @Mock
    private StringRedisTemplate redisTemplate;
    @Mock
    private UserInteractionLogService userInteractionLogService;

    @Test
    @DisplayName("판매 등록(즉시 판매) 성공 - Manage 서버 상태 ON_SALE 변경 호출 검증")
    void createSale_immediate_success() {
        // given
        Long sellerId = 1L;
        SaleRequestDto request = new SaleRequestDto(
                100L, 10000, 9000, null // scheduledSaleDate = null (즉시 판매)
        );

        given(userRepository.existsById(sellerId)).willReturn(true);
        given(saleRepository.existsByGifticonIdAndStatusNot(request.getGifticonId(), SaleStatus.SOLD_OUT)).willReturn(false);

        GifticonResponse gifticonResponse = GifticonResponse.builder()
                .brandId(1)
                .expiryDate(LocalDate.now().plusDays(10))
                .build();
        given(manageClient.getGifticon(request.getGifticonId())).willReturn(gifticonResponse);

        // when
        saleService.createSale(sellerId, request);

        // then
        // verify manageClient.updateGifticonStatus is called with "ON_SALE"
        verify(manageClient).updateGifticonStatus(request.getGifticonId(), "ON_SALE");
        verify(saleRepository).save(any(Sale.class));
    }

    @Test
    @DisplayName("판매 취소 성공 - Manage 서버 상태 NOT_USED 복구 호출 검증")
    void cancelSale_success() {
        // given
        Long userId = 1L;
        Long saleId = 10L;
        Long gifticonId = 100L;

        Sale sale = Sale.builder()
                .sellerId(userId)
                .gifticonId(gifticonId)
                .build();
        // Builder로 생성 시 ID가 설정되지 않을 수 있으므로 Reflection 등으로 설정하거나
        // Repository Mock이 반환하는 객체를 사용.
        // 여기서는 Repository가 반환하는 객체라고 가정.

        given(saleRepository.findById(saleId)).willReturn(Optional.of(sale));
        // sale.getStatus() default might be null or PENDING/ON_SALE depending on impl?
        // Let's ensure logic allows cancelling. The service checks if SOLD_OUT.
        // Assuming default status is not SOLD_OUT.

        // when
        saleService.cancelSale(userId, saleId);

        // then
        verify(manageClient).updateGifticonStatus(gifticonId, "NOT_USED");
        verify(saleRepository).delete(sale);
    }
}
