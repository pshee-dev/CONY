import React from 'react';
import { View, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { GifticonDetailResponseDto, GifticonListResponseDto } from '@/types/gifticon/gifticon';
import DdayView from './DdayView';
import BarcodeButton from './BarcodeButton';
import { COLORS } from '@/constants/colors';
import { calculateDaysUntilExpiration } from '@/utils/DayUtils';
import { StyledText } from '@/utils/StyledText';

const styles = StyleSheet.create({
  container: {
    width: '90%',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    flexDirection: 'row',
    padding: 16,
    position: 'relative',
    maxWidth: 500,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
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
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    zIndex: 6,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  ddayWrapper: {
    position: 'absolute',
    top: 15,
    right: 15,
    zIndex: 1,
  },
  imageContainer: {
    width: 120,
    height: 120,
    minWidth: 120,
    backgroundColor: 'gray',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'visible',
  },
  productImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
    backgroundColor: '#E5E5E5',
  },
  infoContainer: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
    gap: 10,
    minWidth: 0,
  },
  textColumn: {
    flexDirection: 'column',
    gap: 4,
  },
  barcodeWrapper: {
    position: 'absolute',
    bottom: 15,
    right: 15,
    zIndex: 1,
  },
  checkboxContainer: {
    position: 'absolute',
    top: 12,
    left: 12,
    zIndex: 10,
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: COLORS.text.secondary,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkboxIcon: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  selectedOverlay: {
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
});

interface HorizontalGiftCardProps {
  coupon: GifticonDetailResponseDto | GifticonListResponseDto;
  filter?: {
    initialSort?: string;
    initialExpiringSoon?: boolean;
  };
  isSelectionMode?: boolean;
  isSelected?: boolean;
  onLongPress?: () => void;
  onPress?: () => void;
}

const HorizontalGiftCard = ({ 
  coupon, 
  filter,
  isSelectionMode = false,
  isSelected = false,
  onLongPress,
  onPress,
}: HorizontalGiftCardProps) => {
  const navigation = useNavigation();
  
  // expiryDate 안전 처리
  const expiryDate = coupon.expiryDate && typeof coupon.expiryDate === 'string' && coupon.expiryDate.trim() 
    ? coupon.expiryDate.trim() 
    : '';
  
  // dDay가 문자열인 경우 숫자로 변환 시도, 실패하면 expiryDate로 계산
  let daysUntilExpiration = 0;
  if ('dDay' in coupon && coupon.dDay !== undefined && coupon.dDay !== null) {
    if (typeof coupon.dDay === 'number') {
      daysUntilExpiration = coupon.dDay;
    } else if (typeof coupon.dDay === 'string') {
      // "D-30", "D-0", "EXPIRED" 등의 형식 처리
      const dDayMatch = coupon.dDay.match(/D-(\d+)/);
      if (dDayMatch) {
        daysUntilExpiration = parseInt(dDayMatch[1], 10);
      } else if (coupon.dDay === 'EXPIRED' || coupon.dDay.includes('만료')) {
        daysUntilExpiration = -1;
      }
    }
  }
  
  // dDay가 없거나 유효하지 않으면 expiryDate로 계산
  if (daysUntilExpiration === 0 && expiryDate) {
    daysUntilExpiration = calculateDaysUntilExpiration(expiryDate);
  }
  
  const originalPrice = 'originalPrice' in coupon && coupon.originalPrice ? coupon.originalPrice : 0;
  const hasValidPrice = originalPrice && originalPrice > 0;
  const formattedPrice = hasValidPrice ? originalPrice.toLocaleString('ko-KR') : '';

  // 사용 완료 또는 만료 여부 확인
  const isUsed = coupon.status === 'USED' || ('isUsed' in coupon && coupon.isUsed === true);
  const isExpired = ('isExpired' in coupon && coupon.isExpired === true) || daysUntilExpiration < 0;
  const isDisabled = isUsed || isExpired;
  const badgeText = isUsed ? '사용 완료' : isExpired ? '기간 만료' : '';

  // Presigned URL을 React Native에서 안정적으로 로드하기 위해 정규화
  // 이미 인코딩된 URL이므로 그대로 사용하되, 공백이나 특수 문자 문제를 방지
  const imageUri = coupon.imageUrl && typeof coupon.imageUrl === 'string' && coupon.imageUrl.trim() 
    ? coupon.imageUrl.trim() 
    : null;

  const handleCardClick = () => {
    if (isSelectionMode && onPress) {
      onPress();
      return;
    }
    (navigation as any).navigate('CouponDetail', { 
      id: coupon.gifticonId,
      ...(filter && { initialSort: filter.initialSort, initialExpiringSoon: filter.initialExpiringSoon })
    });
  };

  const handleLongPress = () => {
    if (onLongPress) {
      onLongPress();
    }
  };

  return (
    <TouchableOpacity 
      style={[
        styles.container, 
        isDisabled && styles.containerDisabled,
        isSelectionMode && isSelected && styles.selectedOverlay
      ]} 
      onPress={handleCardClick}
      onLongPress={handleLongPress}
      disabled={false} // 클릭은 가능하지만 시각적으로 비활성화 표시
    >
      {isSelectionMode && (
        <TouchableOpacity 
          style={[styles.checkboxContainer, isSelected && styles.checkboxChecked]}
          onPress={onPress}
          activeOpacity={0.8}
        >
          {isSelected && (
            <StyledText fontSize={16} fontWeight={700} color={COLORS.white}>
              ✓
            </StyledText>
          )}
        </TouchableOpacity>
      )}
      {isDisabled && badgeText && (
        <View style={styles.overlay}>
          <View style={styles.badge}>
            <StyledText fontSize={12} fontWeight={700} color={COLORS.white}>
              {badgeText}
            </StyledText>
          </View>
        </View>
      )}
      <View style={styles.ddayWrapper}>
        <DdayView 
          type="gift" 
          dday={typeof daysUntilExpiration === 'number' ? daysUntilExpiration : 0} 
          size="Small" 
        />
      </View>
      <View style={styles.imageContainer}>
        {imageUri ? (
          <Image 
            source={{ 
              uri: imageUri,
            }} 
            style={styles.productImage}
            resizeMode="cover"
            onError={(error: any) => {
              console.warn('이미지 로딩 실패:', imageUri, error);
            }}
          />
        ) : (
          <View style={styles.productImage} />
        )}
      </View>
      <View style={styles.infoContainer}>
        {coupon.brandName && typeof coupon.brandName === 'string' && coupon.brandName.trim() && (
          <StyledText fontSize={14} fontWeight={400} color={COLORS.text.secondary}>
            {coupon.brandName.trim()}
          </StyledText>
        )}
        <View style={styles.textColumn}>
          {coupon.productName && typeof coupon.productName === 'string' && coupon.productName.trim() && (
            <StyledText fontSize={19} fontWeight={900} color={COLORS.text.primary}>
              {coupon.productName.trim()}
            </StyledText>
          )}
          {hasValidPrice && (
            <StyledText fontSize={16} fontWeight={700} color={COLORS.text.primary}>
              {`${formattedPrice}원`}
            </StyledText>
          )}
        </View>
      </View>

    </TouchableOpacity>
  );
};

export default HorizontalGiftCard;
