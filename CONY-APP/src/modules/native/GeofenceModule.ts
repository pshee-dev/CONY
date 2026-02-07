import { NativeModules, NativeEventEmitter, Platform } from 'react-native';

interface GeofencePoint {
  id: string;
  lat: number;
  lon: number;
  radius: number;
}

interface GeofenceEvent {
  geofenceId: string;
  lat: number;
  lon: number;
  eventType: 'geofenceEnter' | 'geofenceExit';
}

interface GeofenceModuleInterface {
  registerGeofences(geofences: GeofencePoint[]): Promise<boolean>;
  removeGeofences(geofenceIds: string[]): Promise<boolean>;
  removeAllGeofences(): Promise<boolean>;
  getRegisteredGeofenceIds(): Promise<string[]>;
}

const { GeofenceModule: NativeGeofenceModule } = NativeModules;

class GeofenceModuleWrapper implements GeofenceModuleInterface {
  private eventEmitter: NativeEventEmitter | null = null;

  constructor() {
    if (NativeGeofenceModule) {
      this.eventEmitter = new NativeEventEmitter(NativeGeofenceModule);
    } else {
      console.warn('[GeofenceModule] 네이티브 모듈을 찾을 수 없습니다. Platform:', Platform.OS);
      console.warn('[GeofenceModule] 사용 가능한 네이티브 모듈:', Object.keys(NativeModules));
    }
  }

  /**
   * 지오펜스 등록
   */
  async registerGeofences(geofences: GeofencePoint[]): Promise<boolean> {
    if (!NativeGeofenceModule) {
      throw new Error('GeofenceModule이 사용할 수 없습니다. 네이티브 모듈이 제대로 링크되었는지 확인하세요.');
    }

    const geofencesJson = JSON.stringify(geofences);
    return await NativeGeofenceModule.registerGeofences(geofencesJson);
  }

  /**
   * 지오펜스 제거
   */
  async removeGeofences(geofenceIds: string[]): Promise<boolean> {
    if (!NativeGeofenceModule) {
      throw new Error('GeofenceModule이 사용할 수 없습니다.');
    }

    return await NativeGeofenceModule.removeGeofences(geofenceIds);
  }

  /**
   * 모든 지오펜스 제거
   */
  async removeAllGeofences(): Promise<boolean> {
    if (!NativeGeofenceModule) {
      throw new Error('GeofenceModule이 사용할 수 없습니다.');
    }

    return await NativeGeofenceModule.removeAllGeofences();
  }

  /**
   * 등록된 지오펜스 ID 목록 조회
   */
  async getRegisteredGeofenceIds(): Promise<string[]> {
    if (!NativeGeofenceModule) {
      throw new Error('GeofenceModule이 사용할 수 없습니다.');
    }

    return await NativeGeofenceModule.getRegisteredGeofenceIds();
  }

  /**
   * 지오펜스 진입 이벤트 리스너 추가
   */
  addGeofenceEnterListener(callback: (event: GeofenceEvent) => void) {
    if (!this.eventEmitter) {
      console.warn('GeofenceModule 이벤트 에미터를 사용할 수 없습니다.');
      return () => {};
    }

    return this.eventEmitter.addListener('geofenceEnter', callback);
  }

  /**
   * 지오펜스 진출 이벤트 리스너 추가
   */
  addGeofenceExitListener(callback: (event: GeofenceEvent) => void) {
    if (!this.eventEmitter) {
      console.warn('GeofenceModule 이벤트 에미터를 사용할 수 없습니다.');
      return () => {};
    }

    return this.eventEmitter.addListener('geofenceExit', callback);
  }

  /**
   * 모듈 사용 가능 여부 확인
   */
  isAvailable(): boolean {
    return !!NativeGeofenceModule;
  }
}

export const geofenceModule = new GeofenceModuleWrapper();
export type { GeofencePoint, GeofenceEvent };
