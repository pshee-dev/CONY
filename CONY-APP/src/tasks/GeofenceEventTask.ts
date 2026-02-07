import { AppRegistry } from 'react-native';
import { geofenceNotificationServiceNative } from '@/services/geofenceNotificationServiceNative';
import notifee, { AndroidImportance } from '@notifee/react-native';

/**
 * Android 백그라운드에서 실행되는 Headless JS 태스크
 * 지오펜스 이벤트를 처리합니다.
 */
const GeofenceEventTask = async (taskData: {
  geofenceId: string;
  lat: number;
  lon: number;
  eventType: 'geofenceEnter' | 'geofenceExit';
}) => {
  const { geofenceId, lat, lon, eventType } = taskData;

  console.log(`[GeofenceEventTask] ${eventType}: ${geofenceId} at (${lat}, ${lon})`);

  try {
    if (eventType === 'geofenceEnter') {
      // 알림 채널 생성 (Android)
      await notifee.createChannel({
        id: 'geofence',
        name: 'Geofence 알림',
        importance: AndroidImportance.HIGH,
        sound: 'default',
      });

      // 즉시 알림 전송
      await notifee.displayNotification({
        title: '근처 매장 알림',
        body: '사용 가능한 기프티콘이 있는 매장 근처에 도착했습니다.',
        android: {
          channelId: 'geofence',
          importance: AndroidImportance.HIGH,
          pressAction: {
            id: 'default',
          },
          data: {
            geofenceId,
            lat: lat.toString(),
            lon: lon.toString(),
          },
        },
      });

      console.log(`[GeofenceEventTask] 알림 전송 완료: ${geofenceId}`);

      // 백엔드에 진입 이벤트 전송 (선택사항, 네트워크가 있을 때만)
      try {
        const { handleEntryEvent } = await import('@/api/geofence/geofenceApi');
        await handleEntryEvent({
          geofenceId,
          lat,
          lon,
        });
        console.log(`[GeofenceEventTask] 진입 이벤트 전송 완료: ${geofenceId}`);
      } catch (apiError) {
        console.warn(`[GeofenceEventTask] 진입 이벤트 전송 실패 (무시):`, apiError);
        // 네트워크 오류는 무시 (알림은 이미 전송됨)
      }
    }
  } catch (error) {
    console.error('[GeofenceEventTask] 처리 실패:', error);
  }
};

AppRegistry.registerHeadlessTask('GeofenceEventTask', () => GeofenceEventTask);
