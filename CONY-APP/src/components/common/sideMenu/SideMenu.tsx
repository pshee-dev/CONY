import React from 'react';
import { View, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import styled from 'styled-components/native';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';
import { Svg, Path, Circle } from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MENU_WIDTH = SCREEN_WIDTH * 0.75;

const MenuOverlay = styled(Animated.View)`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 999;
`;

const MenuContainer = styled(Animated.View)`
  position: absolute;
  top: 0;
  left: 0;
  width: ${MENU_WIDTH}px;
  height: 100%;
  background-color: ${COLORS.white};
  z-index: 1000;
  padding-top: 60px;
  padding-horizontal: 20px;
`;

const MenuHeader = styled.View`
  padding-bottom: 30px;
  border-bottom-width: 1px;
  border-bottom-color: ${COLORS.background.lightGray};
  margin-bottom: 20px;
`;

const MenuItem = styled.TouchableOpacity`
  flex-direction: row;
  align-items: center;
  padding-vertical: 16px;
  padding-horizontal: 12px;
  border-radius: 8px;
  margin-bottom: 8px;
`;

const MenuItemText = styled.View`
  margin-left: 16px;
`;

const HomeIcon = ({ color }: { color: string }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2}>
    <Path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <Path d="M9 22V12h6v10" />
  </Svg>
);

const UserIcon = ({ color }: { color: string }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2}>
    <Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <Circle cx="12" cy="7" r="4" />
  </Svg>
);

const BellIcon = ({ color }: { color: string }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2}>
    <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <Path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </Svg>
);

interface SideMenuProps {
  visible: boolean;
  onClose: () => void;
}

const SideMenu = ({ visible, onClose }: SideMenuProps) => {
  const navigation = useNavigation();
  const slideAnim = React.useRef(new Animated.Value(-MENU_WIDTH)).current;
  const overlayOpacity = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -MENU_WIDTH,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleMenuClick = (screenName: string) => {
    onClose();
    setTimeout(() => {
      (navigation as any).navigate(screenName);
    }, 300);
  };

  if (!visible) return null;

  return (
    <>
      <MenuOverlay
        style={{ opacity: overlayOpacity }}
        onTouchEnd={onClose}
      />
      <MenuContainer
        style={{
          transform: [{ translateX: slideAnim }],
        }}
      >
        <MenuHeader>
          <StyledText fontSize={24} fontWeight={900} color={COLORS.text.primary}>
            CONY
          </StyledText>
        </MenuHeader>

        <MenuItem onPress={() => handleMenuClick('MainPage')}>
          <HomeIcon color={COLORS.text.primary} />
          <MenuItemText>
            <StyledText fontSize={18} fontWeight={600} color={COLORS.text.primary}>
              메인페이지
            </StyledText>
          </MenuItemText>
        </MenuItem>

        <MenuItem onPress={() => handleMenuClick('Mypage')}>
          <UserIcon color={COLORS.text.primary} />
          <MenuItemText>
            <StyledText fontSize={18} fontWeight={600} color={COLORS.text.primary}>
              마이페이지
            </StyledText>
          </MenuItemText>
        </MenuItem>

        <MenuItem onPress={() => handleMenuClick('AlertPage')}>
          <BellIcon color={COLORS.text.primary} />
          <MenuItemText>
            <StyledText fontSize={18} fontWeight={600} color={COLORS.text.primary}>
              알림
            </StyledText>
          </MenuItemText>
        </MenuItem>

        <MenuItem onPress={() => handleMenuClick('CouponList')}>
          <HomeIcon color={COLORS.text.primary} />
          <MenuItemText>
            <StyledText fontSize={18} fontWeight={600} color={COLORS.text.primary}>
              내 쿠폰함
            </StyledText>
          </MenuItemText>
        </MenuItem>

        <MenuItem onPress={() => handleMenuClick('PaymentMain')}>
          <HomeIcon color={COLORS.text.primary} />
          <MenuItemText>
            <StyledText fontSize={18} fontWeight={600} color={COLORS.text.primary}>
              콘 거래소
            </StyledText>
          </MenuItemText>
        </MenuItem>
      </MenuContainer>
    </>
  );
};

export default SideMenu;
