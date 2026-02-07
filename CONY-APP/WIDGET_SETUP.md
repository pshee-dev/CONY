# Android 위젯 설정 가이드

## 개요
Android 홈 화면에 기프티콘 위젯을 추가하여 근처 기프티콘 또는 유효기간 임박 기프티콘을 빠르게 확인할 수 있습니다.

## 기능
- **근처 기프티콘**: 현재 위치 기준 2km 반경 내 사용 가능한 기프티콘 표시
- **유효기간 임박**: 유효기간이 임박한 기프티콘 표시
- **빠른 접근**: 위젯에서 기프티콘 클릭 시 상세 페이지로 바로 이동
- **자동 새로고침**: 30분마다 자동 업데이트 (또는 수동 새로고침 버튼)

## 구현된 파일

### Android 네이티브
- `GifticonWidgetProvider.kt`: 위젯 Provider 클래스
- `GifticonWidgetService.kt`: 위젯 데이터 로딩 서비스
- `GifticonWidgetConfigActivity.kt`: 위젯 설정 Activity
- `WidgetModule.kt`: React Native에서 위젯 제어를 위한 네이티브 모듈
- `WidgetPackage.kt`: React Native 패키지 등록

### 레이아웃
- `widget_layout.xml`: 위젯 메인 레이아웃
- `widget_item.xml`: 리스트 아이템 레이아웃
- `widget_info.xml`: 위젯 메타데이터

### React Native
- `WidgetModule.ts`: 위젯 모듈 타입 정의
- `App.tsx`: 위젯 Intent 처리 및 토큰 저장

## 사용 방법

### 1. 위젯 추가
1. Android 홈 화면에서 빈 공간을 길게 누릅니다
2. "위젯" 또는 "Widgets"를 선택합니다
3. "ConyApp" 앱을 찾아 위젯을 선택합니다
4. 위젯 타입 선택 화면에서 "근처 기프티콘" 또는 "유효기간 임박"을 선택합니다
5. "확인" 버튼을 누릅니다

### 2. 위젯 사용
- 위젯의 새로고침 버튼을 눌러 수동으로 업데이트할 수 있습니다
- 리스트의 기프티콘을 클릭하면 앱이 열리고 해당 기프티콘의 상세 페이지로 이동합니다

### 3. 위젯 업데이트
위젯은 다음 경우에 자동으로 업데이트됩니다:
- 앱이 로그인할 때 (토큰 저장)
- 30분마다 자동 업데이트
- 수동 새로고침 버튼 클릭

## 주의사항

1. **위치 권한**: 근처 기프티콘 위젯을 사용하려면 위치 권한이 필요합니다
2. **로그인 필요**: 위젯은 로그인된 사용자의 기프티콘만 표시합니다
3. **네트워크**: 위젯은 인터넷 연결이 필요합니다

## 개발자 참고사항

### 위젯 업데이트 트리거
React Native에서 위젯을 수동으로 업데이트하려면:

```typescript
import WidgetModule from '@/modules/native/WidgetModule';

// 위젯 업데이트
if (WidgetModule) {
  await WidgetModule.updateWidgets();
}
```

### 토큰 및 API URL 저장
앱이 로그인할 때 자동으로 토큰과 API URL이 위젯에 저장됩니다.
수동으로 저장하려면:

```typescript
if (WidgetModule) {
  await WidgetModule.saveAccessToken(accessToken);
  await WidgetModule.saveApiBaseUrl(API_BASE_URL);
}
```

## 문제 해결

### 위젯이 표시되지 않는 경우
1. 앱을 완전히 종료하고 다시 시작해보세요
2. Android 설정 > 앱 > ConyApp > 저장 공간 > 데이터 삭제 후 재로그인
3. 위젯을 제거하고 다시 추가해보세요

### 위젯이 업데이트되지 않는 경우
1. 위젯의 새로고침 버튼을 눌러보세요
2. 앱이 로그인되어 있는지 확인하세요
3. 인터넷 연결을 확인하세요

### 위젯 클릭 시 앱이 열리지 않는 경우
1. 앱이 설치되어 있는지 확인하세요
2. 앱을 한 번 실행한 후 다시 시도해보세요
