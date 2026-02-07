import React, { useState, useEffect, useCallback } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import MainLayout from '@/components/layout/MainLayout';
import AlertList from '@/components/mypage/AlertList';
import { getMyNotifications } from '@/api/notification/notificationApi';
import type { NotificationResponseDto } from '@/types/notification/notification';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';
import { Alert } from 'react-native';

const AlertPage = () => {
  const navigation = useNavigation();
  const [notifications, setNotifications] = useState<NotificationResponseDto[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      console.log('[AlertPage] 알림 조회 시작...');
      const data = await getMyNotifications();
      console.log('[AlertPage] 알림 조회 성공, 개수:', data?.length || 0);
      setNotifications(data || []);
    } catch (error: any) {
      console.error('[AlertPage] 알림 조회 실패:', error);
      const errorMessage = error?.message || '알림을 불러올 수 없습니다.';
      Alert.alert('오류', errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // 화면이 포커스될 때마다 데이터 다시 불러오기
  useFocusEffect(
    useCallback(() => {
      fetchNotifications();
    }, [fetchNotifications])
  );

  const handleBack = () => {
    (navigation as any).goBack();
  };

  return (
    <MainLayout headerType="back" headerTitle="알림" onBack={handleBack}>
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <AlertList notifications={notifications} onRefresh={fetchNotifications} />
      )}
    </MainLayout>
  );
};

export default AlertPage;
