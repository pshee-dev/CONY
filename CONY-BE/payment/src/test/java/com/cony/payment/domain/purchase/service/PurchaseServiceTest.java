package com.cony.payment.domain.purchase.service;

import com.cony.payment.domain.purchase.entity.Purchase;
import com.cony.payment.domain.purchase.repository.PurchaseRepository;
import com.cony.payment.domain.sale.entity.Sale;
import com.cony.payment.domain.sale.repository.SaleRepository;
import com.cony.payment.domain.transaction.service.TransactionService;
import com.cony.payment.domain.user.entity.User;
import com.cony.payment.domain.user.repository.UserRepository;
import com.cony.payment.infrastructure.ai.client.AiClient;
import com.cony.payment.infrastructure.manage.client.ManageClient;
import com.cony.payment.domain.user.service.UserInteractionLogService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class PurchaseServiceTest {

    @InjectMocks
    private PurchaseService purchaseService;

    @Mock
    private UserRepository userRepository;
    @Mock
    private SaleRepository saleRepository;
    @Mock
    private PurchaseRepository purchaseRepository;
    @Mock
    private ManageClient manageClient;
    @Mock
    private TransactionService transactionService;
    @Mock
    private AiClient aiClient;
    @Mock
    private UserInteractionLogService userInteractionLogService;

    @Test
    @DisplayName("기프티콘 구매 성공 - Manage 서버 소유권 이전 호출 검증")
    void purchaseGifticon_success() {
        // given
        Long buyerId = 1L;
        Long sellerId = 2L;
        Long saleId = 10L;
        Long gifticonId = 100L;
        int price = 5000;

        User buyer = mock(User.class);
        given(userRepository.findById(buyerId)).willReturn(Optional.of(buyer));
        given(buyer.getId()).willReturn(buyerId);
        given(buyer.getPointBalance()).willReturn((long) price + 1000);

        User seller = mock(User.class);
        given(userRepository.findById(sellerId)).willReturn(Optional.of(seller));

        Sale sale = mock(Sale.class);
        given(saleRepository.findByIdWithLock(saleId)).willReturn(Optional.of(sale));
        given(sale.getSellerId()).willReturn(sellerId);
        given(sale.getSalePrice()).willReturn(price);
        given(sale.getGifticonId()).willReturn(gifticonId);
        given(sale.getId()).willReturn(saleId);

        // when
        purchaseService.purchaseGifticon(buyerId, saleId);

        // then
        verify(manageClient).transferGifticonOwnership(gifticonId, buyerId);
        verify(purchaseRepository).save(any(Purchase.class));
    }
}