import React, { useState } from 'react';
import { Alert, Platform, PermissionsAndroid, Permission, TouchableWithoutFeedback, Modal } from 'react-native';
import styled from 'styled-components/native';
import { useNavigation } from '@react-navigation/native';
import { launchImageLibrary, ImagePickerResponse, MediaType } from 'react-native-image-picker';
import { COLORS } from '../../../constants/colors';
import { StyledText } from '../../../utils/StyledText';
import { Svg, Path, Rect, Line, Polyline, Circle } from 'react-native-svg';
import AILoadingModal from '../atomic/AILoadingModal';

const Container = styled.View`
  justify-content: center;
  align-items: flex-end;
  z-index: 1000;
`;

const Content = styled.View`
  width: 100%;
  background-color: ${COLORS.white};
  border-top-left-radius: 20px;
  border-top-right-radius: 20px;
  padding-top: 12px;
  padding-bottom: 8px;
  padding-left: 20px;
  padding-right: 20px;
  flex-direction: row;
  align-items: center;
  justify-content: space-around;
  position: relative;
  shadow-color: #000;
  shadow-offset: 0px -2px;
  shadow-opacity: 0.1;
  shadow-radius: 10px;
  elevation: 10;
`;

const NavItem = styled.TouchableOpacity`
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 6px;
  flex: 1;
`;

const NavIcon = styled.View`
  width: 20px;
  height: 20px;
  justify-content: center;
  align-items: center;
`;

const CentralButton = styled.TouchableOpacity<{ $isOpen: boolean }>`
  position: absolute;
  top: -25px;
  left: 55%;
  width: 60px;
  height: 60px;
  border-radius: 30px;
  background-color: ${COLORS.primary};
  justify-content: center;
  align-items: center;
  border-width: 3px;
  border-color: ${COLORS.white};
  shadow-color: ${COLORS.background.lightGray};
  shadow-offset: 0px 4px;
  shadow-opacity: 1;
  shadow-radius: 12px;
  elevation: 10;
  z-index: 10;
  margin-left: -30px;
`;

const OptionsOverlay = styled.TouchableOpacity`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.3);
`;

const OptionsContainerWrapper = styled.View`
  position: absolute;
  bottom: 5%;
  padding-bottom: 80px;
  left: 0;
  right: 0;
  align-items: center;
  justify-content: center;
`;

const OptionsContainer = styled.View`
  align-items: center;
  justify-content: center;
  gap: 16px;
`;

const OptionButton = styled.TouchableOpacity<{ $isVisible: boolean }>`
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 12px 20px;
  min-width: 100px;
  background-color: ${COLORS.white};
  border-radius: 30px;
  shadow-color: #000;
  shadow-offset: 0px 4px;
  shadow-opacity: 0.15;
  shadow-radius: 12px;
  elevation: 5;
  opacity: ${props => props.$isVisible ? 1 : 0};
  pointer-events: ${props => props.$isVisible ? 'auto' : 'none'};
`;

const PlusIcon = ({ isOpen }: { isOpen: boolean }) => (
  <Svg
    width={24}
    height={24}
    viewBox="0 0 24 24"
    fill="none"
    stroke={COLORS.white}
    strokeWidth={3}
    style={{ transform: [{ rotate: isOpen ? '45deg' : '0deg' }] }}
  >
    <Line x1="12" y1="5" x2="12" y2="19" />
    <Line x1="5" y1="12" x2="19" y2="12" />
  </Svg>
);

const CardIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={COLORS.text.primary} strokeWidth={2}>
    <Rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
    <Line x1="1" y1="10" x2="23" y2="10" />
  </Svg>
);

const BagIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={COLORS.text.primary} strokeWidth={2}>
    <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <Line x1="3" y1="6" x2="21" y2="6" />
    <Path d="M16 10a4 4 0 0 1-8 0" />
  </Svg>
);

const EditIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={COLORS.text.primary} strokeWidth={2}>
    <Path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <Path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </Svg>
);

const ImageIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={COLORS.text.primary} strokeWidth={2}>
    <Rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <Circle cx="8.5" cy="8.5" r="1.5" />
    <Polyline points="21 15 16 10 5 21" />
  </Svg>
);

const Footer = () => {
  const navigation = useNavigation();
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [isAILoading, setIsAILoading] = useState(false);

  const handleCouponBoxClick = () => {
    (navigation as any).navigate('CouponList');
  };

  const handleAddClick = () => {
    setIsOptionsOpen(prev => !prev);
  };

  const handleOptionsOverlayClick = () => {
    setIsOptionsOpen(false);
  };

  const handleDirectInput = () => {
    setIsOptionsOpen(false);
    (navigation as any).navigate('CouponCreate');
  };

  const requestImagePermission = async () => {
    if (Platform.OS === 'android') {
      try {
        // Android 13 (API 33) 이상에서는 READ_MEDIA_IMAGES 사용
        // Android 12 이하에서는 READ_EXTERNAL_STORAGE 사용
        const androidVersion = Platform.Version;
        let permission: Permission;
        
        if (androidVersion >= 33) {
          permission = PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES;
        } else {
          permission = PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
        }

        // 이미 권한이 있는지 확인
        const checkResult = await PermissionsAndroid.check(permission);
        if (checkResult) {
          return true;
        }

        // 권한 요청
        const granted = await PermissionsAndroid.request(
          permission,
          {
            title: '이미지 접근 권한',
            message: '이미지를 선택하기 위해 갤러리 접근 권한이 필요합니다.',
            buttonNeutral: '나중에',
            buttonNegative: '취소',
            buttonPositive: '허용',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn('권한 요청 오류:', err);
        return false;
      }
    }
    // iOS는 react-native-image-picker가 자동으로 권한을 처리합니다.
    // Info.plist에 NSPhotoLibraryUsageDescription이 필요합니다.
    return true;
  };

  const handleImageUpload = async () => {
    setIsOptionsOpen(false);
    
    try {
      // 권한 요청
      const hasPermission = await requestImagePermission();
      if (!hasPermission) {
        Alert.alert(
          '권한 필요', 
          '이미지를 선택하려면 갤러리 접근 권한이 필요합니다.\n설정에서 권한을 허용해주세요.'
        );
        return;
      }

      // 이미지 라이브러리 열기
      launchImageLibrary(
        {
          mediaType: 'photo' as MediaType,
          includeBase64: false,
          maxHeight: 2000,
          maxWidth: 2000,
          quality: 0.8,
          selectionLimit: 10, // 최대 10개까지 선택 가능
        },
        async (response: ImagePickerResponse) => {
          if (response.didCancel) {
            console.log('사용자가 이미지 선택을 취소했습니다.');
            return;
          } else if (response.errorCode) {
            console.error('ImagePicker Error: ', response.errorCode, response.errorMessage);
            Alert.alert('오류', `이미지 선택 중 오류가 발생했습니다: ${response.errorMessage}`);
            return;
          } else if (response.assets && response.assets.length > 0) {
            try {
              // AI 로딩 모달 표시
              setIsAILoading(true);
              
              // 선택된 이미지를 ImagePickerResponse 형식으로 변환
              const imageFiles = response.assets.map(asset => ({
                uri: asset.uri || '',
                type: asset.type || 'image/jpeg',
                fileName: asset.fileName || `image_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpg`,
              }));

              // OCR 분석 호출
              const { analyzeGifticon } = await import('@/api/gifticon/gifticonApi');
              const analysisResults = await analyzeGifticon(imageFiles);
              
              console.log('OCR 분석 결과:', analysisResults);
              
              // 기프티콘으로 추정되는 이미지만 필터링
              const gifticonLikeResults = analysisResults
                .map((result, index) => ({
                  ...result,
                  originalImageFile: imageFiles[index],
                }))
                .filter((result) => {
                  const fields = result.fields || {};
                  // 기프티콘으로 추정되는 조건:
                  // 1. 브랜드명이나 상품명이 있는 경우
                  // 2. 바코드 번호가 있는 경우
                  // 3. 유효기간이나 가격 정보가 있는 경우
                  // 4. needsReview가 있는 경우 (검토가 필요한 경우도 기프티콘일 가능성)
                  const hasBrandName = fields.brandName && fields.brandName.trim().length > 0;
                  const hasProductName = fields.productName && fields.productName.trim().length > 0;
                  const hasBarcode = fields.barcodeNumber && fields.barcodeNumber.trim().length > 0;
                  const hasExpiryDate = fields.expiryDate && fields.expiryDate.trim().length > 0;
                  const hasPrice = fields.originalPrice && fields.originalPrice > 0;
                  const hasNeedsReview = result.needsReview && result.needsReview.length > 0;
                  
                  return hasBrandName || hasProductName || hasBarcode || hasExpiryDate || hasPrice || hasNeedsReview;
                });
              
              console.log('기프티콘으로 추정되는 이미지:', gifticonLikeResults.length, '개');
              
              // AI 로딩 모달 숨기기
              setIsAILoading(false);

              if (gifticonLikeResults.length === 0) {
                Alert.alert(
                  '기프티콘을 찾을 수 없습니다',
                  '선택한 이미지 중 기프티콘으로 추정되는 이미지가 없습니다.\n다시 선택해주세요.'
                );
                return;
              }

              if (gifticonLikeResults.length < analysisResults.length) {
                Alert.alert(
                  '기프티콘 필터링 완료',
                  `선택한 ${response.assets.length}개 이미지 중 ${gifticonLikeResults.length}개의 기프티콘을 찾았습니다.`
                );
              }

              // CouponCreate 페이지로 이동하면서 필터링된 OCR 결과 전달
              (navigation as any).navigate('CouponCreate', {
                ocrResults: gifticonLikeResults,
              });
            } catch (error: any) {
              console.error('OCR 분석 오류:', error);
              setIsAILoading(false);
              Alert.alert(
                '분석 실패',
                error.message || '이미지 분석 중 오류가 발생했습니다. 다시 시도해주세요.'
              );
            }
          }
        }
      );
    } catch (error) {
      console.error('이미지 선택 오류:', error);
      Alert.alert('오류', '이미지 선택 중 오류가 발생했습니다.');
    }
  };

  const handleDirectUpload = () => {
    setIsOptionsOpen(false);
    (navigation as any).navigate('CouponCreate');
  };

  const handleExchangeClick = () => {
    (navigation as any).navigate('PaymentMain');
  };

  return (
    <>
      <AILoadingModal 
        visible={isAILoading} 
        message="AI가 이미지를 확인하고 있습니다..."
      />
      <Container>
        <Content>
          <NavItem onPress={handleCouponBoxClick}>
            <NavIcon>
              <CardIcon />
            </NavIcon>
            <StyledText fontSize={11} fontWeight={500} color={COLORS.text.primary}>
              내 쿠폰함
            </StyledText>
          </NavItem>

          <CentralButton onPress={handleAddClick} $isOpen={isOptionsOpen}>
            <PlusIcon isOpen={isOptionsOpen} />
          </CentralButton>

          <NavItem onPress={handleExchangeClick}>
            <NavIcon>
              <BagIcon />
            </NavIcon>
            <StyledText fontSize={11} fontWeight={500} color={COLORS.text.primary}>
              콘 거래소
            </StyledText>
          </NavItem>
        </Content>
      </Container>

      <Modal
        visible={isOptionsOpen}
        transparent
        animationType="fade"
        onRequestClose={handleOptionsOverlayClick}
      >
        <OptionsOverlay
          activeOpacity={1}
          onPress={handleOptionsOverlayClick}
        >
          <OptionsContainerWrapper>
            <TouchableWithoutFeedback>
              <OptionsContainer>
                <OptionButton 
                  $isVisible={isOptionsOpen}
                  onPress={handleImageUpload}
                  style={{
                    transform: [{ translateY: isOptionsOpen ? 0 : 20 }],
                  }}
                >
                  <ImageIcon />
                  <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary}>
                    이미지로 자동 등록하기
                  </StyledText>
                </OptionButton>
                <OptionButton 
                  $isVisible={isOptionsOpen}
                  onPress={handleDirectInput}
                  style={{
                    transform: [{ translateY: isOptionsOpen ? 0 : 20 }],
                  }}
                >
                  <EditIcon />
                  <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary}>
                    직접 입력하기
                  </StyledText>
                </OptionButton>
              </OptionsContainer>
            </TouchableWithoutFeedback>
          </OptionsContainerWrapper>
        </OptionsOverlay>
      </Modal>
    </>
  );
};

export default Footer;
