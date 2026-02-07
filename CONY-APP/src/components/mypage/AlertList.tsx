import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyledText } from '@/utils/StyledText';
import { COLORS } from '@/constants/colors';
import AlertItem from './AlertItem';
import { API_BASE_URL } from '@/constants/api';

interface ApiResponse<T> {
  status: string;
  message: string;
  data: T;
}

interface NotificationResponse {
  id: number;
  title: string;
  body: string;
  notificationType: string;
  createdAt: string;
  read: boolean;
}

interface AlertData {
  id: number;
  gifticonId?: number;
  type: 'EXPIRY' | 'LOCATION';
  brandName: string;
  productName: string;
  serverMessage: string;
  imageUrl: string;
  userName: string;
  remainingDays?: number;
  distance?: number;
  couponId?: number;
  read: boolean;
}

const AlertList = () => {
  const [alerts, setAlerts] = useState<AlertData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const transformNotification = (notification: NotificationResponse): AlertData | null => {
    try {
      let bodyData: any = {};
      try {
        bodyData = JSON.parse(notification.body);
        console.log(`[AlertList] 파싱된 바디(${notification.id}):`, bodyData);
      } catch {
        bodyData = { 
          productName: '',
          serverMessage: notification.body
        };
      }

      return {
        id: notification.id,
        gifticonId: bodyData.gifticonId || bodyData.couponId,
        type: notification.notificationType === 'GEOFENCE' ? 'LOCATION' : 'EXPIRY',
        brandName: notification.title,
        productName: bodyData.productName || '',
        imageUrl: bodyData.imageUrl || bodyData.gifticonUrl || '',
        userName: bodyData.userName,
        distance: bodyData.distance || 100,
        read: notification.read,
        serverMessage: bodyData.serverMessage || ''
      };
    } catch (err) {
      console.error('알림 데이터 변환 실패:', err, notification);
      return null;
    }
  };

  useEffect(() => {

    const fetchAlerts = async () => {
      try {
        setLoading(true);
        setError(false);

        const token = await AsyncStorage.getItem('accessToken');

        if (token) {
          console.log(`[AlertList] 토큰 존재: ${token.substring(0, 20)}... (전체 길이: ${token.length})`);
        } else {
          console.warn(`[AlertList] ⚠️ 토큰이 없습니다!`);
        }

        const url = `http://10.0.2.2:8080/api/manage/v1/notifications`;
        console.log(`[AlertList] GET ${url}`);
        console.log(`[AlertList] API_BASE_URL: ${API_BASE_URL}`);

        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        console.log(`[AlertList] Request headers:`, JSON.stringify(headers, null, 2));
        console.log(`[AlertList] Authorization 헤더 존재:`, !!headers['Authorization']);
        
        const response = await fetch(url, {
          method: 'GET',
          headers,
        });

        console.log('[AlertList] Response status:', response.status);

        if (!response.ok) {
          let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
          try {
            const errorText = await response.text();
            if (errorText) {
              try {
                const errorJson = JSON.parse(errorText);
                if (errorJson.message) {
                  errorMessage = errorJson.message;
                }
                console.error('[AlertList] API Error Response:', {
                  status: response.status,
                  error: errorJson
                });
              } catch {
                if (errorText.length < 200) {
                  errorMessage = errorText;
                }
              }
            }
          } catch {
          }
          throw new Error(errorMessage);
        }

        const contentType = response.headers.get('content-type');

        if (!contentType || !contentType.includes('application/json')) {
          throw new Error(`예상치 못한 응답 형식입니다. (Content-Type: ${contentType || '없음'})`);
        }

        const result: ApiResponse<NotificationResponse[]> = await response.json();
        console.log('[AlertList] 원본 응답 데이터:', JSON.stringify(result, null, 2));
        
        if (result.status !== 'SUCCESS') {
          throw new Error(result.message);
        }

        const transformedAlerts = result.data
          .map((notification) => transformNotification(notification))
          .filter((alert): alert is AlertData => alert !== null);
        
        console.log('[AlertList] 변환된 알림 개수:', transformedAlerts.length);
        setAlerts(transformedAlerts);
      } catch (err) {
        console.error('[AlertList] 알림 조회 중 오류 발생:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchAlerts();
  }, []);

  // 로딩 중
  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  // 에러 발생
  if (error) {
    return (
      <View style={styles.centerContainer}>
        <StyledText fontSize={14} fontWeight={400} color={COLORS.text.secondary}>
          알림을 불러오는 데 실패했습니다.
        </StyledText>
      </View>
    );
  }

  // 알림 없음
  if (!alerts || alerts.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <StyledText fontSize={14} fontWeight={400} color={COLORS.text.secondary}>
          새로운 알림이 없습니다.
        </StyledText>
      </View>
    );
  }

  // 알림 목록 표시
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.listContainer}>
        {alerts.map((alert) => (
          <AlertItem key={alert.id} {...alert} />
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  listContainer: {
    flex: 1,
    width: '100%',
    paddingBottom: 40,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  }
});

export default AlertList;
