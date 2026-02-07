import Foundation
import CoreLocation
import React

@objc(GeofenceModule)
class GeofenceModule: RCTEventEmitter {
    
    override static func moduleName() -> String! {
        return "GeofenceModule"
    }
    private var locationManager: CLLocationManager?
    private var monitoredRegions: [String: CLCircularRegion] = [:]
    
    override init() {
        super.init()
        setupLocationManager()
    }
    
    private func setupLocationManager() {
        locationManager = CLLocationManager()
        locationManager?.delegate = self
        locationManager?.desiredAccuracy = kCLLocationAccuracyHundredMeters
        locationManager?.pausesLocationUpdatesAutomatically = false
        
        // 백그라운드 위치 업데이트 활성화 (Info.plist에 UIBackgroundModes가 설정되어 있어야 함)
        // Region Monitoring은 백그라운드에서 자동으로 작동하지만,
        // 정확한 위치 업데이트를 위해 allowsBackgroundLocationUpdates 설정
        if Bundle.main.object(forInfoDictionaryKey: "UIBackgroundModes") != nil {
            locationManager?.allowsBackgroundLocationUpdates = true
        }
    }
    
    override static func requiresMainQueueSetup() -> Bool {
        return false
    }
    
    override func supportedEvents() -> [String]! {
        return ["geofenceEnter", "geofenceExit"]
    }
    
    // MARK: - React Native Methods
    
    @objc
    func registerGeofences(_ geofencesJson: String, resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
        guard let locationManager = locationManager else {
            rejecter("INIT_ERROR", "LocationManager가 초기화되지 않았습니다.", nil)
            return
        }
        
        // 위치 권한 확인
        let status = locationManager.authorizationStatus
        if status != .authorizedAlways {
            rejecter("PERMISSION_ERROR", "항상 허용 위치 권한이 필요합니다.", nil)
            return
        }
        
        // 백그라운드 위치 업데이트 활성화 (Info.plist에 UIBackgroundModes가 설정되어 있어야 함)
        if Bundle.main.object(forInfoDictionaryKey: "UIBackgroundModes") != nil {
            locationManager.allowsBackgroundLocationUpdates = true
        }
        
        // 백그라운드 위치 업데이트 시작 (정확한 위치 좌표를 얻기 위해)
        locationManager.startUpdatingLocation()
        
        do {
            guard let data = geofencesJson.data(using: .utf8),
                  let geofencesArray = try JSONSerialization.jsonObject(with: data) as? [[String: Any]] else {
                rejecter("PARSE_ERROR", "지오펜스 데이터 파싱 실패", nil)
                return
            }
            
            // 기존 모니터링 중지
            for region in locationManager.monitoredRegions {
                if let circularRegion = region as? CLCircularRegion {
                    locationManager.stopMonitoring(for: circularRegion)
                }
            }
            monitoredRegions.removeAll()
            
            // 새로운 지오펜스 등록
            for geofenceDict in geofencesArray {
                guard let id = geofenceDict["id"] as? String,
                      let lat = geofenceDict["lat"] as? Double,
                      let lon = geofenceDict["lon"] as? Double,
                      let radius = geofenceDict["radius"] as? Double else {
                    continue
                }
                
                let region = CLCircularRegion(
                    center: CLLocationCoordinate2D(latitude: lat, longitude: lon),
                    radius: radius,
                    identifier: id
                )
                region.notifyOnEntry = true
                region.notifyOnExit = true
                
                locationManager.startMonitoring(for: region)
                monitoredRegions[id] = region
            }
            
            print("[GeofenceModule] 지오펜스 등록 성공: \(geofencesArray.count)개")
            resolver(true)
        } catch {
            rejecter("PARSE_ERROR", "지오펜스 데이터 파싱 실패: \(error.localizedDescription)", error)
        }
    }
    
    @objc
    func removeGeofences(_ geofenceIds: [String], resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
        guard let locationManager = locationManager else {
            rejecter("INIT_ERROR", "LocationManager가 초기화되지 않았습니다.", nil)
            return
        }
        
        for id in geofenceIds {
            if let region = monitoredRegions[id] {
                locationManager.stopMonitoring(for: region)
                monitoredRegions.removeValue(forKey: id)
            }
        }
        
        print("[GeofenceModule] 지오펜스 제거 성공: \(geofenceIds.count)개")
        resolver(true)
    }
    
    @objc
    func removeAllGeofences(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
        guard let locationManager = locationManager else {
            rejecter("INIT_ERROR", "LocationManager가 초기화되지 않았습니다.", nil)
            return
        }
        
        // 모든 지오펜스 모니터링 중지
        for region in locationManager.monitoredRegions {
            if let circularRegion = region as? CLCircularRegion {
                locationManager.stopMonitoring(for: circularRegion)
            }
        }
        monitoredRegions.removeAll()
        
        // 백그라운드 위치 업데이트 중지
        locationManager.stopUpdatingLocation()
        locationManager.allowsBackgroundLocationUpdates = false
        
        print("[GeofenceModule] 모든 지오펜스 제거 성공")
        resolver(true)
    }
    
    @objc
    func getRegisteredGeofenceIds(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
        let ids = Array(monitoredRegions.keys)
        resolver(ids)
    }
}

// MARK: - CLLocationManagerDelegate

extension GeofenceModule: CLLocationManagerDelegate {
    func locationManager(_ manager: CLLocationManager, didEnterRegion region: CLRegion) {
        guard let circularRegion = region as? CLCircularRegion else { return }
        
        let currentLocation = manager.location
        let params: [String: Any] = [
            "geofenceId": circularRegion.identifier,
            "lat": currentLocation?.coordinate.latitude ?? 0.0,
            "lon": currentLocation?.coordinate.longitude ?? 0.0,
            "eventType": "geofenceEnter"
        ]
        
        print("[GeofenceModule] 지오펜스 진입: \(circularRegion.identifier)")
        sendEvent(withName: "geofenceEnter", body: params)
    }
    
    func locationManager(_ manager: CLLocationManager, didExitRegion region: CLRegion) {
        guard let circularRegion = region as? CLCircularRegion else { return }
        
        let currentLocation = manager.location
        let params: [String: Any] = [
            "geofenceId": circularRegion.identifier,
            "lat": currentLocation?.coordinate.latitude ?? 0.0,
            "lon": currentLocation?.coordinate.longitude ?? 0.0,
            "eventType": "geofenceExit"
        ]
        
        print("[GeofenceModule] 지오펜스 진출: \(circularRegion.identifier)")
        sendEvent(withName: "geofenceExit", body: params)
    }
    
    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        print("[GeofenceModule] 위치 관리자 오류: \(error.localizedDescription)")
    }
    
    func locationManager(_ manager: CLLocationManager, monitoringDidFailFor region: CLRegion?, withError error: Error) {
        print("[GeofenceModule] 지오펜스 모니터링 실패: \(error.localizedDescription)")
    }
}

