import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert, Platform, PermissionsAndroid, Permission } from 'react-native';
import { launchImageLibrary, ImagePickerResponse, MediaType } from 'react-native-image-picker';
import { COLORS } from '@/constants/colors';
import SelectedImageBar from './SelectedImageBar';
import ImageSelect from './atomic/ImageSelect';
import { DefaultButton } from '../common/atomic/Button';
import { StyledText } from '@/utils/StyledText';

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    width: '100%',
    maxHeight: '90%',
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  header: {
    position: 'relative',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  handleBar: {
    position: 'absolute',
    top: 8,
    left: '50%',
    width: 40,
    height: 4,
    backgroundColor: COLORS.background.lightGray,
    borderRadius: 2,
    marginLeft: -20,
  },
  directUploadButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: COLORS.primary,
    borderRadius: 20,
  },
  selectedSection: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.background.lightGray,
  },
  imageGrid: {
    backgroundColor: COLORS.background.white,
    padding: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  imageGridItem: {
    width: '30%',
    aspectRatio: 1,
  },
  buttonContainer: {
    padding: 20,
    paddingHorizontal: '20%',
  },
});

interface ImageUploadModalProps {
  images: string[];
  visible: boolean;
  onClose: () => void;
  onComplete: (selectedImages: string[]) => void;
  onDirectUpload?: () => void;
  onImagesLoaded?: (imageUris: string[]) => void;
}

const ImageUploadModal = ({
  images,
  visible,
  onClose,
  onComplete,
  onDirectUpload,
  onImagesLoaded,
}: ImageUploadModalProps) => {
  const [selectedImages, setSelectedImages] = useState<string[]>([]);

  const requestImagePermission = async (): Promise<boolean> => {
    if (Platform.OS === 'android') {
      try {
        const androidVersion = Platform.Version;
        let permission: Permission;
        
        if (androidVersion >= 33) {
          permission = PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES;
        } else {
          permission = PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
        }

        const checkResult = await PermissionsAndroid.check(permission);
        if (checkResult) {
          return true;
        }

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
    return true;
  };

  const openGallery = async () => {
    try {
      const hasPermission = await requestImagePermission();
      if (!hasPermission) {
        Alert.alert(
          '권한 필요', 
          '이미지를 선택하려면 갤러리 접근 권한이 필요합니다.\n설정에서 권한을 허용해주세요.'
        );
        return;
      }

      launchImageLibrary(
        {
          mediaType: 'photo' as MediaType,
          includeBase64: false,
          maxHeight: 2000,
          maxWidth: 2000,
          quality: 0.8,
          selectionLimit: 10,
        },
        (response: ImagePickerResponse) => {
          if (response.didCancel) {
            console.log('사용자가 이미지 선택을 취소했습니다.');
            // 갤러리에서 취소했는데 이미지가 없으면 모달 닫기
            if (images.length === 0) {
              onClose();
            }
          } else if (response.errorCode) {
            console.error('ImagePicker Error: ', response.errorCode, response.errorMessage);
            Alert.alert('오류', `이미지 선택 중 오류가 발생했습니다: ${response.errorMessage}`);
          } else if (response.assets && response.assets.length > 0) {
            const imageUris = response.assets.map(asset => asset.uri || '').filter(uri => uri !== '');
            if (imageUris.length > 0 && onImagesLoaded) {
              onImagesLoaded(imageUris);
            }
          }
        }
      );
    } catch (error) {
      console.error('이미지 선택 오류:', error);
      Alert.alert('오류', '이미지 선택 중 오류가 발생했습니다.');
    }
  };

  // 모달이 열릴 때 이미지가 없으면 자동으로 갤러리 열기
  useEffect(() => {
    if (visible && images.length === 0) {
      // 약간의 지연을 두어 모달 애니메이션이 완료된 후 갤러리 열기
      const timer = setTimeout(() => {
        openGallery();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [visible, images.length]);

  // 모달이 닫힐 때 선택된 이미지 초기화
  useEffect(() => {
    if (!visible) {
      setSelectedImages([]);
    }
  }, [visible]);

  const handleImageSelect = (imageUrl: string, selected: boolean) => {
    if (selected) {
      setSelectedImages(prev => [...prev, imageUrl]);
    } else {
      setSelectedImages(prev => prev.filter(url => url !== imageUrl));
    }
  };

  const handleImageRemove = (imageUrl: string) => {
    setSelectedImages(prev => prev.filter(url => url !== imageUrl));
  };

  const handleComplete = () => {
    onComplete(selectedImages);
    setSelectedImages([]);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.modalContainer}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.header}>
            <View style={styles.handleBar} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity 
                style={[styles.directUploadButton, { backgroundColor: COLORS.background.lightGray }]} 
                onPress={openGallery}
              >
                <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary}>
                  갤러리에서 선택
                </StyledText>
              </TouchableOpacity>
              {onDirectUpload && (
                <TouchableOpacity style={styles.directUploadButton} onPress={onDirectUpload}>
                  <StyledText fontSize={14} fontWeight={600} color={COLORS.white}>
                    직접 등록하기
                  </StyledText>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.selectedSection}>
            <SelectedImageBar
              images={selectedImages}
              onRemove={handleImageRemove}
            />
          </View>

          <ScrollView style={{ maxHeight: '60%' }}>
            <View style={styles.imageGrid}>
              {images.map((imageUrl) => (
                <View key={imageUrl} style={styles.imageGridItem}>
                  <ImageSelect
                    imageUrl={imageUrl}
                    isSelected={selectedImages.includes(imageUrl)}
                    onSelect={(selected) => handleImageSelect(imageUrl, selected)}
                  />
                </View>
              ))}
            </View>
          </ScrollView>

          <View style={styles.buttonContainer}>
            <DefaultButton onPress={handleComplete}>선택 완료</DefaultButton>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

export default ImageUploadModal;
