import { AppRegistry } from 'react-native';
import { geofenceNotificationServiceNative } from '@/services/geofenceNotificationServiceNative';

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
      // 진입 이벤트 처리
      await geofenceNotificationServiceNative.refreshGeofenceList(lat, lon);
    }
  } catch (error) {
    console.error('[GeofenceEventTask] 처리 실패:', error);
  }
};

AppRegistry.registerHeadlessTask('GeofenceEventTask', () => GeofenceEventTask);
