import React from 'react';
import { TouchableOpacity, StyleSheet, Image, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { RecommendGifticonSummaryDto } from '@/types/sale/sale';
import DdayView from './atomic/DdayView';
import { COLORS } from '@/constants/colors';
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
});

interface RecommendCouponCardProps {
  coupon: RecommendGifticonSummaryDto;
  handleCardClickProps?: () => void;
}

const RecommendCouponCard = ({
  coupon,
  handleCardClickProps,
}: RecommendCouponCardProps) => {
  const navigation = useNavigation();

  // dDay 처리: RecommendGifticonSummaryDto의 dDay는 number | null 타입
  // API 응답에서 필드명이 다를 수 있으므로 여러 가능성 확인
  let daysUntilExpiration = 0;

  // dDay 값 추출 (여러 필드명 시도)
  const dDayValue =
    (coupon as any).dDay ??
    (coupon as any).dday ??
    (coupon as any).d_day ??
    coupon.dDay;
  const hasDday =
    dDayValue !== undefined && dDayValue !== null && dDayValue !== '';

  // dDay 파싱 (hasDday가 true일 때만)
  if (hasDday) {
    if (typeof dDayValue === 'number') {
      daysUntilExpiration = dDayValue;
    } else if (typeof dDayValue === 'string') {
      // 문자열인 경우 (타입 정의상 number | null이지만, 안전성을 위해 처리)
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

  // 디버깅: dDay 관련 값 확인
  console.log('[RecommendCouponCard] dDay 처리:', {
    gifticonId: coupon.gifticonId,
    productName: coupon.productName,
    couponKeys: Object.keys(coupon),
    dDayValue,
    dDayType: typeof dDayValue,
    hasDday,
    daysUntilExpiration,
  });

  // salePrice가 있으면 할인가를 메인 가격으로 사용, 없으면 originalPrice 사용
  const displayPrice = coupon.salePrice || coupon.originalPrice || 0;
  const displayOriginalPrice = coupon.salePrice ? coupon.originalPrice : 0;

  // 할인율 계산: salePrice가 있고 originalPrice도 있으면 계산
  const calculatedDiscountRate =
    coupon.salePrice && coupon.originalPrice && coupon.originalPrice > 0
      ? Math.round((1 - coupon.salePrice / coupon.originalPrice) * 100)
      : 0;
  const displayDiscountRate = coupon.discountRate || calculatedDiscountRate;

  const hasValidPrice = displayPrice > 0;
  const formattedPrice = hasValidPrice
    ? displayPrice.toLocaleString('ko-KR')
    : '';
  const formattedOriginalPrice =
    displayOriginalPrice > 0 && displayOriginalPrice !== displayPrice
      ? displayOriginalPrice.toLocaleString('ko-KR')
      : '';

  const hasValidDisplayPrice = displayPrice > 0;

  // 만료 여부 확인 (dDay가 음수면 만료)
  const isExpired = daysUntilExpiration < 0;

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
      handleCardClickProps();
    } else {
      // 추천 쿠폰은 PaymentDetail로 이동 (saleId 필수 - 구매 시 사용)
      const saleId = coupon.saleId ?? (coupon as any).saleId;
      (navigation as any).navigate('PaymentDetail', {
        coupon: {
          saleId,
          gifticonId: coupon.gifticonId,
          brandName: coupon.brandName,
          productName: coupon.productName,
          barcodeNumber: '',
          expiryDate: '',
          status: 'NOT_USED' as const,
          imageUrl: coupon.imageUrl,
          originalPrice: coupon.originalPrice,
          salePrice: coupon.salePrice,
          dDay:
            coupon.dDay !== null && coupon.dDay !== undefined
              ? coupon.dDay.toString()
              : '',
        },
      });
    }
  };

  return (
    <TouchableOpacity style={styles.container} onPress={handleCardClick}>
      <View style={styles.imageContainer}>
        <View style={styles.ddayWrapper}>
          <DdayView type="common" dday={daysUntilExpiration} size="Medium" />
        </View>
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={styles.productImage}
            resizeMode="cover"
            onError={(error: any) => {
              console.warn('[RecommendCouponCard] 이미지 로딩 실패');
              console.warn('[RecommendCouponCard] URL:', imageUri);
              console.warn('[RecommendCouponCard] 에러 객체:', error);
              if (error?.nativeEvent) {
                console.warn(
                  '[RecommendCouponCard] nativeEvent:',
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

export default RecommendCouponCard;
