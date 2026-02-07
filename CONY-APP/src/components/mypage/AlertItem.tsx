import React from 'react';
import { useNavigation } from '@react-navigation/native';
import styled from 'styled-components/native';
import { StyledText } from '@/utils/StyledText';
import { COLORS } from '@/constants/colors';
import type { NotificationResponseDto } from '@/types/notification/notification';
import { markNotificationAsRead } from '@/api/notification/notificationApi';

interface AlertItemProps {
  notification: NotificationResponseDto;
  onRead?: (notificationId: number) => void;
}

const AlertItem = ({ notification, onRead }: AlertItemProps) => {
  const navigation = useNavigation();

  const handlePress = async () => {
    // 읽지 않은 알림이면 읽음 처리
    if (!notification.isRead) {
      try {
        await markNotificationAsRead(notification.id);
        if (onRead) {
          onRead(notification.id);
        }
      } catch (error) {
        console.error('[AlertItem] 알림 읽음 처리 실패:', error);
      }
    }

    // 알림 타입에 따라 다른 페이지로 이동
    const notificationType = notification.notificationType?.toUpperCase();
    if (notificationType === 'EXPIRY' || notificationType === 'EXPIRATION') {
      // 유효기간 알림은 CouponList로 이동하고 기간순 필터 적용
      (navigation as any).navigate('CouponList', {
        initialSort: 'period' as const,
      });
    } else if (notificationType === 'GEOFENCE' || notificationType === 'LOCATION') {
      // 근처 매장 알림은 CouponList로 이동하고 거리순 필터 적용
      (navigation as any).navigate('CouponList', {
        initialSort: 'distance' as const,
      });
    } else {
      // 기본적으로 CouponList로 이동
      (navigation as any).navigate('CouponList');
    }
  };

  const getBadgeText = () => {
    const notificationType = notification.notificationType?.toUpperCase();
    if (notificationType === 'EXPIRY' || notificationType === 'EXPIRATION') {
      return '만료임박';
    } else if (notificationType === 'GEOFENCE' || notificationType === 'LOCATION') {
      return '근처매장';
    }
    return '알림';
  };

  const getBadgeColor = () => {
    const notificationType = notification.notificationType?.toUpperCase();
    if (notificationType === 'EXPIRY' || notificationType === 'EXPIRATION') {
      return COLORS.primary;
    } else if (notificationType === 'GEOFENCE' || notificationType === 'LOCATION') {
      return COLORS.secondary;
    }
    return COLORS.text.secondary;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) {
      return '방금 전';
    } else if (diffMins < 60) {
      return `${diffMins}분 전`;
    } else if (diffHours < 24) {
      return `${diffHours}시간 전`;
    } else if (diffDays < 7) {
      return `${diffDays}일 전`;
    } else {
      return date.toLocaleDateString('ko-KR', {
        month: 'short',
        day: 'numeric',
      });
    }
  };

  const badgeColor = getBadgeColor();
  const isUnread = !notification.isRead;

  return (
    <Container $isUnread={isUnread} onPress={handlePress} activeOpacity={0.7}>
      <ContentContainer>
        <HeaderContainer>
          <TitleContainer>
            <TitleText fontSize={16} fontWeight={700} color={COLORS.text.primary}>
              {notification.title}
            </TitleText>
            <Badge $backgroundColor={badgeColor}>
              <StyledText fontSize={11} fontWeight={600} color={COLORS.white}>
                {getBadgeText()}
              </StyledText>
            </Badge>
            {isUnread && <UnreadDot />}
          </TitleContainer>
          <DateText fontSize={12} fontWeight={400} color={COLORS.text.secondary}>
            {formatDate(notification.createdAt)}
          </DateText>
        </HeaderContainer>
        <BodyText fontSize={14} fontWeight={400} color={COLORS.text.secondary}>
          {notification.body}
        </BodyText>
      </ContentContainer>
    </Container>
  );
};

const Container = styled.TouchableOpacity<{ $isUnread: boolean }>`
  background-color: ${props => props.$isUnread ? `${COLORS.background.lightGray}40` : COLORS.white};
  padding: 16px;
  border-bottom-width: 1px;
  border-bottom-color: ${COLORS.background.lightGray};
`;

const ContentContainer = styled.View`
  flex: 1;
`;

const HeaderContainer = styled.View`
  margin-bottom: 8px;
`;

const TitleContainer = styled.View`
  flex-direction: row;
  align-items: center;
  margin-bottom: 6px;
  gap: 8px;
`;

const TitleText = styled(StyledText)`
  flex: 1;
`;

const Badge = styled.View<{ $backgroundColor: string }>`
  padding-horizontal: 8px;
  padding-vertical: 4px;
  border-radius: 12px;
  background-color: ${props => props.$backgroundColor};
`;

const UnreadDot = styled.View`
  width: 8px;
  height: 8px;
  border-radius: 4px;
  background-color: ${COLORS.primary};
`;

const DateText = styled(StyledText)``;

const BodyText = styled(StyledText)`
  line-height: 20px;
`;

export default AlertItem;
