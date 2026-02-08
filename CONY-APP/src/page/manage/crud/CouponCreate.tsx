import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  ScrollView,
  Alert,
  BackHandler,
  Dimensions,
  Platform,
  PermissionsAndroid,
  ActivityIndicator,
} from 'react-native';
import styled from 'styled-components/native';
import { useNavigation, useRoute } from '@react-navigation/native';
import ImagePicker from 'react-native-image-crop-picker';
import RNFS from 'react-native-fs';
import InfoModifyCard from '@/components/InfoModify/InfoModifyCard';
import {
  GifticonRegisterRequestDto,
  GifticonType,
} from '@/types/gifticon/gifticon';
import { COLORS } from '@/constants/colors';
import { DefaultButton } from '@/components/common/atomic/Button';
import ContentLayout from '@/components/layout/ContentLayout';
import { showConfirm } from '@/utils/utils';
import {
  registerGifticons,
  registerGifticonsWithImage,
  getCategories,
} from '@/api/gifticon/gifticonApi';
import { CategoryResponseDto } from '@/types/gifticon/gifticon';
import { getMyRooms } from '@/api/room/roomApi';
import { StyledText } from '@/utils/StyledText';
import { Svg, Line, Circle } from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH * 0.9; // 90% 너비
const CARD_SPACING = 30;
const SLIDE_WIDTH = CARD_WIDTH + CARD_SPACING;

const Container = styled.View`
  align-items: center;
  justify-content: center;
  width: 100%;
  padding-bottom: 20px;
  position: relative;
`;

const CardWrapper = styled.View`
  position: relative;
  width: ${CARD_WIDTH}px;
  margin-right: ${CARD_SPACING}px;
  align-items: center;
`;

const DeleteButton = styled.TouchableOpacity`
  position: absolute;
  top: 10px;
  right: 8%;
  width: 32px;
  height: 32px;
  border-radius: 16px;
  background-color: ${COLORS.background.lightGray};
  align-items: center;
  justify-content: center;
  z-index: 10;
  shadow-color: #000;
  shadow-offset: 0px 2px;
  shadow-opacity: 0.1;
  shadow-radius: 6px;
  elevation: 3;
`;

const Pagination = styled.View`
  flex-direction: row;
  justify-content: center;
  align-items: center;
  margin-top: 0px;
  margin-bottom: 10px;
  gap: 8px;
`;

const PaginationDot = styled.View<{ $isActive: boolean }>`
  width: 8px;
  height: 8px;
  border-radius: 4px;
  background-color: ${props =>
    props.$isActive ? COLORS.primary : COLORS.text.secondary};
`;

const AddButtonWrapper = styled.View`
  width: 100%;
  margin-bottom: 16px;
  align-items: center;
  justify-content: center;
`;

const AddButton = styled.TouchableOpacity`
  border-radius: 8px;
  padding: 12px 24px;
  align-items: center;
  justify-content: center;
  background-color: transparent;
`;

const ButtonContainer = styled.View`
  flex-direction: column;
  align-items: center;
  gap: 16px;
  width: 60%;
  margin: 20px;
  margin-bottom: 60px;
`;

const CloseIcon = () => (
  <Svg
    width={16}
    height={16}
    viewBox="0 0 24 24"
    fill="none"
    stroke={COLORS.text.primary}
    strokeWidth={2.5}
  >
    <Line x1="18" y1="6" x2="6" y2="18" />
    <Line x1="6" y1="6" x2="18" y2="18" />
  </Svg>
);

interface CouponFormData {
  id: string;
  imageUrl: string;
  imageFile?: { uri: string; type?: string; name?: string }; // 실제 이미지 파일 정보 (원본)
  thumbnailFile?: { uri: string; type?: string; name?: string }; // 썸네일 이미지 파일 정보
  giftCardName: string;
  barcode: string;
  store: string;
  type: 'product' | 'amount';
  price: number;
  expirationDate: string;
  // 자동 판매 설정
  isAutoSellEnabled?: boolean;
  scheduledSaleDate?: string; // YYYY-MM-DD 형식
  plannedSalePrice?: number;
  // Room(폴더) 설정
  roomId?: number;
}

const CouponCreate = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const horizontalScrollRef = useRef<ScrollView>(null);
  const { ocrResults } = (route.params as any) || {};
  const [isLoading, setIsLoading] = useState(false);

  // OCR 결과가 있으면 OCR 데이터로 초기화, 없으면 빈 폼
  const initialCoupons: CouponFormData[] =
    ocrResults && ocrResults.length > 0
      ? ocrResults.map((result: any, index: number) => {
          const fields = result.fields || {};
          return {
            id: `coupon-${index}`,
            imageUrl: result.imageUrl || '',
            imageFile: result.originalImageFile
              ? {
                  uri: result.originalImageFile.uri,
                  type: result.originalImageFile.type || 'image/jpeg',
                  name:
                    result.originalImageFile.fileName || `image_${index}.jpg`,
                }
              : undefined,
            thumbnailFile: undefined,
            giftCardName: fields.productName || '',
            barcode: fields.barcodeNumber || '',
            store: fields.brandName || '',
            type: (fields.gifticonType === 'PREPAID' ? 'amount' : 'product') as
              | 'product'
              | 'amount',
            price: fields.originalPrice || 0,
            expirationDate: fields.expiryDate || '',
            isAutoSellEnabled: false,
            scheduledSaleDate: undefined,
            plannedSalePrice: undefined,
            roomId: undefined,
          };
        })
      : [
          {
            id: 'coupon-0',
            imageUrl: '',
            imageFile: undefined,
            giftCardName: '',
            barcode: '',
            store: '',
            type: 'product',
            price: 0,
            expirationDate: '',
            isAutoSellEnabled: false,
            scheduledSaleDate: undefined,
            plannedSalePrice: undefined,
            roomId: undefined,
          },
        ];

  const [coupons, setCoupons] = useState<CouponFormData[]>(initialCoupons);
  const [rooms, setRooms] = useState<any[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<number | undefined>(
    undefined,
  );
  const [categories, setCategories] = useState<CategoryResponseDto[]>([]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const categoryList = await getCategories();
        setCategories(categoryList);
      } catch (err) {
        console.error('카테고리 조회 실패:', err);
      }
    };

    fetchCategories();
  }, []);

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const roomList = await getMyRooms();
        setRooms(roomList);
        // 첫 번째 Room을 기본 선택
        if (roomList.length > 0) {
          setSelectedRoomId(roomList[0].roomId);
          // 모든 쿠폰에 기본 Room 설정
          setCoupons(prevCoupons =>
            prevCoupons.map(coupon => ({
              ...coupon,
              roomId: roomList[0].roomId,
            })),
          );
        }
      } catch (error) {
        console.error('Room 목록 조회 실패:', error);
      }
    };

    fetchRooms();
  }, []);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        handleBackWithAlert();
        return true; // 이벤트 소비
      },
    );

    return () => backHandler.remove();
  }, [navigation]);

  const handleBack = () => {
    if ((navigation as any).canGoBack()) {
      (navigation as any).goBack();
    }
  };

  const handleBackWithAlert = () => {
    showConfirm('페이지에서 나갈 시 작성한 내용이 저장되지 않습니다.', [
      {
        text: '취소',
        style: 'cancel',
        onPress: () => {
          // 취소 시 아무것도 하지 않음
        },
      },
      {
        text: '확인',
        style: 'destructive',
        onPress: () => {
          handleBack();
        },
      },
    ]);
  };

  const requestImagePermission = async (): Promise<boolean> => {
    if (Platform.OS === 'android') {
      try {
        // Android 13 (API 33) 이상에서는 READ_MEDIA_IMAGES 사용
        // Android 12 이하에서는 READ_EXTERNAL_STORAGE 사용
        const androidVersion = Platform.Version;
        let permission: any;

        if (androidVersion >= 33) {
          permission = PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES;
        } else {
          permission = PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
        }

        // 이미 권한이 있는지 확인
        const checkResult = await PermissionsAndroid.check(permission as any);
        if (checkResult) {
          return true;
        }

        // 권한 요청
        const granted = await PermissionsAndroid.request(permission as any, {
          title: '이미지 접근 권한',
          message: '이미지를 선택하려면 갤러리 접근 권한이 필요합니다.',
          buttonNeutral: '나중에',
          buttonNegative: '취소',
          buttonPositive: '확인',
        });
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

  const handleImageSelect = async (couponId: string) => {
    try {
      // 권한 요청
      const hasPermission = await requestImagePermission();
      if (!hasPermission) {
        Alert.alert(
          '권한 필요',
          '이미지를 선택하려면 갤러리 접근 권한이 필요합니다.\n설정에서 권한을 허용해주세요.',
        );
        return;
      }

      // 이미지 선택 후 자동으로 크롭
      try {
        // 이미지 선택
        const selectedImage = await ImagePicker.openPicker({
          width: 2000,
          height: 2000,
          cropping: false,
          compressImageQuality: 0.9,
          mediaType: 'photo',
        });

        console.log(
          '[handleImageSelect] 이미지 선택 완료:',
          selectedImage.path,
        );

        // 선택한 이미지를 크롭기로 열기
        let imagePath = selectedImage.path;

        // file:// 제거
        if (imagePath.startsWith('file://')) {
          imagePath = imagePath.replace('file://', '');
        }

        // 파일 존재 확인
        const fileExists = await RNFS.exists(imagePath);
        if (!fileExists) {
          // 원본 경로로 재시도
          imagePath = selectedImage.path;
        }

        console.log('[handleImageSelect] 크롭에 사용할 경로:', imagePath);

        // 크롭기 열기
        const croppedImage = await ImagePicker.openCropper({
          path: imagePath,
          width: 2000,
          height: 2000,
          cropping: true,
          cropperToolbarTitle: '이미지 영역 선택',
          compressImageQuality: 0.9,
          mediaType: 'photo',
        });

        const imageFile = {
          uri: croppedImage.path,
          type: croppedImage.mime || 'image/jpeg',
          name: croppedImage.filename || `image_${Date.now()}.jpg`,
        };

        console.log('[handleImageSelect] 크롭 완료:', imageFile);

        // 크롭된 이미지를 원본으로 저장
        setCoupons(prevCoupons =>
          prevCoupons.map(coupon =>
            coupon.id === couponId
              ? {
                  ...coupon,
                  imageUrl: croppedImage.path,
                  imageFile: imageFile,
                  thumbnailFile: undefined, // 썸네일은 별도로 생성
                }
              : coupon,
          ),
        );

        console.log('[handleImageSelect] 이미지 업데이트 완료');
      } catch (error: any) {
        const errorMessage =
          error?.message || error?.toString() || '알 수 없는 오류';
        const errorCode = error?.code || '';

        console.error('[handleImageSelect] 이미지 선택/크롭 오류:', {
          message: errorMessage,
          code: errorCode,
          error: error,
        });

        // 사용자가 취소한 경우가 아니면 에러 표시
        if (
          errorMessage !== 'User cancelled image selection' &&
          errorCode !== 'E_PICKER_CANCELLED' &&
          !errorMessage.includes('cancelled') &&
          !errorMessage.includes('User cancelled')
        ) {
          Alert.alert(
            '오류',
            `이미지 선택/크롭 중 오류가 발생했습니다: ${errorMessage}`,
          );
        } else {
          console.log(
            '[handleImageSelect] 사용자가 이미지 선택/크롭을 취소했습니다.',
          );
        }
      }
    } catch (error) {
      console.error('이미지 선택 오류:', error);
      Alert.alert('오류', '이미지 선택 중 오류가 발생했습니다.');
    }
  };

  const handleThumbnailCreate = async (couponId: string) => {
    const coupon = coupons.find(c => c.id === couponId);
    if (!coupon || (!coupon.imageUrl && !coupon.imageFile)) {
      Alert.alert('알림', '먼저 이미지를 등록해주세요.');
      return;
    }

    try {
      // 권한 요청
      const hasPermission = await requestImagePermission();
      if (!hasPermission) {
        Alert.alert(
          '권한 필요',
          '이미지를 선택하려면 갤러리 접근 권한이 필요합니다.\n설정에서 권한을 허용해주세요.',
        );
        return;
      }

      // 이미지 경로 가져오기 - imageFile.uri 우선 사용
      let imagePath = '';

      if (coupon.imageFile?.uri) {
        imagePath = coupon.imageFile.uri;
      } else if (coupon.imageUrl) {
        imagePath = coupon.imageUrl;
      }

      if (!imagePath) {
        Alert.alert('알림', '이미지 경로를 찾을 수 없습니다.');
        return;
      }

      console.log('[handleThumbnailCreate] 원본 이미지 경로:', imagePath);
      console.log('[handleThumbnailCreate] imageFile:', coupon.imageFile);
      console.log('[handleThumbnailCreate] imageUrl:', coupon.imageUrl);

      // 원격 이미지는 썸네일 생성 시에도 사용하지 않음 (등록 시에는 로컬 이미지만 사용)
      if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
        Alert.alert(
          '알림',
          '썸네일 생성은 직접 선택한 이미지에서만 가능합니다.',
        );
        return;
      }

      // react-native-image-crop-picker의 openCropper는 경로 형식에 민감함
      // 크롭된 이미지 경로가 임시 캐시 경로일 수 있으므로, 직접 크롭 대신 이미지를 다시 선택하게 함
      console.log('[handleThumbnailCreate] 원본 경로:', imagePath);
      console.log('[handleThumbnailCreate] Platform.OS:', Platform.OS);

      // 크롭된 이미지 경로가 임시 캐시 경로인 경우, 이미지를 다시 선택하게 함
      // 또는 직접 크롭 시도
      let croppedImage;
      
      try {
        // 먼저 현재 경로로 크롭 시도
        // Android에서 절대 경로인 경우 file:// 추가 시도
        let finalPath = imagePath;
        
        if (Platform.OS === 'android' && !imagePath.startsWith('file://') && !imagePath.startsWith('content://') && imagePath.startsWith('/')) {
          finalPath = `file://${imagePath}`;
        } else if (Platform.OS === 'ios' && !imagePath.startsWith('file://') && !imagePath.startsWith('ph://') && imagePath.startsWith('/')) {
          finalPath = `file://${imagePath}`;
        }

        console.log('[handleThumbnailCreate] 크롭 시도 경로:', finalPath);

        croppedImage = await ImagePicker.openCropper({
          path: finalPath,
          width: 400,
          height: 400,
          cropping: true,
          cropperToolbarTitle: '썸네일 영역 선택',
          compressImageQuality: 0.7,
          mediaType: 'photo',
        });
      } catch (firstError: any) {
        const errorMessage = firstError?.message || firstError?.toString() || '알 수 없는 오류';
        const errorCode = firstError?.code || '';
        
        console.log('[handleThumbnailCreate] 첫 번째 크롭 시도 실패:', {
          error: errorMessage,
          code: errorCode,
          path: imagePath,
        });

        // E_NO_IMAGE_DATA_FOUND 에러인 경우, 이미지를 다시 선택하게 함
        if (errorCode === 'E_NO_IMAGE_DATA_FOUND' || errorMessage.includes('Cannot find image data')) {
          console.log('[handleThumbnailCreate] 이미지 데이터를 찾을 수 없음, 이미지를 다시 선택합니다.');
          
          try {
            // 이미지를 다시 선택
            const selectedImage = await ImagePicker.openPicker({
              width: 2000,
              height: 2000,
              cropping: false,
              compressImageQuality: 0.9,
              mediaType: 'photo',
            });

            console.log('[handleThumbnailCreate] 이미지 재선택 완료:', selectedImage.path);

            // 선택한 이미지를 크롭기로 열기
            croppedImage = await ImagePicker.openCropper({
              path: selectedImage.path,
              width: 400,
              height: 400,
              cropping: true,
              cropperToolbarTitle: '썸네일 영역 선택',
              compressImageQuality: 0.7,
              mediaType: 'photo',
            });
          } catch (pickerError: any) {
            const pickerErrorMessage = pickerError?.message || pickerError?.toString() || '알 수 없는 오류';
            const pickerErrorCode = pickerError?.code || '';
            
            // 사용자가 취소한 경우가 아니면 에러 표시
            if (
              pickerErrorMessage !== 'User cancelled image selection' &&
              pickerErrorCode !== 'E_PICKER_CANCELLED' &&
              !pickerErrorMessage.includes('cancelled') &&
              !pickerErrorMessage.includes('User cancelled')
            ) {
              throw pickerError;
            } else {
              // 사용자가 취소한 경우, 원본 에러를 throw하지 않고 그냥 리턴
              console.log('[handleThumbnailCreate] 사용자가 이미지 선택을 취소했습니다.');
              return;
            }
          }
        } else {
          // 다른 에러인 경우 그대로 throw
          throw firstError;
        }
      }

      const thumbnailFile = {
        uri: croppedImage.path,
        type: croppedImage.mime || 'image/jpeg',
        name: `thumbnail_${Date.now()}.jpg`,
      };

      setCoupons(prevCoupons =>
        prevCoupons.map(c => (c.id === couponId ? { ...c, thumbnailFile } : c)),
      );

      console.log('[handleThumbnailCreate] 썸네일 생성 완료:', thumbnailFile);
    } catch (cropError: any) {
      const errorMessage =
        cropError?.message || cropError?.toString() || '알 수 없는 오류';
      const errorCode = cropError?.code || '';

      console.error('[handleThumbnailCreate] 썸네일 크롭 실패:', {
        error: cropError,
        message: errorMessage,
        code: errorCode,
        stack: cropError?.stack,
      });

      // 사용자가 취소한 경우가 아니면 에러 표시
      if (
        errorMessage !== 'User cancelled image selection' &&
        errorCode !== 'E_PICKER_CANCELLED' &&
        !errorMessage.includes('cancelled') &&
        !errorMessage.includes('User cancelled')
      ) {
        Alert.alert(
          '오류',
          `썸네일 생성에 실패했습니다.\n\n에러: ${errorMessage}\n\n코드: ${
            errorCode || '없음'
          }`,
        );
      } else {
        console.log(
          '[handleThumbnailCreate] 사용자가 썸네일 크롭을 취소했습니다.',
        );
      }
    }
  };

  const handleAddCoupon = () => {
    const newCoupon: CouponFormData = {
      id: `coupon-${Date.now()}`,
      imageUrl: '',
      imageFile: undefined,
      giftCardName: '',
      barcode: '',
      store: '',
      type: 'product',
      price: 0,
      expirationDate: '',
      isAutoSellEnabled: false,
      scheduledSaleDate: undefined,
      plannedSalePrice: undefined,
      roomId: selectedRoomId,
    };
    setCoupons(prevCoupons => [...prevCoupons, newCoupon]);
    // 새 쿠폰으로 스크롤
    setTimeout(() => {
      horizontalScrollRef.current?.scrollTo({
        x: coupons.length * SLIDE_WIDTH,
        animated: true,
      });
      setCurrentIndex(coupons.length);
    }, 100);
  };

  const handleDeleteCoupon = (id: string) => {
    if (coupons.length <= 1) {
      Alert.alert('알림', '최소 하나의 쿠폰 카드는 필요합니다.');
      return;
    }

    Alert.alert('삭제 확인', '이 쿠폰 카드를 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: () => {
          const newCoupons = coupons.filter(coupon => coupon.id !== id);
          setCoupons(newCoupons);
          // 삭제 후 첫 번째 카드로 이동
          setTimeout(() => {
            horizontalScrollRef.current?.scrollTo({
              x: 0,
              animated: true,
            });
            setCurrentIndex(0);
          }, 100);
        },
      },
    ]);
  };

  const handleScroll = (event: any) => {
    const scrollPosition = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollPosition / SLIDE_WIDTH);
    setCurrentIndex(index);
  };

  const updateCoupon = (
    id: string,
    field: keyof CouponFormData,
    value: any,
  ) => {
    setCoupons(prevCoupons =>
      prevCoupons.map(coupon =>
        coupon.id === id ? { ...coupon, [field]: value } : coupon,
      ),
    );
  };

  const handleRegister = async () => {
    // 필수 필드 검증
    const invalidCoupons = coupons.filter(
      coupon =>
        !coupon.giftCardName ||
        !coupon.barcode ||
        !coupon.store ||
        !coupon.expirationDate ||
        coupon.price <= 0,
    );

    if (invalidCoupons.length > 0) {
      Alert.alert(
        '오류',
        '모든 필수 항목을 입력해주세요. (가격은 0보다 커야 합니다)',
      );
      return;
    }

    // 날짜 검증 (과거 날짜 체크)
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const invalidDateCoupons = coupons.filter(coupon => {
      if (!coupon.expirationDate) return true;
      let dateStr = coupon.expirationDate;
      if (dateStr.includes('/')) {
        dateStr = dateStr.replace(/\//g, '-');
      }
      const expiryDate = new Date(dateStr);
      expiryDate.setHours(0, 0, 0, 0);
      return expiryDate < today;
    });

    if (invalidDateCoupons.length > 0) {
      Alert.alert('오류', '유효기간은 오늘 이후 날짜여야 합니다.');
      return;
    }

    try {
      setIsLoading(true);

      // 이미지 파일이 있는 경우 각 쿠폰마다 개별 등록, 없으면 한번에 등록
      const hasImageFile = coupons.some(coupon => coupon.imageFile);

      if (hasImageFile) {
        // 각 쿠폰마다 개별적으로 등록 (각 쿠폰의 이미지 파일 사용)
        const registrationPromises = coupons.map(async coupon => {
          // 날짜 형식 변환
          let formattedDate = coupon.expirationDate;
          if (formattedDate.includes('/')) {
            formattedDate = formattedDate.replace(/\//g, '-');
          }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(formattedDate)) {
            throw new Error(`날짜 형식이 올바르지 않습니다: ${formattedDate}`);
          }

          // 자동 판매 날짜 형식 변환
          let formattedSaleDate: string | undefined = undefined;
          if (coupon.isAutoSellEnabled && coupon.scheduledSaleDate) {
            formattedSaleDate = coupon.scheduledSaleDate.includes('/')
              ? coupon.scheduledSaleDate.replace(/\//g, '-')
              : coupon.scheduledSaleDate;
          }

          const registerData: GifticonRegisterRequestDto = {
            brandName: coupon.store.trim(),
            productName: coupon.giftCardName.trim(),
            barcodeNumber: coupon.barcode.trim(),
            expiryDate: formattedDate,
            originalPrice: coupon.price,
            type: (coupon.type === 'amount'
              ? 'PREPAID'
              : 'PRODUCT') as GifticonType,
            imageUrl: '', // multipart 요청일 때는 빈 문자열
            scheduledSaleDate: formattedSaleDate,
            plannedSalePrice:
              coupon.isAutoSellEnabled && coupon.plannedSalePrice
                ? coupon.plannedSalePrice
                : undefined,
            roomId: coupon.roomId, // 선택된 방 ID
          };

          // 각 쿠폰의 이미지 파일로 등록
          if (coupon.imageFile) {
            // 등록 시에는 사용자가 직접 선택한 로컬 이미지만 사용
            // 원격 이미지는 사용하지 않음 (S3에 이미지가 없으므로)
            const imageUri = coupon.imageFile.uri;
            const isRemoteImage =
              imageUri.startsWith('http://') || imageUri.startsWith('https://');

            if (isRemoteImage) {
              // 원격 이미지는 등록 시 사용하지 않음
              console.warn(
                `[CouponCreate] 원격 이미지는 등록 시 사용할 수 없습니다: ${imageUri}`,
              );
              throw new Error(
                `등록 시에는 직접 선택한 이미지만 사용할 수 있습니다. (${coupon.giftCardName})`,
              );
            }

            // 로컬 파일 존재 여부 확인
            let validImageFile = coupon.imageFile;
            let validThumbnailFile = coupon.thumbnailFile;

            try {
              let imagePath = imageUri;
              if (imagePath.startsWith('file://')) {
                imagePath = imagePath.replace('file://', '');
              }
              const imageExists = await RNFS.exists(imagePath);
              if (!imageExists) {
                console.error(
                  `[CouponCreate] 이미지 파일이 존재하지 않음: ${imagePath}`,
                );
                throw new Error(
                  `이미지 파일을 찾을 수 없습니다: ${coupon.giftCardName}`,
                );
              }
              console.log(`[CouponCreate] 이미지 파일 확인 완료: ${imagePath}`);
            } catch (imageCheckError: any) {
              console.error(
                `[CouponCreate] 이미지 파일 확인 실패:`,
                imageCheckError,
              );
              throw new Error(
                `이미지 파일 확인 실패 (${coupon.giftCardName}): ${imageCheckError.message}`,
              );
            }

            // 썸네일 파일 검증 (있는 경우)
            if (coupon.thumbnailFile) {
              const thumbnailUri = coupon.thumbnailFile.uri;
              const isRemoteThumbnail =
                thumbnailUri.startsWith('http://') ||
                thumbnailUri.startsWith('https://');

              if (isRemoteThumbnail) {
                // 원격 썸네일은 사용하지 않음
                console.warn(
                  `[CouponCreate] 원격 썸네일은 사용하지 않음: ${thumbnailUri}`,
                );
                validThumbnailFile = undefined;
              } else {
                try {
                  let thumbnailPath = thumbnailUri;
                  if (thumbnailPath.startsWith('file://')) {
                    thumbnailPath = thumbnailPath.replace('file://', '');
                  }
                  const thumbnailExists = await RNFS.exists(thumbnailPath);
                  if (!thumbnailExists) {
                    console.warn(
                      `[CouponCreate] 썸네일 파일이 존재하지 않음: ${thumbnailPath}`,
                    );
                    validThumbnailFile = undefined; // 썸네일이 없어도 계속 진행
                  } else {
                    console.log(
                      `[CouponCreate] 썸네일 파일 확인 완료: ${thumbnailPath}`,
                    );
                  }
                } catch (thumbnailCheckError) {
                  console.warn(
                    `[CouponCreate] 썸네일 파일 확인 실패:`,
                    thumbnailCheckError,
                  );
                  validThumbnailFile = undefined; // 썸네일이 없어도 계속 진행
                }
              }
            }

            console.log(`쿠폰 "${coupon.giftCardName}" 등록 중 (이미지 포함)`);
            // 썸네일은 사용자가 직접 생성한 것만 사용 (자동 생성 안 함)
            await registerGifticonsWithImage(
              [registerData],
              validImageFile,
              validThumbnailFile,
            );
          } else {
            console.log(`쿠폰 "${coupon.giftCardName}" 등록 중 (이미지 없음)`);
            await registerGifticons([registerData]);
          }
        });

        // 모든 등록이 완료될 때까지 대기
        await Promise.all(registrationPromises);
      } else {
        // imageFile이 없는 경우 - imageUrl만 있거나 이미지가 없는 경우
        // 등록 시에는 원격 이미지 다운로드를 하지 않고, imageUrl을 그대로 전달
        const registerData: GifticonRegisterRequestDto[] = coupons.map(
          coupon => {
            let formattedDate = coupon.expirationDate;
            if (formattedDate.includes('/')) {
              formattedDate = formattedDate.replace(/\//g, '-');
            }
            if (!/^\d{4}-\d{2}-\d{2}$/.test(formattedDate)) {
              throw new Error(
                `날짜 형식이 올바르지 않습니다: ${formattedDate}`,
              );
            }

            let formattedSaleDate: string | undefined = undefined;
            if (coupon.isAutoSellEnabled && coupon.scheduledSaleDate) {
              formattedSaleDate = coupon.scheduledSaleDate.includes('/')
                ? coupon.scheduledSaleDate.replace(/\//g, '-')
                : coupon.scheduledSaleDate;
            }

            return {
              brandName: coupon.store.trim(),
              productName: coupon.giftCardName.trim(),
              barcodeNumber: coupon.barcode.trim(),
              expiryDate: formattedDate,
              originalPrice: coupon.price,
              type: (coupon.type === 'amount'
                ? 'PREPAID'
                : 'PRODUCT') as GifticonType,
              imageUrl: coupon.imageUrl || '', // imageUrl이 있으면 전달, 없으면 빈 문자열
              scheduledSaleDate: formattedSaleDate,
              plannedSalePrice:
                coupon.isAutoSellEnabled && coupon.plannedSalePrice
                  ? coupon.plannedSalePrice
                  : undefined,
              roomId: coupon.roomId,
            };
          },
        );

        console.log('등록할 데이터:', JSON.stringify(registerData, null, 2));
        await registerGifticons(registerData);
      }

      setIsLoading(false);
      Alert.alert(
        '성공',
        `${coupons.length}개의 쿠폰이 성공적으로 등록되었습니다.`,
      );
      if ((navigation as any).canGoBack()) {
        (navigation as any).goBack();
      }
    } catch (error: any) {
      setIsLoading(false);
      console.error('쿠폰 등록 실패:', error);
      const errorMessage = error?.message || '쿠폰 등록에 실패했습니다.';
      Alert.alert('오류', errorMessage);
    }
  };

  return (
    <ContentLayout
      headerType="back"
      headerTitle="쿠폰 등록"
      onBack={handleBackWithAlert}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        <Container>
          {/* Pagination */}
          {coupons.length > 1 && (
            <Pagination>
              {coupons.map((_, index) => (
                <PaginationDot key={index} $isActive={index === currentIndex} />
              ))}
            </Pagination>
          )}

          {/* Horizontal Carousel */}
          <ScrollView
            ref={horizontalScrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            snapToInterval={SLIDE_WIDTH}
            decelerationRate="fast"
            onScroll={handleScroll}
            scrollEventThrottle={16}
            contentContainerStyle={{
              paddingHorizontal: (SCREEN_WIDTH - CARD_WIDTH) / 2,
            }}
            style={{ width: '100%', paddingVertical: 30 }}
          >
            {coupons.map(coupon => (
              <CardWrapper key={coupon.id}>
                {coupons.length > 1 && (
                  <DeleteButton onPress={() => handleDeleteCoupon(coupon.id)}>
                    <CloseIcon />
                  </DeleteButton>
                )}
                <InfoModifyCard
                  imageUrl={coupon.imageUrl}
                  thumbnailUrl={coupon.thumbnailFile?.uri}
                  giftCardName={coupon.giftCardName}
                  barcode={coupon.barcode}
                  store={coupon.store}
                  type={coupon.type}
                  price={coupon.price}
                  expirationDate={coupon.expirationDate}
                  isAutoSellEnabled={coupon.isAutoSellEnabled}
                  scheduledSaleDate={coupon.scheduledSaleDate}
                  plannedSalePrice={coupon.plannedSalePrice}
                  selectedRoomId={coupon.roomId}
                  categories={categories}
                  onImageEdit={() => handleImageSelect(coupon.id)}
                  onThumbnailCreate={() => handleThumbnailCreate(coupon.id)}
                  onGiftCardNameChange={value =>
                    updateCoupon(coupon.id, 'giftCardName', value)
                  }
                  onBarcodeChange={value =>
                    updateCoupon(coupon.id, 'barcode', value)
                  }
                  onStoreChange={value =>
                    updateCoupon(coupon.id, 'store', value)
                  }
                  onTypeChange={type => updateCoupon(coupon.id, 'type', type)}
                  onPriceChange={value =>
                    updateCoupon(coupon.id, 'price', value)
                  }
                  onExpirationDateChange={value =>
                    updateCoupon(coupon.id, 'expirationDate', value)
                  }
                  onAutoSellToggle={enabled =>
                    updateCoupon(coupon.id, 'isAutoSellEnabled', enabled)
                  }
                  onSaleDateChange={date =>
                    updateCoupon(coupon.id, 'scheduledSaleDate', date)
                  }
                  onSaleAmountChange={amount =>
                    updateCoupon(coupon.id, 'plannedSalePrice', amount)
                  }
                  onRoomSelect={roomId =>
                    updateCoupon(coupon.id, 'roomId', roomId)
                  }
                />
              </CardWrapper>
            ))}
          </ScrollView>

          {/* Add Button */}
          <AddButtonWrapper>
            <AddButton onPress={handleAddCoupon}>
              <StyledText
                fontSize={14}
                fontWeight={600}
                color={COLORS.background.gray}
              >
                쿠폰 더 등록하기
              </StyledText>
            </AddButton>
          </AddButtonWrapper>

          {/* Register Button */}
          <ButtonContainer>
            <DefaultButton onPress={handleRegister} disabled={isLoading}>
              {isLoading ? (
                <View
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
                >
                  <ActivityIndicator size="small" color={COLORS.white} />
                  <StyledText
                    fontSize={16}
                    fontWeight={600}
                    color={COLORS.white}
                  >
                    등록 중...
                  </StyledText>
                </View>
              ) : (
                '쿠폰 등록'
              )}
            </DefaultButton>
          </ButtonContainer>
        </Container>
      </ScrollView>
    </ContentLayout>
  );
};

export default CouponCreate;
