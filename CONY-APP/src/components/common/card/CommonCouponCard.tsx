import React from 'react';
import { TouchableOpacity, StyleSheet, Image, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  GifticonDetailResponseDto,
  GifticonListResponseDto,
} from '@/types/gifticon/gifticon';
import DdayView from './atomic/DdayView';
import { COLORS } from '@/constants/colors';
import { calculateDaysUntilExpiration } from '@/utils/DayUtils';
import { StyledText } from '@/utils/StyledText';

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    width: 180,
    minWidth: 180,
    minHeight: 280, // 카드 최소 높이 고정
    overflow: 'hidden',
  },
  containerDisabled: {
    opacity: 0.6,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 10,
    zIndex: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    backgroundColor: COLORS.text.secondary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    zIndex: 6,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  imageContainer: {
    width: '100%',
    aspectRatio: 1.4,
    backgroundColor: '#E5E5E5',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  ddayWrapper: {
    position: 'absolute',
    top: 0,
    right: 0,
    zIndex: 10,
  },
  infoContainer: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    gap: 4,
    minHeight: 120, // 정보 영역 최소 높이 고정
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
    flexWrap: 'wrap',
  },
  discountBadge: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  discountPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  originalPrice: {
    fontSize: 14,
    fontWeight: '400',
    color: COLORS.text.secondary,
    textDecorationLine: 'line-through',
  },
});

interface CommonCouponCardProps {
  coupon: GifticonDetailResponseDto | GifticonListResponseDto;
  discountRate?: number;
  originalPrice?: number;
  handleCardClickProps?: () => void;
}

const CommonCouponCard = ({
  coupon,
  discountRate,
  originalPrice,
  handleCardClickProps,
}: CommonCouponCardProps) => {
  const navigation = useNavigation();

  // dDay가 있으면 우선 사용, 없으면 expiryDate로 계산
  // 단, expiryDate가 없고 dDay가 있으면 dDay를 그대로 사용 (재계산 안 함)
  let daysUntilExpiration = 0;

  // dDay 존재 여부 확인 (빈 문자열도 제외)
  const dDayValue = 'dDay' in coupon ? coupon.dDay : undefined;
  const hasDday =
    dDayValue !== undefined &&
    dDayValue !== null &&
    dDayValue !== '' &&
    (typeof dDayValue === 'number' ||
      (typeof dDayValue === 'string' && dDayValue.trim() !== ''));

  const hasExpiryDate = coupon.expiryDate && coupon.expiryDate.trim() !== '';

  // dDay 파싱 (hasDday가 true일 때만)
  if (hasDday && dDayValue !== undefined && dDayValue !== null) {
    if (typeof dDayValue === 'number') {
      daysUntilExpiration = dDayValue;
    } else if (typeof dDayValue === 'string' && dDayValue.trim() !== '') {
      const trimmedDday = dDayValue.trim();
      // "D-30", "D-0" 등의 형식 처리
      const dDayMatch = trimmedDday.match(/D-(\d+)/);
      if (dDayMatch) {
        daysUntilExpiration = parseInt(dDayMatch[1], 10);
      } else if (trimmedDday === 'EXPIRED' || trimmedDday.includes('만료')) {
        daysUntilExpiration = -1;
      } else {
        // 숫자 문자열인 경우 (예: "30", "0")
        const parsed = parseInt(trimmedDday, 10);
        if (!isNaN(parsed)) {
          daysUntilExpiration = parsed;
        }
      }
    }
  }

  // expiryDate가 없고 dDay가 있으면 dDay를 그대로 사용 (재계산 안 함)
  // expiryDate가 있고 dDay가 없으면 expiryDate로 계산
  // 둘 다 있으면 dDay 우선 사용
  if (!hasExpiryDate && hasDday) {
    // dDay를 그대로 사용 (이미 위에서 설정됨)
  } else if (hasExpiryDate && !hasDday) {
    // expiryDate로 계산
    daysUntilExpiration = calculateDaysUntilExpiration(coupon.expiryDate);
  } else if (hasExpiryDate && hasDday) {
    // 둘 다 있으면 dDay 우선 사용 (이미 위에서 설정됨)
  }

  // 디버깅: dDay 관련 값 확인
  if (coupon.gifticonId && (hasDday || hasExpiryDate)) {
    console.log('[CommonCouponCard] dDay 계산:', {
      gifticonId: coupon.gifticonId,
      productName: coupon.productName,
      dDayValue,
      hasDday,
      hasExpiryDate,
      expiryDate: coupon.expiryDate,
      daysUntilExpiration,
    });
  }

  const couponOriginalPrice =
    'originalPrice' in coupon ? coupon.originalPrice : 0;
  const couponSalePrice = 'salePrice' in coupon ? coupon.salePrice : undefined;

  // salePrice가 있으면 할인가를 메인 가격으로 사용, 없으면 originalPrice 사용
  const displayPrice = couponSalePrice || couponOriginalPrice || 0;
  const displayOriginalPrice =
    originalPrice || (couponSalePrice ? couponOriginalPrice : 0);

  // 할인율 계산: salePrice가 있고 originalPrice도 있으면 계산
  const calculatedDiscountRate =
    couponSalePrice && couponOriginalPrice && couponOriginalPrice > 0
      ? Math.round((1 - couponSalePrice / couponOriginalPrice) * 100)
      : 0;
  const displayDiscountRate = discountRate || calculatedDiscountRate;

  const hasValidPrice = displayPrice > 0;
  const formattedPrice = hasValidPrice
    ? displayPrice.toLocaleString('ko-KR')
    : '';
  const formattedOriginalPrice =
    displayOriginalPrice > 0 && displayOriginalPrice !== displayPrice
      ? displayOriginalPrice.toLocaleString('ko-KR')
      : '';

  const hasValidDisplayPrice = displayPrice > 0;

  // 사용 완료 또는 만료 여부 확인
  const isUsed =
    coupon.status === 'USED' || ('isUsed' in coupon && coupon.isUsed === true);
  const isExpired =
    ('isExpired' in coupon && coupon.isExpired === true) ||
    daysUntilExpiration < 0;
  const isDisabled = isUsed || isExpired;
  const badgeText = isUsed ? '사용 완료' : isExpired ? '기간 만료' : '';

  // productName은 그대로 사용하되, numberOfLines로 줄바꿈 제어
  const displayProductName =
    coupon.productName &&
    typeof coupon.productName === 'string' &&
    coupon.productName.trim()
      ? coupon.productName.trim()
      : '';

  // Presigned URL을 React Native에서 안정적으로 로드하기 위해 정규화
  const imageUri = coupon.imageUrl ? coupon.imageUrl.trim() : null;

  // 클릭 이벤트 함수
  const handleCardClick = () => {
    if (handleCardClickProps) {
      handleCardClickProps?.();
    } else {
      // 판매 중인 기프티콘인 경우 판매 상세 페이지로 이동
      if ('saleId' in coupon && coupon.saleId) {
        // PaymentDetail은 coupon 객체를 받아야 함
        (navigation as any).navigate('PaymentDetail', {
          coupon: {
            ...coupon,
            saleId: coupon.saleId,
            salePrice:
              'salePrice' in coupon
                ? coupon.salePrice
                : coupon.originalPrice || 0,
          },
        });
      } else {
        // 일반 기프티콘은 내 기프티콘 상세 페이지로 이동
        (navigation as any).navigate('CouponDetail', { id: coupon.gifticonId });
      }
    }
  };

  return (
    <TouchableOpacity
      style={[styles.container, isDisabled && styles.containerDisabled]}
      onPress={handleCardClick}
    >
      <View style={styles.imageContainer}>
        {isDisabled && badgeText && (
          <View style={styles.overlay}>
            <View style={styles.badge}>
              <StyledText fontSize={14} fontWeight={700} color={COLORS.white}>
                {badgeText}
              </StyledText>
            </View>
          </View>
        )}
        <View style={styles.ddayWrapper}>
          <DdayView type="common" dday={daysUntilExpiration} size="Medium" />
        </View>
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={styles.productImage}
            resizeMode="cover"
            onError={(error: any) => {
              console.warn('[CommonCouponCard] 이미지 로딩 실패');
              console.warn('[CommonCouponCard] URL:', imageUri);
              console.warn('[CommonCouponCard] 에러 객체:', error);
              if (error?.nativeEvent) {
                console.warn(
                  '[CommonCouponCard] nativeEvent:',
                  JSON.stringify(error.nativeEvent, null, 2),
                );
              }
            }}
          />
        ) : (
          <View style={styles.productImage} />
        )}
      </View>
      <View style={styles.infoContainer}>
        {coupon.brandName &&
          typeof coupon.brandName === 'string' &&
          coupon.brandName.trim() && (
            <View style={{ marginBottom: 2 }}>
              <StyledText
                fontSize={13}
                fontWeight={600}
                color={COLORS.text.secondary}
              >
                {coupon.brandName.trim()}
              </StyledText>
            </View>
          )}
        {displayProductName &&
          typeof displayProductName === 'string' &&
          displayProductName.trim() && (
            <View style={{ marginBottom: 4, minHeight: 44 }}>
              <StyledText
                fontSize={16}
                fontWeight={800}
                color={COLORS.text.primary}
                numberOfLines={2}
                ellipsizeMode="tail"
              >
                {displayProductName.trim()}
              </StyledText>
            </View>
          )}
        {hasValidDisplayPrice && (
          <View style={styles.priceContainer}>
            {displayDiscountRate > 0 && (
              <>
                <StyledText
                  fontSize={16}
                  fontWeight={700}
                  color={COLORS.primary}
                >
                  {`${displayDiscountRate}%`}
                </StyledText>
                {hasValidPrice && formattedPrice && (
                  <StyledText
                    fontSize={18}
                    fontWeight={700}
                    color={COLORS.text.primary}
                  >
                    {`${formattedPrice}원`}
                  </StyledText>
                )}
              </>
            )}
            {!displayDiscountRate && hasValidPrice && formattedPrice && (
              <StyledText
                fontSize={18}
                fontWeight={700}
                color={COLORS.text.primary}
              >
                {`${formattedPrice}원`}
              </StyledText>
            )}
            {formattedOriginalPrice && (
              <StyledText
                fontSize={14}
                fontWeight={400}
                color={COLORS.text.secondary}
              >
                {`${formattedOriginalPrice}원`}
              </StyledText>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

export default CommonCouponCard;
