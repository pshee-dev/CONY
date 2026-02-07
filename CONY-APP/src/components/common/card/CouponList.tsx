import React from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { COLORS } from '@/constants/colors';
import CommonCouponCard from './CommonCouponCard';
import { GifticonDetailResponseDto, GifticonListResponseDto } from '@/types/gifticon/gifticon';
import { StyledText } from '@/utils/StyledText';

const styles = StyleSheet.create({
  sectionContainer: {
    width: '100%',
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingHorizontal: '7%',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  moreLink: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text.secondary,
  },
  cardsContainer: {
    flexDirection: 'row',
    gap: 10,
    paddingBottom: 8,
  },
  scrollContent: {
    paddingLeft: '7%',
    paddingRight: '7%',
  },
  cardWrapper: {
    width: 200,
  },
});

interface CouponListProps {
  coupons: (GifticonDetailResponseDto | GifticonListResponseDto)[];
  title: string;
  onMoreClick?: () => void;
  onCouponClick?: (coupon: GifticonDetailResponseDto | GifticonListResponseDto) => void;
}

const CouponList = ({ coupons, title, onMoreClick, onCouponClick }: CouponListProps) => {
  const displayCoupons = coupons.slice(0, 10);

  // 빈 배열이면 렌더링하지 않음
  if (displayCoupons.length === 0) {
    return null;
  }

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeader}>
        <View style={styles.titleContainer}>
          <StyledText fontSize={18} fontWeight={900} color={COLORS.primary}>
            {title}
          </StyledText>
        </View>
        <TouchableOpacity onPress={onMoreClick}>
          <StyledText fontSize={14} fontWeight={500} color={COLORS.text.secondary}>
            더보기 &gt;
          </StyledText>
        </TouchableOpacity>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {displayCoupons.map((coupon, index) => {
          // 할인가 계산 (salePrice가 있으면 사용, 없으면 originalPrice 사용)
          const salePrice = 'salePrice' in coupon && coupon.salePrice 
            ? coupon.salePrice 
            : ('saleId' in coupon && coupon.saleId ? coupon.originalPrice : coupon.originalPrice);
          const originalPrice = coupon.originalPrice || 0;
          const discountRate = originalPrice > 0 && salePrice && salePrice < originalPrice
            ? Math.round((1 - salePrice / originalPrice) * 100)
            : 0;

          return (
            <View 
              key={coupon.gifticonId} 
              style={index < displayCoupons.length - 1 ? styles.cardWrapper : undefined}
            >
              <CommonCouponCard 
                coupon={coupon}
                salePrice={salePrice}
                originalPrice={originalPrice}
                discountRate={discountRate}
                handleCardClickProps={onCouponClick ? () => onCouponClick(coupon) : undefined}
              />
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

export default CouponList;
