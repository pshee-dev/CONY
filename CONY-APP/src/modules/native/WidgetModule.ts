import { NativeModules, Platform } from 'react-native';

interface WidgetModuleInterface {
  updateWidgets(): Promise<number>;
  saveAccessToken(token: string): void;
  saveApiBaseUrl(url: string): void;
}

const { WidgetModule } = NativeModules;

export default Platform.OS === 'android' && WidgetModule
  ? (WidgetModule as WidgetModuleInterface)
  : null;
