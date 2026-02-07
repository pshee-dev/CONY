import React, { useState, useEffect } from 'react';
import styled from 'styled-components/native';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';
import AutoSellInfo from './atomic/AutoSellInfo';
import FolderSelector from './FolderSelector';
import { FolderData } from '@/types/coupon/coupon';
import { RoomResponseDto } from '@/types/room/room';
import { getMyRooms } from '@/api/room/roomApi';
import DatePicker from '@/components/common/atomic/DatePicker';
import CategorySelector from './CategorySelector';
import { CategoryResponseDto } from '@/types/gifticon/gifticon';
import { Svg, Path, Polyline, Line, Rect } from 'react-native-svg';

const Container = styled.View`
  width: 80%;
  max-width: 500px;
  background-color: ${COLORS.white};
  border-radius: 10px;
  padding: 20px;
  gap: 24px;
  shadow-color: #000;
  shadow-offset: 0px 4px;
  shadow-opacity: 0.15;
  shadow-radius: 10px;
  elevation: 5;
`;

const ImageSection = styled.View`
  align-items: center;
  justify-content: center;
`;

const ImageCard = styled.View`
  width: 180px;
  height: 180px;
  border-radius: 10px;
  justify-content: center;
  align-items: center;
  overflow: hidden;
  position: relative;
  background-color: ${COLORS.background.lightGray};
`;

const ProductImage = styled.Image`
  width: 100%;
  height: 100%;
  resize-mode: cover;
`;

const EditButton = styled.TouchableOpacity`
  position: absolute;
  top: 8px;
  right: 8px;
  width: 36px;
  height: 36px;
  border-radius: 18px;
  background-color: ${COLORS.white};
  align-items: center;
  justify-content: center;
  z-index: 10;
  shadow-color: #000;
  shadow-offset: 0px 2px;
  shadow-opacity: 0.15;
  shadow-radius: 8px;
  elevation: 3;
`;

const ThumbnailButton = styled.TouchableOpacity`
  position: absolute;
  top: 8px;
  right: 52px;
  width: 36px;
  height: 36px;
  border-radius: 18px;
  background-color: ${COLORS.white};
  align-items: center;
  justify-content: center;
  z-index: 10;
  shadow-color: #000;
  shadow-offset: 0px 2px;
  shadow-opacity: 0.15;
  shadow-radius: 8px;
  elevation: 3;
`;

const ButtonRow = styled.View`
  position: absolute;
  top: 8px;
  right: 8px;
  flex-direction: row;
  gap: 8px;
  z-index: 10;
`;

const FormSection = styled.View`
  gap: 20px;
`;

const FormField = styled.View`
  width: 100%;
  gap: 8px;
`;

const Input = styled.TextInput`
  padding-vertical: 12px;
  padding-horizontal: 16px;
  border-width: 1px;
  border-color: ${COLORS.background.lightGray};
  border-radius: 8px;
  font-size: 14px;
  font-weight: 400;
  color: ${COLORS.text.primary};
  background-color: ${COLORS.white};
`;

const ButtonGroup = styled.View`
  flex-direction: row;
  gap: 8px;
`;

const TypeButton = styled.TouchableOpacity<{ $isSelected: boolean }>`
  flex: 1;
  padding-vertical: 12px;
  padding-horizontal: 16px;
  border-width: 1px;
  border-color: ${props => props.$isSelected ? COLORS.primary : COLORS.background.lightGray};
  border-radius: 8px;
  background-color: ${props => props.$isSelected ? COLORS.primary : COLORS.white};
  align-items: center;
  justify-content: center;
`;

const EmptyImageContainer = styled.View`
  flex: 1;
  justify-content: center;
  align-items: center;
`;

const LoadingContainer = styled.View`
  padding: 20px;
  align-items: center;
`;

const EditIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={COLORS.text.primary} strokeWidth={2}>
    <Path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <Path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </Svg>
);

interface InfoModifyCardProps {
  imageUrl?: string;
  thumbnailUrl?: string; // 썸네일 이미지 URL (있으면 우선 사용)
  giftCardName?: string;
  barcode?: string;
  store?: string;
  categoryName?: string;
  type?: 'product' | 'amount';
  price?: number;
  expirationDate?: string;
  // 자동 판매 설정
  isAutoSellEnabled?: boolean;
  scheduledSaleDate?: string;
  plannedSalePrice?: number;
  // Room(폴더) 설정
  selectedRoomId?: number | null;
  categories?: CategoryResponseDto[]; // 카테고리 목록
  onImageEdit?: () => void;
  onThumbnailCreate?: () => void;
  onGiftCardNameChange?: (value: string) => void;
  onBarcodeChange?: (value: string) => void;
  onStoreChange?: (value: string) => void;
  onCategoryNameChange?: (value: string) => void;
  onTypeChange?: (type: 'product' | 'amount') => void;
  onPriceChange?: (value: number) => void;
  onExpirationDateChange?: (value: string) => void;
  onAutoSellToggle?: (enabled: boolean) => void;
  onSaleDateChange?: (date: string) => void;
  onSaleAmountChange?: (amount: number) => void;
  onRoomSelect?: (roomId: number) => void;
}

const InfoModifyCard = ({
  imageUrl = '',
  thumbnailUrl,
  giftCardName = '',
  barcode = '',
  store = '',
  categoryName = '',
  type = 'product',
  price = 0,
  expirationDate = '',
  isAutoSellEnabled = false,
  scheduledSaleDate = '',
  plannedSalePrice = 0,
  selectedRoomId,
  categories = [],
  onImageEdit,
  onThumbnailCreate,
  onGiftCardNameChange,
  onBarcodeChange,
  onStoreChange,
  onCategoryNameChange,
  onTypeChange,
  onPriceChange,
  onExpirationDateChange,
  onAutoSellToggle,
  onSaleDateChange,
  onSaleAmountChange,
  onRoomSelect,
}: InfoModifyCardProps) => {
  const [localImageUrl, setLocalImageUrl] = useState(imageUrl);
  const [localThumbnailUrl, setLocalThumbnailUrl] = useState(thumbnailUrl);
  const [localGiftCardName, setLocalGiftCardName] = useState(giftCardName);
  const [localBarcode, setLocalBarcode] = useState(barcode);
  const [localStore, setLocalStore] = useState(store);
  const [localCategoryName, setLocalCategoryName] = useState(categoryName);
  const [localType, setLocalType] = useState<'product' | 'amount'>(type);
  const [localPrice, setLocalPrice] = useState(price.toString());
  const [localExpirationDate, setLocalExpirationDate] = useState(expirationDate);

  // 표시할 이미지 URL: 썸네일이 있으면 썸네일, 없으면 원본 이미지
  const displayImageUrl = localThumbnailUrl && localThumbnailUrl.trim() !== '' 
    ? localThumbnailUrl.trim() 
    : (localImageUrl && localImageUrl.trim() !== '' ? localImageUrl.trim() : '');

  useEffect(() => {
    setLocalImageUrl(imageUrl);
  }, [imageUrl]);

  useEffect(() => {
    setLocalThumbnailUrl(thumbnailUrl);
  }, [thumbnailUrl]);

  useEffect(() => {
    setLocalGiftCardName(giftCardName);
  }, [giftCardName]);

  useEffect(() => {
    setLocalBarcode(barcode);
  }, [barcode]);

  useEffect(() => {
    setLocalStore(store);
  }, [store]);

  useEffect(() => {
    setLocalCategoryName(categoryName);
  }, [categoryName]);

  useEffect(() => {
    setLocalType(type);
  }, [type]);

  useEffect(() => {
    setLocalPrice(price.toString());
  }, [price]);

  useEffect(() => {
    setLocalExpirationDate(expirationDate);
  }, [expirationDate]);

  const handleGiftCardNameChange = (text: string) => {
    setLocalGiftCardName(text);
    onGiftCardNameChange?.(text);
  };

  const handleBarcodeChange = (text: string) => {
    setLocalBarcode(text);
    onBarcodeChange?.(text);
  };

  const handleStoreChange = (text: string) => {
    setLocalStore(text);
    onStoreChange?.(text);
  };

  const handleCategoryNameChange = (text: string) => {
    setLocalCategoryName(text);
    onCategoryNameChange?.(text);
  };

  const handleTypeChange = (newType: 'product' | 'amount') => {
    setLocalType(newType);
    onTypeChange?.(newType);
  };

  const handlePriceChange = (text: string) => {
    const value = text.replace(/[^0-9]/g, '');
    setLocalPrice(value);
    onPriceChange?.(parseInt(value) || 0);
  };

  const handleExpirationDateChange = (text: string) => {
    setLocalExpirationDate(text);
    onExpirationDateChange?.(text);
  };

  const formatDateForInput = (dateString: string): string => {
    if (!dateString) return '';
    if (dateString.includes('/')) {
      return dateString.replace(/\//g, '-');
    }
    return dateString;
  };

  const formatPrice = (value: string) => {
    const numValue = value.replace(/[^0-9]/g, '');
    return numValue ? parseInt(numValue).toLocaleString('ko-KR') : '';
  };

  const [rooms, setRooms] = useState<RoomResponseDto[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);

  const fetchRooms = async () => {
    try {
      setLoadingRooms(true);
      const roomList = await getMyRooms();
      setRooms(roomList);
      // 생성 페이지에서만 selectedRoomId가 없을 때 첫 번째 Room 선택
      // selectedRoomId가 명시적으로 전달되지 않았을 때(undefined)만 자동 선택
      // null이나 number가 전달되면 자동 선택하지 않음
      // - null: 기본 방을 의미 (수정 페이지에서 기존 값 유지)
      // - number: 특정 방 ID (수정 페이지에서 기존 값 유지)
      // - undefined: 아직 설정되지 않음 (생성 페이지에서만 자동 선택)
      if (roomList.length > 0 && selectedRoomId === undefined) {
        onRoomSelect?.(roomList[0].roomId);
      }
    } catch (error) {
      console.error('Room 목록 조회 실패:', error);
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    fetchRooms();
    // selectedRoomId prop이 변경되어도 fetchRooms를 다시 호출하지 않음
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFolderSelect = (folderId: string) => {
    const roomId = parseInt(folderId, 10);
    if (!isNaN(roomId)) {
      onRoomSelect?.(roomId);
    }
  };

  // Room 목록을 FolderData 형식으로 변환
  const folders: FolderData[] = rooms.map(room => ({
    id: room.roomId.toString(),
    title: room.name,
    type: selectedRoomId === room.roomId ? 'selected' : 'unselected',
  }));

  const selectedFolderId = selectedRoomId !== null && selectedRoomId !== undefined 
    ? selectedRoomId.toString() 
    : undefined;

  // Room이 없을 때 기본 폴더 표시
  if (loadingRooms) {
    return (
      <Container>
        <ImageSection>
          <ImageCard>
            {displayImageUrl ? (
              <ProductImage source={{ uri: displayImageUrl }} />
            ) : (
              <EmptyImageContainer>
                <StyledText fontSize={12} fontWeight={400} color={COLORS.text.secondary}>
                  이미지 없음
                </StyledText>
              </EmptyImageContainer>
            )}
          <ButtonRow>
            {displayImageUrl && onThumbnailCreate && (
              <ThumbnailButton onPress={onThumbnailCreate}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={COLORS.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Rect x="3" y="3" width="18" height="18" rx="2" />
                  <Line x1="3" y1="12" x2="21" y2="12" />
                  <Line x1="12" y1="3" x2="12" y2="21" />
                </Svg>
              </ThumbnailButton>
            )}
            <EditButton onPress={onImageEdit}>
              <EditIcon />
            </EditButton>
          </ButtonRow>
          </ImageCard>
        </ImageSection>
        <LoadingContainer>
          <StyledText fontSize={14} fontWeight={400} color={COLORS.text.secondary}>
            폴더 목록 로딩 중...
          </StyledText>
        </LoadingContainer>
      </Container>
    );
  }

  return (
    <Container>
      <ImageSection>
        <ImageCard>
            {displayImageUrl ? (
              <ProductImage source={{ uri: displayImageUrl }} />
            ) : (
              <EmptyImageContainer>
                <StyledText fontSize={12} fontWeight={400} color={COLORS.text.secondary}>
                  이미지 없음
                </StyledText>
              </EmptyImageContainer>
            )}
            <ButtonRow>
              {displayImageUrl && onThumbnailCreate && (
                <ThumbnailButton onPress={onThumbnailCreate}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={COLORS.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <Rect x="3" y="3" width="18" height="18" rx="2" />
                    <Line x1="3" y1="12" x2="21" y2="12" />
                    <Line x1="12" y1="3" x2="12" y2="21" />
                  </Svg>
                </ThumbnailButton>
              )}
              <EditButton onPress={onImageEdit}>
                <EditIcon />
              </EditButton>
            </ButtonRow>
        </ImageCard>
      </ImageSection>
      <FolderSelector 
        folders={folders} 
        selectedFolderId={selectedFolderId} 
        onSelect={handleFolderSelect}
        onRoomCreated={fetchRooms}
      />
      <FormSection>
        <FormField>
          <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary}>
            기프티콘 명
          </StyledText>
          <Input
            value={localGiftCardName}
            onChangeText={handleGiftCardNameChange}
            placeholder="기프티콘 명을 입력하세요"
            placeholderTextColor={COLORS.text.secondary}
          />
        </FormField>

        <FormField>
          <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary}>
            바코드
          </StyledText>
          <Input
            value={localBarcode}
            onChangeText={handleBarcodeChange}
            placeholder="바코드를 입력하세요"
            placeholderTextColor={COLORS.text.secondary}
          />
        </FormField>

        <FormField>
          <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary}>
            사용처
          </StyledText>
          <Input
            value={localStore}
            onChangeText={handleStoreChange}
            placeholder="사용처를 입력하세요"
            placeholderTextColor={COLORS.text.secondary}
          />
        </FormField>

        <FormField>
          <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary}>
            카테고리
          </StyledText>
          {categories.length > 0 ? (
            <CategorySelector
              categories={categories}
              selectedCategoryName={localCategoryName}
              onSelect={(categoryName) => {
                setLocalCategoryName(categoryName);
                onCategoryNameChange?.(categoryName);
              }}
            />
          ) : (
            <ButtonGroup>
              <TypeButton
                $isSelected={localCategoryName === '카페'}
                onPress={() => {
                  const newCategory = '카페';
                  setLocalCategoryName(newCategory);
                  onCategoryNameChange?.(newCategory);
                }}
              >
                <StyledText
                  fontSize={14}
                  fontWeight={600}
                  color={localCategoryName === '카페' ? COLORS.white : COLORS.text.primary}
                >
                  카페
                </StyledText>
              </TypeButton>
              <TypeButton
                $isSelected={localCategoryName === '편의점'}
                onPress={() => {
                  const newCategory = '편의점';
                  setLocalCategoryName(newCategory);
                  onCategoryNameChange?.(newCategory);
                }}
              >
                <StyledText
                  fontSize={14}
                  fontWeight={600}
                  color={localCategoryName === '편의점' ? COLORS.white : COLORS.text.primary}
                >
                  편의점
                </StyledText>
              </TypeButton>
            </ButtonGroup>
          )}
        </FormField>

        <FormField>
          <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary}>
            권종
          </StyledText>
          <ButtonGroup>
            <TypeButton
              $isSelected={localType === 'product'}
              onPress={() => handleTypeChange('product')}
            >
              <StyledText
                fontSize={14}
                fontWeight={600}
                color={localType === 'product' ? COLORS.white : COLORS.text.primary}
              >
                물품 교환형
              </StyledText>
            </TypeButton>
            <TypeButton
              $isSelected={localType === 'amount'}
              onPress={() => handleTypeChange('amount')}
            >
              <StyledText
                fontSize={14}
                fontWeight={600}
                color={localType === 'amount' ? COLORS.white : COLORS.text.primary}
              >
                금액형
              </StyledText>
            </TypeButton>
          </ButtonGroup>
        </FormField>

        <FormField>
          <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary}>
            가격
          </StyledText>
          <Input
            value={formatPrice(localPrice)}
            onChangeText={handlePriceChange}
            placeholder="가격을 입력하세요"
            keyboardType="numeric"
            placeholderTextColor={COLORS.text.secondary}
          />
        </FormField>

        <FormField>
          <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary}>
            유효기간
          </StyledText>
          <DatePicker
            value={formatDateForInput(localExpirationDate)}
            onChange={handleExpirationDateChange}
            minimumDate={new Date()}
            placeholder="날짜를 선택하세요"
          />
        </FormField>

        <AutoSellInfo
          isAutoSellEnabled={isAutoSellEnabled}
          saleDate={scheduledSaleDate}
          saleAmount={plannedSalePrice}
          onAutoSellToggle={onAutoSellToggle}
          onSaleDateChange={onSaleDateChange}
          onSaleAmountChange={onSaleAmountChange}
        />
      </FormSection>
    </Container>
  );
};

export default InfoModifyCard;
