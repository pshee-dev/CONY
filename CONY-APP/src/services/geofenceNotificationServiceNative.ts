import notifee, { AndroidImportance } from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getNearbyStores, handleEntryEvent } from '@/api/geofence/geofenceApi';
import { getMyGifticons } from '@/api/gifticon/gifticonApi';
import type { GifticonListResponseDto } from '@/types/gifticon/gifticon';
import { Platform, AppState, AppStateStatus, PermissionsAndroid } from 'react-native';
import { geofenceModule, type GeofencePoint, type GeofenceEvent } from '@/modules/native/GeofenceModule';
import type { GeofenceResponseDto, MapPoint } from '@/types/geofence/geofence';

interface NotificationState {
  notifiedStores: Set<string>; // 이미 알림을 보낸 매장 ID들
}

class GeofenceNotificationServiceNative {
  private notificationState: NotificationState = {
    notifiedStores: new Set(),
  };
  private userCoupons: GifticonListResponseDto[] = [];
  private isEnabled = false;
  private hasPermission = false;
  private appStateSubscription: any = null;
  private enterListener: any = null;
  private exitListener: any = null;
  private currentGeofences: GeofencePoint[] = [];

  /**
   * 알림 권한 요청
   */
  async requestNotificationPermission(): Promise<boolean> {
    try {
      const settings = await notifee.requestPermission();
      const granted = settings.authorizationStatus >= 1; // 1: AUTHORIZED, 2: PROVISIONAL
      this.hasPermission = granted;
      return granted;
    } catch (error) {
      console.error('알림 권한 요청 실패:', error);
      this.hasPermission = false;
      return false;
    }
  }

  /**
   * 위치 권한 요청
   */
  async requestLocationPermission(): Promise<boolean> {
    if (Platform.OS === 'ios') {
      // iOS는 네이티브 모듈에서 권한을 처리하므로 여기서는 true 반환
      // 실제 권한 확인은 네이티브 모듈에서 수행됨
      console.log('[GeofenceService] iOS 위치 권한 확인 - 네이티브 모듈에서 처리');
      return true;
    }

    // Android
    try {
      const androidVersion = Platform.Version;
      const permission = androidVersion >= 33
        ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
        : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;

      // 위치 권한 확인
      const fineLocation = PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION;
      const coarseLocation = PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION;
      const backgroundLocation = PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION;

      const hasFineLocation = await PermissionsAndroid.check(fineLocation as any);
      const hasCoarseLocation = await PermissionsAndroid.check(coarseLocation as any);
      const hasBackgroundLocation = await PermissionsAndroid.check(backgroundLocation as any);

      if (hasFineLocation && hasBackgroundLocation) {
        return true;
      }

      // 권한 요청
      const permissions = [fineLocation, coarseLocation];
      if (androidVersion >= 29) {
        permissions.push(backgroundLocation);
      }

      const result = await PermissionsAndroid.requestMultiple(permissions as any);
      
      return (
        result[fineLocation] === PermissionsAndroid.RESULTS.GRANTED &&
        result[coarseLocation] === PermissionsAndroid.RESULTS.GRANTED &&
        (androidVersion < 29 || result[backgroundLocation] === PermissionsAndroid.RESULTS.GRANTED)
      );
    } catch (err) {
      console.warn('[GeofenceService] 위치 권한 요청 오류:', err);
      return false;
    }
  }

  /**
   * 사용자의 기프티콘 목록 가져오기
   */
  async loadUserCoupons(): Promise<void> {
    try {
      const response = await getMyGifticons({ page: 0, size: 100 });
      this.userCoupons = response.content;
      console.log(`[GeofenceService] 사용자 기프티콘 ${this.userCoupons.length}개 로드됨`);
    } catch (error) {
      console.error('[GeofenceService] 기프티콘 목록 로드 실패:', error);
    }
  }

  /**
   * 브랜드 ID 추출
   */
  private getBrandIds(): number[] {
    const brandIds = new Set<number>();
    this.userCoupons.forEach(coupon => {
      const brandId = (coupon as any).brandId;
      if (brandId) {
        brandIds.add(brandId);
      }
    });
    return Array.from(brandIds);
  }

  /**
   * 지오펜스 등록 (백엔드에서 받은 매장 목록을 네이티브 모듈에 등록)
   */
  private async registerGeofencesFromStores(stores: MapPoint[]): Promise<void> {
    if (!geofenceModule.isAvailable()) {
      console.warn('[GeofenceService] 네이티브 Geofence 모듈을 사용할 수 없습니다.');
      return;
    }

    const geofences: GeofencePoint[] = stores.map(store => ({
      id: store.id,
      lat: store.lat,
      lon: store.lon,
      radius: store.triggerRadius,
    }));

    try {
      await geofenceModule.registerGeofences(geofences);
      this.currentGeofences = geofences;
      console.log(`[GeofenceService] 지오펜스 등록 완료: ${geofences.length}개`);
    } catch (error: any) {
      console.error('[GeofenceService] 지오펜스 등록 실패:', error);
      // iOS에서 "항상 허용" 권한이 필요한 경우 에러 메시지 개선
      if (Platform.OS === 'ios' && error?.code === 'PERMISSION_ERROR') {
        throw new Error('백그라운드 위치 알림을 사용하려면 "항상 허용" 위치 권한이 필요합니다.\n\n설정 > 개인정보 보호 및 보안 > 위치 서비스 > ConyApp에서 "항상"을 선택해주세요.');
      }
      throw error;
    }
  }

  /**
   * 지오펜스 진입 처리
   */
  private async handleGeofenceEntry(event: GeofenceEvent): Promise<void> {
    try {
      console.log(`[GeofenceService] 진입 이벤트: ${event.geofenceId}`);
      
      // 진입 이벤트 전송
      await handleEntryEvent({
        geofenceId: event.geofenceId,
        lat: event.lat,
        lon: event.lon,
      });

      // 알림 전송 (중복 방지)
      if (!this.notificationState.notifiedStores.has(event.geofenceId)) {
        // 매장 정보는 백엔드에서 받아와야 하지만, 일단 ID만으로 알림
        await this.sendNotification(event.geofenceId, event.lat, event.lon);
        this.notificationState.notifiedStores.add(event.geofenceId);
      }
    } catch (error) {
      console.error(`[GeofenceService] 진입 이벤트 처리 실패: ${event.geofenceId}`, error);
    }
  }

  /**
   * 지오펜스 진출 처리
   */
  private async handleGeofenceExit(event: GeofenceEvent): Promise<void> {
    try {
      console.log(`[GeofenceService] 진출 이벤트: ${event.geofenceId}`);
      
      // 알림 상태에서 제거 (다시 진입 시 알림 가능하도록)
      this.notificationState.notifiedStores.delete(event.geofenceId);

      // 진출 시 진입 이벤트를 다시 백엔드에 보냄 (진출을 알리기 위해)
      await handleEntryEvent({
        geofenceId: event.geofenceId,
        lat: event.lat,
        lon: event.lon,
      });
    } catch (error) {
      console.error(`[GeofenceService] 진출 이벤트 처리 실패: ${event.geofenceId}`, error);
    }
  }

  /**
   * 알림 전송
   */
  private async sendNotification(geofenceId: string, lat: number, lon: number): Promise<void> {
    try {
      // 매장 이름은 나중에 백엔드에서 받아올 수 있음
      const title = '근처 매장 알림';
      const body = `사용 가능한 기프티콘이 있는 매장 근처에 도착했습니다.`;

      await notifee.displayNotification({
        title,
        body,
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
    } catch (error) {
      console.error('[GeofenceService] 알림 전송 실패:', error);
    }
  }

  /**
   * 주변 매장 조회 및 지오펜스 등록
   * 초기 로드 시 또는 주기적으로 호출하여 지오펜스 목록 갱신
   */
  private async refreshGeofences(lat: number, lon: number): Promise<void> {
    try {
      const request = {
        lat,
        lon,
        radius: 2000, // 2km 반경
        brandIds: this.getBrandIds(),
      };

      const response = await getNearbyStores(request);
      
      // 사용자가 가진 기프티콘과 관련된 매장만 필터링
      const relevantStores = this.findRelevantStores(response.points);
      
      // 네이티브 모듈에 지오펜스 등록
      await this.registerGeofencesFromStores(relevantStores);
    } catch (error: any) {
      console.error('[GeofenceService] 지오펜스 갱신 실패:', error);
      // iOS에서 위치 권한 에러인 경우 다시 throw하여 상위에서 처리
      if (Platform.OS === 'ios' && error?.message?.includes('항상 허용')) {
        throw error;
      }
      // 다른 에러는 무시 (서비스는 계속 실행)
    }
  }

  /**
   * 사용자가 가진 기프티콘과 관련된 매장 찾기
   */
  private findRelevantStores(points: MapPoint[]): MapPoint[] {
    if (this.userCoupons.length === 0) {
      return [];
    }

    const userBrandIds = new Set(
      this.userCoupons
        .map(coupon => (coupon as any).brandId)
        .filter((id): id is number => id !== undefined && id !== null)
    );

    if (userBrandIds.size === 0) {
      return [];
    }

    return points.filter(point => {
      if (!point.includedStores || point.includedStores.length === 0) {
        return false;
      }

      return point.includedStores.some(store => 
        store.brandId && userBrandIds.has(store.brandId)
      );
    });
  }

  /**
   * 앱 상태 변경 처리
   */
  private handleAppStateChange = (nextAppState: AppStateStatus): void => {
    if (nextAppState === 'active' && this.isEnabled) {
      // 앱이 포그라운드로 돌아오면 지오펜스 목록 갱신
      // 위치는 네이티브 모듈에서 관리하므로 여기서는 갱신만 수행
      console.log('[GeofenceService] 앱 포그라운드 복귀, 지오펜스 상태 확인');
    }
  };

  /**
   * 백그라운드 감시 시작
   */
  async start(): Promise<void> {
    if (this.isEnabled) {
      console.log('[GeofenceService] 이미 백그라운드 감시가 실행 중입니다.');
      return;
    }

    if (!geofenceModule.isAvailable()) {
      const platform = Platform.OS === 'ios' ? 'iOS' : 'Android';
      throw new Error(`네이티브 Geofence 모듈을 사용할 수 없습니다.\n\n${platform}에서 모듈이 제대로 링크되지 않았습니다.\n\n해결 방법:\n1. Xcode/Android Studio에서 프로젝트를 Clean Build\n2. 앱을 완전히 삭제하고 재설치\n3. 개발 서버 재시작 (npm start -- --reset-cache)`);
    }

    const hasNotificationPermission = await this.requestNotificationPermission();
    if (!hasNotificationPermission) {
      throw new Error('알림 권한이 필요합니다.');
    }

    console.log('[GeofenceService] 위치 권한 확인 중...');
    const hasLocationPermission = await this.requestLocationPermission();
    if (!hasLocationPermission) {
      throw new Error('위치 권한이 필요합니다.');
    }
    console.log('[GeofenceService] 위치 권한 확인 완료');

    // 사용자 기프티콘 로드
    console.log('[GeofenceService] 사용자 기프티콘 로드 중...');
    await this.loadUserCoupons();
    console.log('[GeofenceService] 사용자 기프티콘 로드 완료:', this.userCoupons.length, '개');

    // 네이티브 모듈 이벤트 리스너 등록 (먼저 등록하여 이벤트를 받을 수 있도록)
    this.enterListener = geofenceModule.addGeofenceEnterListener((event) => {
      this.handleGeofenceEntry(event);
    });

    this.exitListener = geofenceModule.addGeofenceExitListener((event) => {
      this.handleGeofenceExit(event);
    });

    // 앱 상태 변경 감지
    this.appStateSubscription = AppState.addEventListener('change', this.handleAppStateChange);

    // 초기 지오펜스 등록을 위해 현재 위치로 nearby API 호출
    // 이후에는 네이티브 모듈이 진입/진출만 알림
    console.log('[GeofenceService] 현재 위치 확인 중...');
    try {
      const Geolocation = require('@react-native-community/geolocation').default;
      await new Promise<void>((resolve, reject) => {
        const timeoutId = setTimeout(() => {
          console.warn('[GeofenceService] 위치 확인 타임아웃, 서비스는 시작하지만 지오펜스는 나중에 등록됩니다.');
          resolve();
        }, 20000); // 20초 타임아웃

        Geolocation.getCurrentPosition(
          async (position: any) => {
            clearTimeout(timeoutId);
            try {
              console.log('[GeofenceService] 위치 획득 성공:', position.coords.latitude, position.coords.longitude);
              await this.refreshGeofences(
                position.coords.latitude,
                position.coords.longitude
              );
              console.log('[GeofenceService] 지오펜스 등록 완료');
              resolve();
            } catch (error) {
              console.error('[GeofenceService] 지오펜스 등록 실패:', error);
              // 지오펜스 등록 실패해도 서비스는 시작
              resolve();
            }
          },
          (error: any) => {
            clearTimeout(timeoutId);
            console.error('[GeofenceService] 초기 위치 확인 실패:', error);
            // 위치 확인 실패해도 서비스는 시작 (나중에 위치를 얻으면 자동으로 등록됨)
            resolve();
          },
          {
            enableHighAccuracy: false,
            timeout: 20000,
            maximumAge: 300000,
          }
        );
      });
    } catch (error) {
      console.error('[GeofenceService] 위치 확인 실패:', error);
      // 위치 확인 실패해도 서비스는 시작
    }

    this.isEnabled = true;
    console.log('[GeofenceService] 네이티브 Geofence 알림 서비스 시작됨');
  }

  /**
   * 백그라운드 감시 중지
   */
  stop(): void {
    if (!this.isEnabled) {
      return;
    }

    // 이벤트 리스너 제거
    this.enterListener?.remove();
    this.exitListener?.remove();
    this.enterListener = null;
    this.exitListener = null;

    // 앱 상태 구독 제거
    this.appStateSubscription?.remove();
    this.appStateSubscription = null;

    // 네이티브 모듈에서 모든 지오펜스 제거
    if (geofenceModule.isAvailable()) {
      geofenceModule.removeAllGeofences().catch((error) => {
        console.error('[GeofenceService] 지오펜스 제거 실패:', error);
      });
    }

    this.notificationState.notifiedStores.clear();
    this.currentGeofences = [];
    this.isEnabled = false;
    console.log('[GeofenceService] 네이티브 Geofence 알림 서비스 중지됨');
  }

  /**
   * 상태 조회
   */
  getStatus(): { enabled: boolean; hasPermission: boolean } {
    return {
      enabled: this.isEnabled,
      hasPermission: this.hasPermission,
    };
  }

  /**
   * 알림 상태 초기화 (중복 알림 방지 해제)
   */
  resetNotifications(): void {
    this.notificationState.notifiedStores.clear();
    console.log('[GeofenceService] 알림 상태 초기화됨');
  }

  /**
   * 지오펜스 목록 갱신 (수동 호출)
   */
  async refreshGeofenceList(lat: number, lon: number): Promise<void> {
    if (!this.isEnabled) {
      return;
    }

    await this.refreshGeofences(lat, lon);
  }
}

export const geofenceNotificationServiceNative = new GeofenceNotificationServiceNative();
