import React, { ReactNode, useState, useRef } from 'react';
import styled from 'styled-components/native';
import { GestureHandlerRootView, PanGestureHandler, State } from 'react-native-gesture-handler';
import { Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from '@/components/common/header/Header';
import Footer from '@/components/common/footer/Footer';
import SideMenu from '@/components/common/sideMenu/SideMenu';
import { COLORS } from '@/constants/colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_AREA_WIDTH = SCREEN_WIDTH * 0.1; // 좌측 10% 영역

const Container = styled(SafeAreaView)`
  flex: 1;
`;

const InnerContainer = styled.View`
  flex: 1;
`;


const ContentSection = styled.ScrollView.attrs({

})`
  flex: 1;
`;



interface MainLayoutProps {
  children: ReactNode;
  headerType?: 'default' | 'main' | 'back';
  headerTitle?: ReactNode;
  onBack?: () => void;
  onNotificationClick?: () => void;
  onProfileClick?: () => void;
  onScroll?: (scrollTop: number) => void;
  isAtTop?: boolean;
}

const MainLayout = ({
  children,
  headerType = 'main',
  headerTitle,
  onBack,
  onNotificationClick,
  onProfileClick,
  onScroll,
  isAtTop = false,
}: MainLayoutProps) => {
  const [scrollTop, setScrollTop] = useState(0);
  const [menuVisible, setMenuVisible] = useState(false);
  const [gestureStartX, setGestureStartX] = useState<number | null>(null);
  const [isGestureEnabled, setIsGestureEnabled] = useState(false);
  const panGestureRef = useRef(null);

  const handleScroll = (event: any) => {
    const newScrollTop = event.nativeEvent.contentOffset.y;
    setScrollTop(newScrollTop);
    onScroll?.(newScrollTop);
  };

  const handleGestureEvent = (event: any) => {
    // 제스처가 활성화된 경우에만 처리
    if (!isGestureEnabled) return;
    
    const { translationX } = event.nativeEvent;
    // 좌측에서 우측으로 스와이프 (translationX > 0)
    if (translationX > 50 && !menuVisible) {
      setMenuVisible(true);
    }
  };

  const handleGestureStateChange = (event: any) => {
    const { state, translationX, translationY, x, absoluteX } = event.nativeEvent;
    
    if (state === State.BEGAN) {
      // 제스처 시작 위치 확인 (좌측 10% 영역인지 체크)
      const startX = absoluteX !== undefined ? absoluteX : x;
      setGestureStartX(startX);
      
      // 좌측 10% 영역에서 시작한 경우에만 제스처 활성화
      if (startX !== undefined && startX <= SWIPE_AREA_WIDTH) {
        setIsGestureEnabled(true);
        console.log('[MainLayout] 좌측 10% 영역에서 제스처 시작:', startX);
      } else {
        setIsGestureEnabled(false);
      }
    } else if (state === State.ACTIVE) {
      // 제스처가 활성화된 경우에만 처리
      if (!isGestureEnabled) return;
      
      // 수평 스크롤(캐러셀)과 수직 스크롤 구분
      // 수평 스크롤이 더 크면 캐러셀 제스처로 간주하고 사이드 메뉴 제스처 무시
      const absTranslationX = Math.abs(translationX);
      const absTranslationY = Math.abs(translationY);
      
      // 수평 스크롤이 수직 스크롤보다 크면 캐러셀 제스처로 간주
      if (absTranslationX > absTranslationY && absTranslationX > 20) {
        setIsGestureEnabled(false);
        console.log('[MainLayout] 수평 스크롤 감지 - 사이드 메뉴 제스처 비활성화');
        return;
      }
    } else if (state === State.END || state === State.CANCELLED || state === State.FAILED) {
      // 제스처가 활성화된 경우에만 메뉴 열기/닫기 처리
      if (isGestureEnabled) {
        if (state === State.END) {
          // 수평 스크롤이 수직 스크롤보다 작을 때만 사이드 메뉴 처리
          const absTranslationX = Math.abs(translationX);
          const absTranslationY = Math.abs(translationY);
          
          // 수평 스크롤이 수직 스크롤보다 크면 캐러셀 제스처로 간주
          if (absTranslationX <= absTranslationY || absTranslationX < 50) {
            // 스와이프 거리가 충분하면 메뉴 열기/닫기
            if (translationX > 100 && !menuVisible) {
              setMenuVisible(true);
            } else if (translationX < -100 && menuVisible) {
              setMenuVisible(false);
            }
          }
        }
      }
      
      // 제스처 종료 시 상태 초기화
      setGestureStartX(null);
      setIsGestureEnabled(false);
    }
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Container>
        <PanGestureHandler
          ref={panGestureRef}
          onGestureEvent={handleGestureEvent}
          onHandlerStateChange={handleGestureStateChange}
          activeOffsetX={[-10, 10]}
          failOffsetY={[-10, 10]}
        >
          <InnerContainer>
            <Header
              type={headerType}
              title={headerTitle}
              onBack={onBack}
              onNotificationClick={onNotificationClick}
              onProfileClick={onProfileClick}
              onMenuClick={() => setMenuVisible(true)}
              isAtTop={isAtTop}
              scrollTop={scrollTop}
            />
            <ContentSection
              showsVerticalScrollIndicator={false}
              onScroll={handleScroll}
              scrollEventThrottle={16}
            >
              {children}
            </ContentSection>
            <Footer />
          </InnerContainer>
        </PanGestureHandler>
        <SideMenu visible={menuVisible} onClose={() => setMenuVisible(false)} />
      </Container>
    </GestureHandlerRootView>
  );
};

export default MainLayout;
