import React from 'react';
import { View, ScrollView, RefreshControl } from 'react-native';
import styled from 'styled-components/native';
import { StyledText } from '@/utils/StyledText';
import { COLORS } from '@/constants/colors';
import AlertItem from './AlertItem';
import { NotificationResponseDto } from '@/types/notification/notification';

interface AlertListProps {
  notifications?: NotificationResponseDto[];
  onRefresh?: () => void;
}

const AlertList = ({ notifications = [], onRefresh }: AlertListProps) => {
  const [refreshing, setRefreshing] = React.useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    if (onRefresh) {
      await onRefresh();
    }
    setRefreshing(false);
  };

  const handleNotificationRead = (notificationId: number) => {
    // 알림 읽음 처리 후 목록 새로고침
    if (onRefresh) {
      onRefresh();
    }
  };

  if (!notifications || notifications.length === 0) {
    return (
      <EmptyContainer>
        <StyledText
          fontSize={14}
          fontWeight={400}
          color={COLORS.text.secondary}
        >
          새로운 알림이 없습니다.
        </StyledText>
      </EmptyContainer>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.white }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      <ListContainer>
        {notifications.map(notification => (
          <AlertItem
            key={notification.id}
            notification={notification}
            onRead={handleNotificationRead}
          />
        ))}
      </ListContainer>
    </ScrollView>
  );
};

const ListContainer = styled.View`
  flex: 1;
  width: 100%;
  background-color: ${COLORS.white};
`;

const EmptyContainer = styled.View`
  flex: 1;
  justify-content: center;
  align-items: center;
  padding-vertical: 80px;
`;

export default AlertList;
