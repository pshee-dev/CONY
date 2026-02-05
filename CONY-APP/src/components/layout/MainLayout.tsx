import React, { ReactNode, useState, useRef } from 'react';
import styled from 'styled-components/native';
import { GestureHandlerRootView, PanGestureHandler, State } from 'react-native-gesture-handler';
import Header from '@/components/common/header/Header';
import Footer from '@/components/common/footer/Footer';
import SideMenu from '@/components/common/sideMenu/SideMenu';
import { COLORS } from '@/constants/colors';

const Container = styled.View`
  flex: 1;
`;


const ContentSection = styled.ScrollView.attrs({
  contentContainerStyle: {
    paddingBottom: '5%',
  },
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
  const panGestureRef = useRef(null);

  const handleScroll = (event: any) => {
    const newScrollTop = event.nativeEvent.contentOffset.y;
    setScrollTop(newScrollTop);
    onScroll?.(newScrollTop);
  };

  const handleGestureEvent = (event: any) => {
    const { translationX } = event.nativeEvent;
    // 좌측에서 우측으로 스와이프 (translationX > 0)
    if (translationX > 50 && !menuVisible) {
      setMenuVisible(true);
    }
  };

  const handleGestureStateChange = (event: any) => {
    const { state, translationX } = event.nativeEvent;
    
    if (state === State.END) {
      // 스와이프 거리가 충분하면 메뉴 열기/닫기
      if (translationX > 100 && !menuVisible) {
        setMenuVisible(true);
      } else if (translationX < -100 && menuVisible) {
        setMenuVisible(false);
      }
    }
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Container>
        <PanGestureHandler
          ref={panGestureRef}
          onGestureEvent={handleGestureEvent}
          onHandlerStateChange={handleGestureStateChange}
          activeOffsetX={10}
          failOffsetY={[-10, 10]}
        >
          <Container>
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
          </Container>
        </PanGestureHandler>
        <SideMenu visible={menuVisible} onClose={() => setMenuVisible(false)} />
      </Container>
    </GestureHandlerRootView>
  );
};

export default MainLayout;
