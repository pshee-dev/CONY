import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  BackHandler,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import {
  launchImageLibrary,
  ImagePickerResponse,
  MediaType,
} from 'react-native-image-picker';
import ImagePicker from 'react-native-image-crop-picker';
import RNFS from 'react-native-fs';
import ContentLayout from '@/components/layout/ContentLayout';
import InfoModifyCard from '@/components/InfoModify/InfoModifyCard';
import { DefaultButton } from '@/components/common/atomic/Button';
import {
  GifticonDetailResponseDto,
  GifticonUpdateRequestDto,
} from '@/types/gifticon/gifticon';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';
import {
  getGifticonDetail,
  updateGifticonInfo,
  updateGifticonInfoWithImage,
  getCategories,
} from '@/api/gifticon/gifticonApi';
import { CategoryResponseDto } from '@/types/gifticon/gifticon';

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: '100%',
    padding: 20,
    gap: 24,
  },
  buttonContainer: {
    width: '60%',
    marginVertical: 20,
    marginBottom: 60,
    alignSelf: 'center',
  },
});

const CouponModify = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { id } = (route.params as any) || {};
  const [coupon, setCoupon] = useState<GifticonDetailResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryResponseDto[]>([]);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if ((navigation as any).canGoBack()) {
          (navigation as any).goBack();
          return true;
        }
        return false;
      },
    );

    return () => backHandler.remove();
  }, [navigation]);

  const handleBack = () => {
    if ((navigation as any).canGoBack()) {
      (navigation as any).goBack();
    }
  };

  useEffect(() => {
    const fetchCoupon = async () => {
      try {
        setLoading(true);
        const data = await getGifticonDetail(id);
        setCoupon(data);
        setError(null);
      } catch (err) {
        console.error('기프티콘 조회 실패:', err);
        setError('기프티콘을 불러오는데 실패했습니다.');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchCoupon();
    }
  }, [id]);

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

  const initialFormData = useMemo(() => {
    if (!coupon) {
      return {
        imageUrl: '',
        giftCardName: '',
        barcode: '',
        store: '',
        categoryName: '',
        type: 'amount' as 'product' | 'amount',
        price: 0,
        expirationDate: '',
        isAutoSellEnabled: false,
        scheduledSaleDate: '',
        plannedSalePrice: 0,
      };
    }
    const hasAutoSale = !!(coupon.scheduledSaleDate || coupon.autoSellDate);
    return {
      imageUrl: coupon.imageUrl || '',
      giftCardName: coupon.productName || '',
      barcode: coupon.barcodeNumber || '',
      store: coupon.brandName || '',
      categoryName: coupon.categoryName || '',
      type: (coupon.gifticonType === 'PREPAID' ? 'amount' : 'product') as
        | 'product'
        | 'amount',
      price: coupon.originalPrice || 0,
      expirationDate: coupon.expiryDate || '',
      isAutoSellEnabled: hasAutoSale,
      scheduledSaleDate: coupon.scheduledSaleDate || coupon.autoSellDate || '',
      plannedSalePrice: coupon.plannedSalePrice || coupon.autoSellAmount || 0,
    };
  }, [coupon]);

  const [formData, setFormData] = useState(initialFormData);
  const [imageFile, setImageFile] = useState<
    { uri: string; type?: string; name?: string } | undefined
  >(undefined);
  const [thumbnailFile, setThumbnailFile] = useState<
    { uri: string; type?: string; name?: string } | undefined
  >(undefined);
  // 초기값을 null로 설정 (기본 방을 의미)
  // coupon이 로드된 후에 실제 roomId로 업데이트됨
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);

  useEffect(() => {
    if (coupon) {
      const hasAutoSale = !!(coupon.scheduledSaleDate || coupon.autoSellDate);
      setFormData({
        imageUrl: coupon.imageUrl || '',
        giftCardName: coupon.productName || '',
        barcode: coupon.barcodeNumber || '',
        store: coupon.brandName || '',
        categoryName: coupon.categoryName || '',
        type: (coupon.gifticonType === 'PREPAID' ? 'amount' : 'product') as
          | 'product'
          | 'amount',
        price: coupon.originalPrice || 0,
        expirationDate: coupon.expiryDate || '',
        isAutoSellEnabled: hasAutoSale,
        scheduledSaleDate:
          coupon.scheduledSaleDate || coupon.autoSellDate || '',
        plannedSalePrice: coupon.plannedSalePrice || coupon.autoSellAmount || 0,
      });
      // roomId가 있으면 설정, 없으면 null 유지 (기본 방인 경우)
      setSelectedRoomId(coupon.roomId ?? null);
    }
  }, [coupon]);

  const requestImagePermission = async (): Promise<boolean> => {
    if (Platform.OS === 'android') {
      try {
        const androidVersion = Platform.Version;
        const permission =
          androidVersion >= 33
            ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
            : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;

        const checkResult = await PermissionsAndroid.check(permission as any);
        if (checkResult) {
          return true;
        }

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
    return true;
  };

  if (loading) {
    return (
      <ContentLayout
        headerType="back"
        headerTitle="쿠폰 수정"
        onBack={handleBack}
      >
        <View style={styles.container}>
          <StyledText
            fontSize={18}
            fontWeight={600}
            color={COLORS.text.secondary}
          >
            로딩 중...
          </StyledText>
        </View>
      </ContentLayout>
    );
  }

  if (error || !coupon) {
    return (
      <ContentLayout
        headerType="back"
        headerTitle="쿠폰 수정"
        onBack={handleBack}
      >
        <View style={styles.container}>
          <StyledText
            fontSize={18}
            fontWeight={600}
            color={COLORS.text.secondary}
          >
            {error || '쿠폰을 찾을 수 없습니다.'}
          </StyledText>
        </View>
      </ContentLayout>
    );
  }

  const handleImageEdit = async () => {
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

      // 이미지 라이브러리 열기
      launchImageLibrary(
        {
          mediaType: 'photo' as MediaType,
          includeBase64: false,
          maxHeight: 2000,
          maxWidth: 2000,
          quality: 0.8,
          selectionLimit: 1, // 1개만 선택
        },
        (response: ImagePickerResponse) => {
          if (response.didCancel) {
            console.log('사용자가 이미지 선택을 취소했습니다.');
          } else if (response.errorCode) {
            console.error(
              'ImagePicker Error: ',
              response.errorCode,
              response.errorMessage,
            );
            Alert.alert(
              '오류',
              `이미지 선택 중 오류가 발생했습니다: ${response.errorMessage}`,
            );
          } else if (response.assets && response.assets.length > 0) {
            const asset = response.assets[0];
            if (asset.uri) {
              const selectedImageFile = {
                uri: asset.uri,
                type: asset.type || 'image/jpeg',
                name: asset.fileName || `image_${Date.now()}.jpg`,
              };

              // formData와 imageFile 업데이트
              setFormData(prev => ({
                ...prev,
                imageUrl: asset.uri || prev.imageUrl,
              }));
              setImageFile(selectedImageFile);

              console.log('이미지 선택 완료:', selectedImageFile);
            } else {
              console.warn('이미지 URI가 없습니다.');
            }
          } else {
            console.warn('선택된 이미지가 없습니다.');
          }
        },
      );
    } catch (error) {
      console.error('이미지 선택 오류:', error);
      Alert.alert('오류', '이미지 선택 중 오류가 발생했습니다.');
    }
  };

  const handleThumbnailCreate = async () => {
    // 수정 페이지: imageFile이 있으면 우선 사용, 없으면 formData.imageUrl 사용 (S3 URL)
    if (!imageFile && !formData.imageUrl) {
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

      // 수정 페이지: imageFile이 있으면 로컬 파일, 없으면 S3 URL에서 다운로드
      // imageFile.uri 또는 formData.imageUrl 중 사용 가능한 경로 선택
      let imagePath = '';

      // imageFile이 있으면 우선 사용 (사용자가 새로 선택한 이미지)
      if (imageFile?.uri) {
        imagePath = imageFile.uri;
      } else if (formData.imageUrl) {
        // imageFile이 없으면 formData.imageUrl 사용 (S3 URL 또는 기존 이미지)
        imagePath = formData.imageUrl;
      }

      if (!imagePath) {
        Alert.alert('알림', '이미지 경로를 찾을 수 없습니다.');
        return;
      }

      console.log('썸네일 생성에 사용할 원본 경로:', imagePath);

      // 원격 이미지인 경우 (S3 URL 등) 다운로드하여 임시 파일로 저장
      if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
        try {
          // 임시 파일 경로 생성
          const tempFilePath = `${
            RNFS.CachesDirectoryPath
          }/thumbnail_temp_${Date.now()}.jpg`;

          // 이미지 다운로드
          const downloadResult = await RNFS.downloadFile({
            fromUrl: imagePath,
            toFile: tempFilePath,
          }).promise;

          if (downloadResult.statusCode === 200) {
            imagePath = tempFilePath;
            console.log('원격 이미지 다운로드 완료:', imagePath);
          } else {
            throw new Error(
              `이미지 다운로드 실패: ${downloadResult.statusCode}`,
            );
          }
        } catch (downloadError: any) {
          console.error('원격 이미지 다운로드 오류:', downloadError);
          Alert.alert(
            '오류',
            `이미지 다운로드에 실패했습니다.\n${
              downloadError.message || '알 수 없는 오류'
            }`,
          );
          return;
        }
      }

      // ImagePicker.openCropper는 절대 경로를 필요로 함
      // file:// 접두사는 제거 (ImagePicker가 자동으로 처리하지만 명시적으로 제거)
      let finalPath = imagePath;
      if (finalPath.startsWith('file://')) {
        // iOS에서는 file:// 제거, Android에서는 유지할 수도 있음
        // 일단 제거해보고, 실패하면 다시 추가
        finalPath = finalPath.replace('file://', '');
      }

      console.log('최종 이미지 경로 (크롭 전):', finalPath);

      try {
        // 사용자가 직접 썸네일 영역을 선택할 수 있도록 크롭기 열기
        // ImagePicker.openCropper는 절대 경로를 필요로 함
        let croppedImage;
        try {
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
          // 첫 번째 시도 실패 시, file://를 다시 추가하거나 원본 경로 사용
          console.warn(
            '첫 번째 크롭 시도 실패, 다른 경로 형식 시도:',
            firstError,
          );

          // 원본 경로로 재시도 (file:// 포함)
          const retryPath = imagePath.startsWith('file://')
            ? imagePath
            : `file://${imagePath}`;
          console.log('재시도 경로:', retryPath);

          croppedImage = await ImagePicker.openCropper({
            path: retryPath,
            width: 400,
            height: 400,
            cropping: true,
            cropperToolbarTitle: '썸네일 영역 선택',
            compressImageQuality: 0.7,
            mediaType: 'photo',
          });
        }

        const thumbnailFileData = {
          uri: croppedImage.path,
          type: croppedImage.mime || 'image/jpeg',
          name: `thumbnail_${Date.now()}.jpg`,
        };

        setThumbnailFile(thumbnailFileData);
        console.log('썸네일 생성 완료:', thumbnailFileData);
      } catch (cropError: any) {
        const errorMessage =
          cropError?.message || cropError?.toString() || '알 수 없는 오류';
        const errorCode = cropError?.code || '';

        console.error('썸네일 크롭 실패:', {
          error: cropError,
          message: errorMessage,
          code: errorCode,
          imagePath: finalPath,
          originalPath: imagePath,
        });

        // 사용자가 취소한 경우가 아니면 에러 표시
        if (
          errorMessage !== 'User cancelled image selection' &&
          errorCode !== 'E_PICKER_CANCELLED' &&
          !errorMessage.includes('cancelled')
        ) {
          Alert.alert(
            '오류',
            `썸네일 생성에 실패했습니다.\n\n에러: ${errorMessage}\n\n이미지를 다시 선택해주세요.`,
          );
        } else {
          console.log('사용자가 썸네일 크롭을 취소했습니다.');
        }
      }
    } catch (error) {
      console.error('썸네일 생성 오류:', error);
      Alert.alert('오류', '썸네일 생성 중 오류가 발생했습니다.');
    }
  };

  const handleSubmit = async () => {
    if (
      !formData.giftCardName.trim() ||
      !formData.store.trim() ||
      !formData.expirationDate ||
      formData.price <= 0
    ) {
      Alert.alert(
        '오류',
        '모든 필수 항목을 입력해주세요. (가격은 0보다 커야 합니다)',
      );
      return;
    }

    let formattedDate = formData.expirationDate;
    if (formattedDate.includes('/')) {
      formattedDate = formattedDate.replace(/\//g, '-');
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(formattedDate)) {
      Alert.alert(
        '오류',
        '날짜 형식이 올바르지 않습니다. (YYYY-MM-DD 형식이어야 합니다)',
      );
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiryDate = new Date(formattedDate);
    expiryDate.setHours(0, 0, 0, 0);

    if (expiryDate < today) {
      Alert.alert('오류', '유효기간은 오늘 이후 날짜여야 합니다.');
      return;
    }

    try {
      // 자동 판매 설정: 활성화되어 있고 날짜와 금액이 있으면 설정, 아니면 null
      let scheduledSaleDate: string | null = null;
      let plannedSalePrice: number | null = null;

      if (formData.isAutoSellEnabled) {
        if (formData.scheduledSaleDate && formData.plannedSalePrice > 0) {
          // 날짜 형식 변환 (YYYY/MM/DD -> YYYY-MM-DD)
          let saleDate = formData.scheduledSaleDate;
          if (saleDate.includes('/')) {
            saleDate = saleDate.replace(/\//g, '-');
          }
          if (/^\d{4}-\d{2}-\d{2}$/.test(saleDate)) {
            scheduledSaleDate = saleDate;
            plannedSalePrice = formData.plannedSalePrice;
          }
        }
      }

      const updateData: GifticonUpdateRequestDto = {
        productName: formData.giftCardName.trim(),
        brandName: formData.store.trim(),
        categoryName: formData.categoryName?.trim() || undefined,
        originalPrice: formData.price,
        expiryDate: formattedDate,
        barcodeNumber: formData.barcode.trim() || undefined, // 바코드 번호
        scheduledSaleDate: scheduledSaleDate,
        plannedSalePrice: plannedSalePrice,
        roomId: selectedRoomId ?? null, // 폴더(방) ID (null이면 변경 안함)
      };

      // 이미지나 썸네일이 있으면 Multipart 방식으로 업데이트
      if (imageFile || thumbnailFile) {
        // 파일 존재 여부 확인
        let validImageFile = imageFile;
        let validThumbnailFile = thumbnailFile;

        if (imageFile?.uri) {
          try {
            let imagePath = imageFile.uri;
            if (imagePath.startsWith('file://')) {
              imagePath = imagePath.replace('file://', '');
            }
            const exists = await RNFS.exists(imagePath);
            if (!exists) {
              console.warn(
                '[CouponModify] 이미지 파일이 존재하지 않음:',
                imagePath,
              );
              validImageFile = undefined;
            }
          } catch (checkError) {
            console.warn('[CouponModify] 이미지 파일 확인 실패:', checkError);
            validImageFile = undefined;
          }
        }

        if (thumbnailFile?.uri) {
          try {
            let thumbnailPath = thumbnailFile.uri;
            if (thumbnailPath.startsWith('file://')) {
              thumbnailPath = thumbnailPath.replace('file://', '');
            }
            const exists = await RNFS.exists(thumbnailPath);
            if (!exists) {
              console.warn(
                '[CouponModify] 썸네일 파일이 존재하지 않음:',
                thumbnailPath,
              );
              validThumbnailFile = undefined;
            } else {
              console.log(
                '[CouponModify] 썸네일 파일 확인 완료:',
                thumbnailPath,
              );
            }
          } catch (checkError) {
            console.warn('[CouponModify] 썸네일 파일 확인 실패:', checkError);
            validThumbnailFile = undefined;
          }
        }

        // 유효한 파일이 하나라도 있으면 Multipart 방식으로 업데이트
        if (validImageFile || validThumbnailFile) {
          console.log('[CouponModify] Multipart 업데이트 시작:', {
            hasImage: !!validImageFile,
            hasThumbnail: !!validThumbnailFile,
            imageUri: validImageFile?.uri,
            thumbnailUri: validThumbnailFile?.uri,
          });

          // 썸네일만 있고 이미지가 없는 경우도 처리 가능하도록
          try {
            await updateGifticonInfoWithImage(
              id,
              updateData,
              validImageFile,
              validThumbnailFile,
            );
          } catch (updateError: any) {
            // 네트워크 에러이고 썸네일만 있는 경우, 썸네일 파일 경로 문제일 수 있음
            if (
              updateError?.message?.includes('Network request failed') &&
              validThumbnailFile &&
              !validImageFile
            ) {
              console.error(
                '[CouponModify] 썸네일만 업데이트 시도 중 네트워크 에러:',
                updateError,
              );
              console.error('[CouponModify] 썸네일 파일 정보:', {
                uri: validThumbnailFile.uri,
                type: validThumbnailFile.type,
                name: validThumbnailFile.name,
              });

              // 썸네일 파일을 다시 확인
              try {
                let thumbnailPath = validThumbnailFile.uri;
                if (thumbnailPath.startsWith('file://')) {
                  thumbnailPath = thumbnailPath.replace('file://', '');
                }
                const exists = await RNFS.exists(thumbnailPath);
                if (!exists) {
                  Alert.alert(
                    '오류',
                    '썸네일 파일을 찾을 수 없습니다.\n썸네일을 다시 생성해주세요.',
                  );
                  return;
                }
              } catch (recheckError) {
                console.error(
                  '[CouponModify] 썸네일 파일 재확인 실패:',
                  recheckError,
                );
              }
            }
            throw updateError; // 에러를 다시 throw하여 상위 catch에서 처리
          }
        } else {
          // 파일이 모두 유효하지 않으면 일반 업데이트
          console.log(
            '[CouponModify] 파일이 유효하지 않아 일반 업데이트로 전환',
          );
          await updateGifticonInfo(id, updateData);
        }
      } else {
        await updateGifticonInfo(id, updateData);
      }

      Alert.alert('성공', '쿠폰이 성공적으로 수정되었습니다.');
      handleBack();
    } catch (err: any) {
      console.error('[CouponModify] 기프티콘 수정 실패:', err);
      console.error('[CouponModify] 에러 상세:', {
        message: err.message,
        stack: err.stack,
        name: err.name,
        imageFile: imageFile
          ? { uri: imageFile.uri, type: imageFile.type, name: imageFile.name }
          : null,
        thumbnailFile: thumbnailFile
          ? {
              uri: thumbnailFile.uri,
              type: thumbnailFile.type,
              name: thumbnailFile.name,
            }
          : null,
      });

      // 네트워크 에러인 경우 더 명확한 메시지 제공
      let errorMessage = err?.message || '쿠폰 수정에 실패했습니다.';
      if (
        errorMessage.includes('Network request failed') ||
        errorMessage.includes('fetch')
      ) {
        errorMessage =
          '네트워크 연결에 실패했습니다.\n\n인터넷 연결을 확인하고 다시 시도해주세요.';
      } else if (
        errorMessage.includes('파일') ||
        errorMessage.includes('file')
      ) {
        errorMessage =
          '이미지 파일 처리 중 오류가 발생했습니다.\n\n이미지를 다시 선택해주세요.';
      }

      Alert.alert('오류', errorMessage);
      Alert.alert(
        '오류',
        `기프티콘 수정에 실패했습니다.\n\n${
          err.message || '서버 오류가 발생했습니다.'
        }`,
      );
    }
  };

  return (
    <ContentLayout
      headerType="back"
      headerTitle="쿠폰 수정"
      onBack={handleBack}
    >
      <ScrollView>
        <View style={styles.container}>
          <InfoModifyCard
            imageUrl={formData.imageUrl}
            thumbnailUrl={thumbnailFile?.uri || coupon.thumbnailUrl}
            giftCardName={formData.giftCardName}
            barcode={formData.barcode}
            store={formData.store}
            categoryName={formData.categoryName}
            type={formData.type}
            price={formData.price}
            expirationDate={formData.expirationDate}
            selectedRoomId={selectedRoomId}
            categories={categories}
            onImageEdit={handleImageEdit}
            onThumbnailCreate={handleThumbnailCreate}
            onGiftCardNameChange={value =>
              setFormData({ ...formData, giftCardName: value })
            }
            onBarcodeChange={value =>
              setFormData({ ...formData, barcode: value })
            }
            onStoreChange={value => setFormData({ ...formData, store: value })}
            onCategoryNameChange={value =>
              setFormData({ ...formData, categoryName: value })
            }
            onTypeChange={type => setFormData({ ...formData, type })}
            onPriceChange={value => setFormData({ ...formData, price: value })}
            onExpirationDateChange={value =>
              setFormData({ ...formData, expirationDate: value })
            }
            isAutoSellEnabled={formData.isAutoSellEnabled}
            scheduledSaleDate={formData.scheduledSaleDate}
            plannedSalePrice={formData.plannedSalePrice}
            onAutoSellToggle={enabled =>
              setFormData({ ...formData, isAutoSellEnabled: enabled })
            }
            onSaleDateChange={date =>
              setFormData({ ...formData, scheduledSaleDate: date })
            }
            onSaleAmountChange={amount =>
              setFormData({ ...formData, plannedSalePrice: amount })
            }
            onRoomSelect={roomId => setSelectedRoomId(roomId)}
          />
        </View>
        <View style={styles.buttonContainer}>
          <DefaultButton onPress={handleSubmit}>수정 완료</DefaultButton>
        </View>
      </ScrollView>
    </ContentLayout>
  );
};

export default CouponModify;
