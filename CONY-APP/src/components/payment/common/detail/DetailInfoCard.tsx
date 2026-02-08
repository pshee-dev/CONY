import React, { useState } from 'react';
import { View } from 'react-native';
import styled from 'styled-components/native';
import { GifticonDetailResponseDto } from '@/types/gifticon/gifticon';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';
import { calculateDaysUntilExpiration } from '@/utils/DayUtils';
import DdayView from '@/components/common/card/atomic/DdayView';
import ImageFullscreenModal from '@/components/common/image/ImageFullscreenModal';

const Container = styled.View`
  background-color: ${COLORS.white};
  border-radius: 20px;
  padding: 20% 24px;
  align-items: center;
  gap: 16px;
  shadow-color: #000;
  shadow-offset: 0px 4px;
  shadow-opacity: 0.1;
  shadow-radius: 12px;
  elevation: 5;
  width: 100%;
`;

const ImageContainer = styled.TouchableOpacity`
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
  min-width: 200px;
  max-width: 90%;
  background-color: #f5f5f5;
  border-radius: 12px;
  padding: 18px 18px;
  position: relative;
`;

const PriceLeftSection = styled.View`
  flex-direction: row;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 12px;
  flex: 1;
  min-width: 0; /* flex 아이템이 축소될 수 있도록 */
`;

const DiscountBadge = styled.View`
  background-color: ${COLORS.primary};
  padding: 4px 10px;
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
  const [isImageModalVisible, setIsImageModalVisible] = useState(false);
  const daysUntilExpiration = calculateDaysUntilExpiration(coupon.expiryDate);
  const formattedExpiration = formatExpirationDate(coupon.expiryDate);
  // salePrice가 있으면 할인된 가격, 없으면 coupon.originalPrice 사용
  const displaySalePrice = salePrice || coupon.originalPrice;
  const formattedPrice = displaySalePrice.toLocaleString('ko-KR');
  const formattedOriginalPrice = originalPrice
    ? originalPrice.toLocaleString('ko-KR')
    : '';
  const displayDiscountRate = discountRate || 0;

  // 썸네일이 있으면 썸네일을, 없으면 원본 이미지를 표시
  const thumbnailUri = coupon.thumbnailUrl ? coupon.thumbnailUrl.trim() : null;
  const displayImageUri =
    thumbnailUri || (coupon.imageUrl ? coupon.imageUrl.trim() : null);
  // 모달에는 항상 원본 이미지를 표시
  const originalImageUri = coupon.imageUrl ? coupon.imageUrl.trim() : null;

  return (
    <Container>
      <ImageContainer
        activeOpacity={0.9}
        onPress={() => {
          if (originalImageUri || displayImageUri) {
            setIsImageModalVisible(true);
          }
        }}
      >
        <DdayWrapper>
          <DdayView type="gift" dday={daysUntilExpiration} size="Medium" />
        </DdayWrapper>
        {displayImageUri ? (
          <ProductImage source={{ uri: displayImageUri }} resizeMode="cover" />
        ) : (
          <View
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: COLORS.background.lightGray,
              borderRadius: 16,
            }}
          />
        )}
      </ImageContainer>
      <ImageFullscreenModal
        visible={isImageModalVisible}
        imageUrl={originalImageUri || displayImageUri}
        onClose={() => setIsImageModalVisible(false)}
      />

      <InfoContainer>
        <InfoTextContainer>
          <StyledText
            fontSize={15}
            fontWeight={400}
            color={COLORS.text.secondary}
          >
            {coupon.brandName}
          </StyledText>
          <StyledText
            fontSize={20}
            fontWeight={900}
            color={COLORS.text.primary}
          >
            {coupon.productName}
          </StyledText>
          <StyledText
            fontSize={13}
            fontWeight={400}
            color={COLORS.text.primary}
          >
            {formattedExpiration}
          </StyledText>
        </InfoTextContainer>
        <PriceBanner>
          <PriceLeftSection>
            <StyledText
              fontSize={18}
              fontWeight={700}
              color={COLORS.text.primary}
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{ flexShrink: 1 }}
            >
              {formattedPrice}원
            </StyledText>
            {formattedOriginalPrice && (
              <StyledText
                fontSize={12}
                fontWeight={400}
                color={COLORS.text.secondary}
                style={{ textDecorationLine: 'line-through', flexShrink: 1 }}
                numberOfLines={1}
                ellipsizeMode="tail"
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
