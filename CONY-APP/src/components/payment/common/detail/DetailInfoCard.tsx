import React from 'react';
import styled from 'styled-components/native';
import { GifticonDetailResponseDto } from '@/types/gifticon/gifticon';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';
import { calculateDaysUntilExpiration } from '@/utils/DayUtils';
import DdayView from '@/components/common/card/atomic/DdayView';

const Container = styled.View`
  background-color: ${COLORS.white};
  border-radius: 20px;
  padding-vertical: 20%;
  padding-horizontal: 24px;
  align-items: center;
  gap: 16px;
  shadow-color: #000;
  shadow-offset: 0px 4px;
  shadow-opacity: 0.1;
  shadow-radius: 12px;
  elevation: 5;
  width: 100%;
`;

const ImageContainer = styled.View`
  position: relative;
  width: 50%;
  max-width: 300px;
  aspect-ratio: 1;
  border-radius: 16px;
  overflow: hidden;
  background-color: ${COLORS.background.lightGray};
  align-items: center;
  justify-content: center;
`;

const ProductImage = styled.Image`
  width: 100%;
  height: 100%;
  resize-mode: cover;
  border-radius: 16px;
`;

const DdayWrapper = styled.View`
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 10;
`;

const InfoContainer = styled.View`
  align-items: center;
  gap: 30px;
  width: 100%;
`;

const InfoTextContainer = styled.View`
  align-items: center;
  gap: 5px;
`;

const PriceBanner = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  width: 60%;
  background-color: #f5f5f5;
  border-radius: 12px;
  padding: 18px 18px;
  position: relative;
`;

const PriceLeftSection = styled.View`
  flex-direction: row;
  align-items: flex-end;
  
  gap: 12px;
  flex: 1;
`;

const DiscountBadge = styled.View`
  background-color: ${COLORS.primary};
  padding-vertical: 4px;
  padding-horizontal: 10px;
  border-radius: 0 12px 0 12px;
  position: absolute;
  right: 0;
  top: 0;
`;

const formatExpirationDate = (dateString: string): string => {
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `~${year}. ${month}. ${day} 까지`;
};

interface DetailInfoCardProps {
  coupon: GifticonDetailResponseDto;
  originalPrice?: number;
  discountRate?: number;
  salePrice?: number;
}

const DetailInfoCard = ({
  coupon,
  originalPrice,
  discountRate,
  salePrice,
}: DetailInfoCardProps) => {
  const daysUntilExpiration = calculateDaysUntilExpiration(coupon.expiryDate);
  const formattedExpiration = formatExpirationDate(coupon.expiryDate);
  // salePrice가 있으면 할인된 가격, 없으면 coupon.originalPrice 사용
  const displaySalePrice = salePrice || coupon.originalPrice;
  const formattedPrice = displaySalePrice.toLocaleString('ko-KR');
  const formattedOriginalPrice = originalPrice ? originalPrice.toLocaleString('ko-KR') : '';
  const displayDiscountRate = discountRate || 0;

  return (
    <Container>
      <ImageContainer>
        <DdayWrapper>
          <DdayView type="gift" dday={daysUntilExpiration} size="Medium" />
        </DdayWrapper>
        <ProductImage 
          source={{ uri: coupon.thumbnailUrl || coupon.imageUrl }} 
          resizeMode="cover" 
        />
      </ImageContainer>

      <InfoContainer>
        <InfoTextContainer>
          <StyledText fontSize={15} fontWeight={400} color={COLORS.text.secondary}>
            {coupon.brandName}
          </StyledText>
          <StyledText fontSize={20} fontWeight={900} color={COLORS.text.primary}>
            {coupon.productName}
          </StyledText>
          <StyledText fontSize={13} fontWeight={400} color={COLORS.text.primary}>
            {formattedExpiration}
          </StyledText>
        </InfoTextContainer>
        <PriceBanner>
          <PriceLeftSection>
            <StyledText fontSize={18} fontWeight={700} color={COLORS.text.primary}>
              {formattedPrice}원
            </StyledText>
            {formattedOriginalPrice && (
              <StyledText 
                fontSize={12} 
                fontWeight={400} 
                color={COLORS.text.secondary}
                style={{ textDecorationLine: 'line-through' }}
              >
                {formattedOriginalPrice}원
              </StyledText>
            )}
          </PriceLeftSection>
          {displayDiscountRate > 0 && (
            <DiscountBadge>
              <StyledText fontSize={10} fontWeight={600} color={COLORS.white}>
                {displayDiscountRate}%
              </StyledText>
            </DiscountBadge>
          )}
        </PriceBanner>
      </InfoContainer>
    </Container>
  );
};

export default DetailInfoCard;
