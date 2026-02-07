/**
 * @format
 */

import 'react-native-gesture-handler';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { setupBackgroundMessageHandler } from './src/services/fcmService';
import './src/tasks/GeofenceEventTask';

// FCM 백그라운드 메시지 핸들러 등록
// React Native Firebase는 setBackgroundMessageHandler를 index.js에서 호출해야 합니다.
// Firebase 초기화는 네이티브 레벨에서 자동으로 이루어지므로, 여기서 호출해도 됩니다.
try {
  setupBackgroundMessageHandler();
} catch (error) {
  // Firebase가 아직 초기화되지 않았을 수 있으므로 에러를 무시합니다.
  // 실제로는 네이티브 레벨에서 자동 초기화되므로 문제없습니다.
  console.warn('[index.js] 백그라운드 메시지 핸들러 설정 중 경고 (무시됨):', error);
}

AppRegistry.registerComponent(appName, () => App);
