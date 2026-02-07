import React from 'react';
import { View, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StyledText } from '@/utils/StyledText';
import { COLORS } from '@/constants/colors';

const NoDataImage = require('@/assets/images/no_image.png');

interface AlertItemProps {
  gifticonId?: number;
  type: 'EXPIRY' | 'LOCATION';
  brandName: string;
  productName: string;
  serverMessage?: string;
  imageUrl: string;
  userName: string;
  remainingDays?: number;
  distance?: number;
}

const AlertItem = ({
  gifticonId,
  type,
  brandName,
  productName,
  serverMessage,
  imageUrl,
  userName,
  remainingDays,
  distance,
}: AlertItemProps) => {
  const navigation = useNavigation();

  console.log('✅ 현재 이미지 URL 확인:', imageUrl);

  console.log('--- AlertItem Data Check ---');
  console.log('Gifticon ID:', gifticonId);
  console.log('Image URL:', imageUrl);
  console.log('Type:', type);

  const handlePress = () => {
    // 알림 타입에 따라 다른 페이지로 이동
    if (type === 'EXPIRY') {
      // 만료 임박 알림은 쿠폰 상세 페이지로
      (navigation as any).navigate('CouponDetail', { id: gifticonId });
    } else if (type === 'LOCATION') {
      // 위치 기반 알림은 메인 페이지로
      (navigation as any).navigate('MainPage');
    }
  };

  const getAlertMessage = () => {
    if (serverMessage) return serverMessage;

    if (type === 'EXPIRY' && remainingDays !== undefined) {
      return `${userName}님의 ${productName}이(가) ${remainingDays}일 후 만료됩니다.`;
    } else if (type === 'LOCATION' && distance !== undefined) {
      return `${userName}님 근처 ${distance}m 거리에 ${brandName} 매장이 있습니다.`;
    }
    return `${userName}님의 ${productName}에 대한 알림입니다.`;
  };

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={handlePress}
      activeOpacity={0.7}
      >
      <View style={styles.imageContainer}>
        <Image source={imageUrl ? { uri: imageUrl } : NoDataImage}
        style={styles.image}
        onError={(e) => console.error('Image Load Error:', e.nativeEvent.error)}
        onLoadStart={() => console.log('Attempting to load image from:', imageUrl)}
        />
      </View>
      <View style={styles.contentContainer}>
        {brandName ? (
          <StyledText fontSize={15} fontWeight={700} color={COLORS.text.primary}>
            {brandName}
          </StyledText>
        ) : null}
        {!serverMessage && productName && productName !== brandName ? (
          <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary} style={styles.productName}>
            {productName}
          </StyledText>
        ) : null}
        <StyledText fontSize={13} fontWeight={400} color={COLORS.text.secondary} style={styles.message} numberOfLines={2}>
          {getAlertMessage()}
        </StyledText>
      </View>
      <View style={styles.badgeContainer}>
        <View style={[styles.badge, type === 'EXPIRY' ? styles.expirationBadge : styles.locationBadge]}>
          <StyledText fontSize={11} fontWeight={600} color={COLORS.white}>
            {type === 'EXPIRY' ? '만료임박' : '근처매장'}
          </StyledText>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.background.lightGray,
    alignItems: 'center',
    minHeight: 90,
  },
  imageContainer: {
    width: 60,
    height: 60,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: COLORS.background.lightGray,
    marginRight: 12,
    flexShrink: 0,
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 8,
    minHeight: 60,
  },
  productName: {
    marginTop: 2,
    marginBottom: 0,
  },
  message: {
    marginTop: 1,
    lineHeight: 18,
  },
  badgeContainer: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    flexShrink: 0,
    minWidth: 65,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  expirationBadge: {
    backgroundColor: COLORS.primary,
  },
  locationBadge: {
    backgroundColor: COLORS.secondary,
  },
});

export default AlertItem;
