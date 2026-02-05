import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { RecommendGifticonSummaryDto } from '@/types/sale/sale';
import CommonCouponCard from './CommonCouponCard';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = 180;
const CARD_SPACING = 16;

interface CommonCouponCardCarouselProps {
  coupons: RecommendGifticonSummaryDto[];
  title?: string;
  onCardClick?: (coupon: RecommendGifticonSummaryDto) => void;
}

const CommonCouponCardCarousel = ({ 
  coupons, 
  title,
  onCardClick 
}: CommonCouponCardCarouselProps) => {
  if (!coupons || coupons.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {title && (
        <View style={styles.titleContainer}>
          <StyledText fontSize={20} fontWeight={800} color={COLORS.text.primary}>
            {title}
          </StyledText>
        </View>
      )}
      <ScrollView
        horizontal
        pagingEnabled={false}
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_WIDTH + CARD_SPACING}
        decelerationRate="fast"
        contentContainerStyle={styles.scrollContent}
      >
        {coupons.map((coupon) => (
          <View key={coupon.gifticonId} style={styles.cardWrapper}>
            <CommonCouponCard
              coupon={{
                gifticonId: coupon.gifticonId,
                brandName: coupon.brandName,
                productName: coupon.productName,
                barcodeNumber: '',
                // dDay를 사용하여 만료일 계산 (오늘 + dDay)
                expiryDate: (() => {
                  const today = new Date();
                  const dDay = coupon.dDay ?? 30; // dDay가 null이면 30일 사용
                  today.setDate(today.getDate() + dDay);
                  return today.toISOString().split('T')[0];
                })(),
                status: 'NOT_USED' as const,
                imageUrl: coupon.imageUrl,
                originalPrice: coupon.salePrice || coupon.originalPrice,
              }}
              discountRate={coupon.discountRate}
              originalPrice={coupon.originalPrice}
              handleCardClickProps={onCardClick ? () => onCardClick(coupon) : undefined}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingBottom: 24,
    paddingTop: 16,
  },
  titleContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  scrollContent: {
    paddingHorizontal: (SCREEN_WIDTH - CARD_WIDTH) / 2,
    paddingVertical: 8,
  },
  cardWrapper: {
    width: CARD_WIDTH,
    marginRight: CARD_SPACING,
  },
});

export default CommonCouponCardCarousel;
