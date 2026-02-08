import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  ScrollView,
  View,
  TouchableOpacity,
  Alert,
  StyleSheet,
  Modal,
} from 'react-native';
import styled from 'styled-components/native';
import { useRoute, useFocusEffect } from '@react-navigation/native';
import Geolocation from '@react-native-community/geolocation';
import ContentLayout from '@/components/layout/ContentLayout';
import FolderList from '@/components/couponBox/FolderList';
import { FolderData } from '@/types/coupon/coupon';
import ShareCoupon from '@/components/couponBox/ShareCoupon';
import Filter, { SortType } from '@/components/couponBox/filter/Filter';
import AvailableFilter, {
  AvailableType,
} from '@/components/couponBox/filter/AvailableFilter';
import HorizontalGiftCard from '@/components/common/card/atomic/HorizontalGiftCard';
import {
  getMyGifticons,
  deleteGifticon,
  getGifticonDetail,
  updateGifticonInfo,
} from '@/api/gifticon/gifticonApi';
import {
  getMyRooms,
  getRoomDetail,
  getGifticonsInRoom,
} from '@/api/room/roomApi';
import { createSale } from '@/api/sale/saleApi';
import {
  GifticonListResponseDto,
  GifticonSearchCondition,
} from '@/types/gifticon/gifticon';
import { RoomResponseDto } from '@/types/room/room';
import RoomDetailModal from '@/components/couponBox/RoomDetailModal';
import { StyledText } from '@/utils/StyledText';
import { COLORS } from '@/constants/colors';
import { DefaultButton } from '@/components/common/atomic/Button';

const StyledScrollView = styled.ScrollView`
  margin-top: 10%;
  flex: 1;
`;

const ContentContainer = styled.View`
  gap: 20px;
  width: 100%;
`;

const StickyHeader = styled.View`
  position: relative;
  z-index: 10;
  background-color: #f5f5f5;
`;

const SharedCouponContainer = styled.View`
  align-items: center;
  width: 100%;
`;

const CouponsContainer = styled.View`
  width: 100%;
  gap: 20px;
  align-items: center;
  justify-content: center;
  padding-top: 6%;
  padding-bottom: 6%;
`;

const SelectionBar = styled.View`
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  padding-bottom: 20px;
  background-color: ${COLORS.white};
  border-radius: 20px;
  position: absolute;
  bottom: 60px;
  left: 16px;
  right: 16px;
  z-index: 1000;
  elevation: 10;
  shadow-color: #000;
  shadow-offset: 0px -2px;
  shadow-opacity: 0.15;
  shadow-radius: 12px;
`;

const SelectionInfo = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 8px;
`;

const ActionButtons = styled.View`
  flex-direction: row;
  gap: 8px;
  flex-wrap: wrap;
`;

const FolderModalOverlay = styled.TouchableOpacity`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
  justify-content: center;
  align-items: center;
`;

const FolderModalContent = styled.View`
  background-color: ${COLORS.white};
  border-radius: 20px;
  padding: 24px;
  width: 85%;
  max-width: 400px;
  max-height: 70%;
`;

const FolderModalTitle = styled.Text`
  font-size: 18px;
  font-weight: 700;
  color: ${COLORS.text.primary};
  margin-bottom: 20px;
`;

const FolderListContainer = styled.ScrollView`
  max-height: 400px;
`;

const FolderItem = styled.TouchableOpacity<{ isSelected: boolean }>`
  padding: 16px;
  border-radius: 12px;
  background-color: ${props =>
    props.isSelected ? COLORS.primary + '20' : COLORS.background.lightGray};
  margin-bottom: 8px;
  border-width: ${props => (props.isSelected ? '2px' : '0px')};
  border-color: ${props => (props.isSelected ? COLORS.primary : 'transparent')};
`;

const FolderItemText = styled.Text`
  font-size: 15px;
  font-weight: 600;
  color: ${COLORS.text.primary};
`;

const CouponList = () => {
  const route = useRoute();
  const routeParams = route.params as
    | { initialSort?: SortType; initialExpiringSoon?: boolean; initialType?: AvailableType }
    | undefined;

  // MainPage에서 받은 filter 정보를 그대로 저장 (CouponDetail로 전달하기 위해)
  const [routeFilter, setRouteFilter] = useState<
    { initialSort?: SortType; initialExpiringSoon?: boolean; initialType?: AvailableType } | undefined
  >(routeParams);
  console.log('[CouponList] routeFilter:', routeFilter);

  const [coupons, setCoupons] = useState<GifticonListResponseDto[]>([]);
  const [selectedSort, setSelectedSort] = useState<SortType>(
    routeParams?.initialSort || 'period',
  );
  const [selectedType, setSelectedType] = useState<AvailableType>(
    routeParams?.initialType || 'available',
  );
  const [expiringSoon, setExpiringSoon] = useState<boolean>(
    routeParams?.initialExpiringSoon || false,
  );
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [rooms, setRooms] = useState<RoomResponseDto[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [roomDetailModalVisible, setRoomDetailModalVisible] = useState(false);
  const [selectedRoomForDetail, setSelectedRoomForDetail] = useState<
    number | null
  >(null);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedCouponIds, setSelectedCouponIds] = useState<Set<number>>(
    new Set(),
  );
  const [folderChangeModalVisible, setFolderChangeModalVisible] =
    useState(false);

  const fetchCoupons = useCallback(async () => {
    try {
      // Room이 선택된 경우 해당 Room의 쿠폰만 가져오기
      if (selectedRoomId) {
        // 정렬 설정
        let sort: string[] = [];
        if (selectedSort === 'period') {
          sort = ['expiryDate,asc'];
        } else if (selectedSort === 'registration') {
          sort = ['id,desc'];
        } else if (selectedSort === 'distance') {
          sort = ['id,desc'];
        }

        // 상태 필터 설정
        let status: 'ALL' | 'AVAILABLE' | 'USED' = 'ALL';
        if (selectedType === 'available') {
          status = 'AVAILABLE';
        } else if (selectedType === 'used') {
          status = 'USED';
        }

        const response = await getGifticonsInRoom(
          selectedRoomId,
          status,
          searchKeyword.trim() || undefined, // keyword
          { page: 0, size: 50, sort },
        );

        let filteredCoupons: GifticonListResponseDto[] = [];
        if (response && response.content && Array.isArray(response.content)) {
          // GifticonRoomResponseDto를 GifticonListResponseDto 형식으로 변환
          filteredCoupons = response.content
            .filter(item => item && item.gifticonId) // 유효한 아이템만 필터링
            .map(item => {
              // dDay 문자열을 숫자로 변환 시도
              let dDayValue: string | undefined = undefined;
              if (item.dDay) {
                if (typeof item.dDay === 'string') {
                  dDayValue = item.dDay; // 문자열 그대로 유지 (HorizontalGiftCard에서 처리)
                } else if (typeof item.dDay === 'number') {
                  dDayValue = `D-${item.dDay}`;
                }
              }

              return {
                gifticonId: item.gifticonId,
                brandName:
                  item.brandName && typeof item.brandName === 'string'
                    ? item.brandName.trim()
                    : '', // null/undefined 방지 및 trim
                productName:
                  item.productName && typeof item.productName === 'string'
                    ? item.productName.trim()
                    : '', // null/undefined 방지 및 trim
                barcodeNumber:
                  item.barcodeNumber && typeof item.barcodeNumber === 'string'
                    ? item.barcodeNumber.trim()
                    : '', // Room API에서 바코드 정보 제공
                imageUrl:
                  item.imageUrl && typeof item.imageUrl === 'string'
                    ? item.imageUrl.trim()
                    : '', // null/undefined 방지 및 trim
                expiryDate:
                  item.expiryDate && typeof item.expiryDate === 'string'
                    ? item.expiryDate.trim()
                    : '', // null/undefined 방지
                dDay: dDayValue,
                status: item.status,
                originalPrice:
                  item.originalPrice && typeof item.originalPrice === 'number'
                    ? item.originalPrice
                    : undefined, // Room API에서 가격 정보 포함 (optional)
                currentBalance: 0,
                type: 'PRODUCT' as const, // 기본값
              };
            });
        }

        // 만료 임박 필터 (클라이언트에서 필터링)
        if (expiringSoon) {
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          filteredCoupons = filteredCoupons.filter(coupon => {
            const expiryDate = new Date(coupon.expiryDate);
            expiryDate.setHours(0, 0, 0, 0);
            const daysDiff = Math.ceil(
              (expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
            );
            return daysDiff >= 0 && daysDiff <= 7;
          });
        }

        setCoupons(filteredCoupons);
        console.log(
          '[CouponList] Room 쿠폰 목록 설정 완료:',
          filteredCoupons.length,
          '개',
        );
        return;
      }

      // Room이 선택되지 않은 경우 전체 쿠폰 가져오기
      // 정렬 설정
      let sort: string[] = [];
      if (selectedSort === 'period') {
        sort = ['expiryDate,asc'];
      } else if (selectedSort === 'registration') {
        sort = ['id,desc'];
      } else if (selectedSort === 'distance') {
        // 거리순은 위치 정보가 필요하므로 위치 정보를 가져온 후 처리
        sort = ['id,desc']; // 기본값 (위치 정보가 있으면 백엔드에서 거리 기반 필터링)
      }

      // 위치 정보 가져오기 (거리순 정렬일 때만)
      let position: { lat: number; lon: number } | null = null;
      if (selectedSort === 'distance') {
        try {
          position = await new Promise<{ lat: number; lon: number }>(
            resolve => {
              Geolocation.getCurrentPosition(
                pos => {
                  resolve({
                    lat: pos.coords.latitude,
                    lon: pos.coords.longitude,
                  });
                },
                error => {
                  console.warn('[CouponList] 위치 정보 가져오기 실패:', error);
                  resolve({ lat: 0, lon: 0 });
                },
                {
                  enableHighAccuracy: false,
                  timeout: 10000,
                  maximumAge: 300000, // 5분 캐시 허용
                },
              );
            },
          );
        } catch (err) {
          console.error('[CouponList] 위치 정보 가져오기 중 오류:', err);
          position = { lat: 0, lon: 0 };
        }
      }

      // 필터 조건 설정
      const condition: GifticonSearchCondition = {};

      if (selectedType === 'available') {
        condition.excludeUsed = true;
      } else if (selectedType === 'used') {
        condition.excludeUsed = false;
        // 사용완료만 보려면 클라이언트에서 필터링 필요 (백엔드에 status 필터가 없음)
      }
      // 'all'일 때는 필터 없음

      if (expiringSoon) {
        condition.expiringSoon = true;
      }

      // 검색어가 있으면 brandName과 productName에 모두 설정 (백엔드에서 OR 검색)
      if (searchKeyword.trim()) {
        condition.brandName = searchKeyword.trim();
        condition.productName = searchKeyword.trim();
      }

      // 거리순 정렬일 때 위치 정보 추가
      if (
        selectedSort === 'distance' &&
        position &&
        position.lat !== 0 &&
        position.lon !== 0
      ) {
        condition.latitude = position.lat;
        condition.longitude = position.lon;
        condition.radius = 10000; // 10km 반경 (백엔드에서 근처 브랜드 필터링)
        console.log('[CouponList] 거리순 정렬 - 위치 정보 전달:', {
          latitude: condition.latitude,
          longitude: condition.longitude,
          radius: condition.radius,
        });
      } else if (selectedSort === 'distance') {
        console.warn(
          '[CouponList] 거리순 정렬을 위해 위치 정보가 필요하지만 위치 정보를 가져올 수 없습니다.',
        );
      }

      const response = await getMyGifticons(
        { page: 0, size: 50, sort },
        condition,
      );

      console.log('[CouponList] API 응답:', JSON.stringify(response, null, 2));
      console.log('[CouponList] response.content:', response.content);
      console.log(
        '[CouponList] response.content 타입:',
        typeof response.content,
      );

      // 응답 구조 확인 및 안전 처리
      let filteredCoupons: GifticonListResponseDto[] = [];
      if (response && response.content && Array.isArray(response.content)) {
        filteredCoupons = response.content;
      } else if (Array.isArray(response)) {
        // 응답이 배열로 직접 오는 경우
        filteredCoupons = response;
      } else {
        console.warn('[CouponList] 예상치 못한 응답 구조:', response);
      }

      // 사용완료만 보기 필터 (백엔드에 status 필터가 없어서 클라이언트에서 필터링)
      // 사용 완료된 기프티콘 또는 기간 만료된 기프티콘 포함
      if (selectedType === 'used') {
        filteredCoupons = filteredCoupons.filter(coupon => {
          const isUsed = coupon.status === 'USED';
          // 만료 여부 확인 (expiryDate가 오늘보다 이전이면 만료)
          const isExpired = (() => {
            if (!coupon.expiryDate) return false;
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const expiryDate = new Date(coupon.expiryDate);
            expiryDate.setHours(0, 0, 0, 0);
            return expiryDate < today;
          })();
          return isUsed || isExpired;
        });
      }

      setCoupons(filteredCoupons);
      console.log(
        '[CouponList] 쿠폰 목록 설정 완료:',
        filteredCoupons.length,
        '개',
      );
    } catch (err) {
      console.error('[CouponList] 기프티콘 목록 조회 실패:', err);
      if (err instanceof Error) {
        console.error('[CouponList] 에러 메시지:', err.message);
        console.error('[CouponList] 에러 스택:', err.stack);
      }
      // 에러 발생 시 빈 배열로 설정하여 앱이 크래시되지 않도록 함
      setCoupons([]);
    }
  }, [selectedSort, selectedType, expiringSoon, selectedRoomId, searchKeyword]);

  // route params 변경 감지 및 상태 업데이트
  // route.params를 JSON.stringify로 비교하여 변경 감지
  const routeParamsString = route.params
    ? JSON.stringify(route.params)
    : 'null';
  const prevRouteParamsString = useRef<string>(routeParamsString);
  const prevSelectedSort = useRef<SortType>(selectedSort);
  const prevExpiringSoon = useRef<boolean>(expiringSoon);

  // route params가 변경될 때만 상태 업데이트 (MainPage에서 navigate할 때)
  useEffect(() => {
    const params = route.params as
      | { initialSort?: SortType; initialExpiringSoon?: boolean; initialType?: AvailableType }
      | undefined;

    // route params가 실제로 변경되었는지 확인
    if (prevRouteParamsString.current !== routeParamsString) {
      console.log('[CouponList] route params 변경 감지:', params);
      prevRouteParamsString.current = routeParamsString;

      // route params가 변경되면 routeFilter와 필터 상태 업데이트
      if (params) {
        console.log('[CouponList] route params로 필터 상태 업데이트');
        setRouteFilter(params);

        // initialSort가 있으면 업데이트
        if (params.initialSort !== undefined) {
          setSelectedSort(params.initialSort);
          prevSelectedSort.current = params.initialSort;
        }

        // initialExpiringSoon이 있으면 업데이트
        if (params.initialExpiringSoon !== undefined) {
          setExpiringSoon(params.initialExpiringSoon);
          prevExpiringSoon.current = params.initialExpiringSoon;
        }

        // initialType이 있으면 업데이트 (사용 완료 페이지로 이동 시)
        if (params.initialType !== undefined) {
          setSelectedType(params.initialType);
        }
      }
    }
  }, [routeParamsString]);

  // 사용자가 필터를 변경하면 routeFilter도 업데이트 (CouponDetail로 전달하기 위해)
  useEffect(() => {
    // 이전 값과 비교하여 실제로 사용자가 변경한 경우만 업데이트
    const isUserChange =
      prevSelectedSort.current !== selectedSort ||
      prevExpiringSoon.current !== expiringSoon;

    if (isUserChange) {
      console.log(
        '[CouponList] 사용자 필터 변경 감지 - selectedSort:',
        selectedSort,
        'expiringSoon:',
        expiringSoon,
      );
      prevSelectedSort.current = selectedSort;
      prevExpiringSoon.current = expiringSoon;
      setRouteFilter({
        initialSort: selectedSort,
        initialExpiringSoon: expiringSoon,
      });
    }
  }, [selectedSort, expiringSoon]);

  // 화면이 포커스될 때마다 route params 확인하여 필터 상태 업데이트 및 데이터 리로드
  useFocusEffect(
    useCallback(() => {
      const params = route.params as
        | { initialSort?: SortType; initialExpiringSoon?: boolean; initialType?: AvailableType }
        | undefined;
      console.log('[CouponList] useFocusEffect - route params:', params);

      // initialSort가 있으면 무조건 업데이트 (undefined가 아닌 경우만)
      if (params?.initialSort !== undefined) {
        console.log(
          '[CouponList] useFocusEffect에서 initialSort 설정:',
          params.initialSort,
        );
        setSelectedSort(params.initialSort);
      }

      // initialExpiringSoon이 있으면 무조건 업데이트
      if (params?.initialExpiringSoon !== undefined) {
        console.log(
          '[CouponList] useFocusEffect에서 initialExpiringSoon 설정:',
          params.initialExpiringSoon,
        );
        setExpiringSoon(params.initialExpiringSoon);
      }

      // initialType이 있으면 무조건 업데이트 (사용 완료 후 이동 시)
      if (params?.initialType !== undefined) {
        setSelectedType(params.initialType);
      }

      // 화면 포커스 시 데이터 다시 불러오기 (쿠폰 수정 후 돌아올 때 갱신)
      console.log('[CouponList] 화면 포커스됨, 데이터 다시 불러오기...');
      fetchCoupons();
    }, [fetchCoupons]),
  );

  // Room 목록 가져오기
  const fetchRooms = useCallback(async () => {
    try {
      setLoadingRooms(true);
      const roomList = await getMyRooms();
      setRooms(roomList);
      // 기본 선택을 "전체보기"로 설정 (selectedRoomId = null)
      if (!selectedRoomId) {
        setSelectedRoomId(null);
      }
    } catch (error) {
      console.error('[CouponList] Room 목록 조회 실패:', error);
    } finally {
      setLoadingRooms(false);
    }
  }, [selectedRoomId]);

  // Room 선택 핸들러
  const handleFolderClick = useCallback((folderId: string) => {
    // "전체보기"는 "ALL" ID를 사용
    if (folderId === 'ALL') {
      setSelectedRoomId(null);
    } else {
      const roomId = parseInt(folderId, 10);
      if (!isNaN(roomId)) {
        setSelectedRoomId(roomId);
      }
    }
  }, []);

  // Room 상세 정보 보기 (Long Press)
  const handleFolderLongPress = useCallback((folderId: string) => {
    const roomId = parseInt(folderId, 10);
    if (!isNaN(roomId)) {
      setSelectedRoomForDetail(roomId);
      setRoomDetailModalVisible(true);
    }
  }, []);

  // Room 목록을 FolderData 형식으로 변환 (전체보기를 항상 첫 번째로 추가)
  const folders: FolderData[] = [
    {
      id: 'ALL',
      title: '전체',
      type: (selectedRoomId === null ? 'selected' : 'unselected') as
        | 'selected'
        | 'unselected',
    },
    ...rooms.map(room => ({
      id: room.roomId.toString(),
      title: room.name,
      type: (selectedRoomId === room.roomId ? 'selected' : 'unselected') as
        | 'selected'
        | 'unselected',
    })),
  ];

  useEffect(() => {
    fetchRooms();
  }, []);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  // 선택 모드 종료 시 선택 초기화
  useEffect(() => {
    if (!isSelectionMode) {
      setSelectedCouponIds(new Set());
    }
  }, [isSelectionMode]);

  // 카드 길게 누르기 핸들러
  const handleCardLongPress = useCallback(
    (gifticonId: number) => {
      if (!isSelectionMode) {
        setIsSelectionMode(true);
      }
      setSelectedCouponIds(prev => {
        const newSet = new Set(prev);
        if (newSet.has(gifticonId)) {
          newSet.delete(gifticonId);
        } else {
          newSet.add(gifticonId);
        }
        return newSet;
      });
    },
    [isSelectionMode],
  );

  // 카드 클릭 핸들러 (선택 모드일 때는 선택 토글)
  const handleCardPress = useCallback(
    (gifticonId: number) => {
      if (isSelectionMode) {
        setSelectedCouponIds(prev => {
          const newSet = new Set(prev);
          if (newSet.has(gifticonId)) {
            newSet.delete(gifticonId);
          } else {
            newSet.add(gifticonId);
          }
          return newSet;
        });
      }
    },
    [isSelectionMode],
  );

  // 선택 취소
  const handleCancelSelection = useCallback(() => {
    setIsSelectionMode(false);
    setSelectedCouponIds(new Set());
  }, []);

  // 다중 삭제
  const handleDeleteSelected = useCallback(async () => {
    if (selectedCouponIds.size === 0) {
      Alert.alert('알림', '삭제할 쿠폰을 선택해주세요.');
      return;
    }

    Alert.alert(
      '쿠폰 삭제',
      `선택한 ${selectedCouponIds.size}개의 쿠폰을 삭제하시겠습니까?`,
      [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: async () => {
            try {
              const idsArray = Array.from(selectedCouponIds);
              const deletePromises = idsArray.map(id => deleteGifticon(id));
              await Promise.all(deletePromises);

              Alert.alert(
                '알림',
                `${idsArray.length}개의 쿠폰이 삭제되었습니다.`,
              );
              setIsSelectionMode(false);
              setSelectedCouponIds(new Set());
              fetchCoupons();
            } catch (error: any) {
              console.error('[CouponList] 다중 삭제 실패:', error);
              Alert.alert('오류', '쿠폰 삭제 중 오류가 발생했습니다.');
            }
          },
        },
      ],
    );
  }, [selectedCouponIds, fetchCoupons]);

  // 다중 폴더 변경
  const handleChangeFolder = useCallback(
    async (targetRoomId: number | null) => {
      if (selectedCouponIds.size === 0) {
        Alert.alert('알림', '이동할 쿠폰을 선택해주세요.');
        return;
      }

      const selectedCoupons = coupons.filter(c =>
        selectedCouponIds.has(c.gifticonId),
      );

      if (selectedCoupons.length === 0) {
        Alert.alert('알림', '이동할 쿠폰을 찾을 수 없습니다.');
        return;
      }

      try {
        // 각 쿠폰의 상세 정보를 가져와서 roomId만 변경하여 업데이트
        const updatePromises = selectedCoupons.map(async coupon => {
          try {
            // 쿠폰 상세 정보 가져오기
            const detail = await getGifticonDetail(coupon.gifticonId);

            // roomId만 변경하여 업데이트
            await updateGifticonInfo(coupon.gifticonId, {
              brandName: detail.brandName,
              productName: detail.productName,
              categoryName: detail.categoryName,
              expiryDate: detail.expiryDate,
              originalPrice: detail.originalPrice,
              scheduledSaleDate: detail.scheduledSaleDate || null,
              plannedSalePrice: detail.plannedSalePrice || null,
              roomId: targetRoomId, // 폴더 변경
            });
          } catch (error: any) {
            console.error(
              `[CouponList] 쿠폰 ${coupon.gifticonId} 폴더 변경 실패:`,
              error,
            );
            throw error;
          }
        });

        await Promise.all(updatePromises);

        const folderName =
          targetRoomId === null
            ? '전체'
            : rooms.find(r => r.roomId === targetRoomId)?.name || '폴더';

        Alert.alert(
          '알림',
          `${selectedCoupons.length}개의 쿠폰이 "${folderName}" 폴더로 이동되었습니다.`,
        );
        setIsSelectionMode(false);
        setSelectedCouponIds(new Set());
        setFolderChangeModalVisible(false);
        fetchCoupons();
        fetchRooms();
      } catch (error: any) {
        console.error('[CouponList] 다중 폴더 변경 실패:', error);
        Alert.alert(
          '오류',
          `쿠폰 폴더 변경 중 오류가 발생했습니다.\n${
            error?.message || '알 수 없는 오류가 발생했습니다.'
          }`,
        );
      }
    },
    [selectedCouponIds, coupons, rooms, fetchCoupons, fetchRooms],
  );

  // 다중 판매
  const handleSellSelected = useCallback(async () => {
    if (selectedCouponIds.size === 0) {
      Alert.alert('알림', '판매할 쿠폰을 선택해주세요.');
      return;
    }

    const selectedCoupons = coupons.filter(c =>
      selectedCouponIds.has(c.gifticonId),
    );

    // 판매 가능한 쿠폰만 필터링 (사용 완료, 만료된 쿠폰 제외)
    const sellableCoupons = selectedCoupons.filter(c => {
      const isUsed = c.status === 'USED';
      const expiryDate =
        c.expiryDate && typeof c.expiryDate === 'string'
          ? c.expiryDate.trim()
          : '';
      if (!expiryDate) return false;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const expiry = new Date(expiryDate);
      expiry.setHours(0, 0, 0, 0);
      const isExpired = expiry < today;

      return !isUsed && !isExpired;
    });

    if (sellableCoupons.length === 0) {
      Alert.alert('알림', '판매 가능한 쿠폰이 없습니다.');
      return;
    }

    if (sellableCoupons.length < selectedCouponIds.size) {
      Alert.alert(
        '알림',
        `선택한 쿠폰 중 ${sellableCoupons.length}개만 판매 가능합니다. 판매하시겠습니까?`,
        [
          { text: '취소', style: 'cancel' },
          {
            text: '판매하기',
            onPress: async () => {
              try {
                const salePromises = sellableCoupons.map(async coupon => {
                  const originalPrice = coupon.originalPrice || 0;
                  const salePrice = Math.floor(originalPrice * 0.8); // 20% 할인

                  return createSale({
                    gifticonId: coupon.gifticonId,
                    originalPrice: originalPrice,
                    salePrice: salePrice,
                  });
                });

                await Promise.all(salePromises);

                Alert.alert(
                  '알림',
                  `${sellableCoupons.length}개의 쿠폰이 판매 등록되었습니다.`,
                );
                setIsSelectionMode(false);
                setSelectedCouponIds(new Set());
                fetchCoupons();
              } catch (error: any) {
                console.error('[CouponList] 다중 판매 실패:', error);
                Alert.alert('오류', '쿠폰 판매 등록 중 오류가 발생했습니다.');
              }
            },
          },
        ],
      );
      return;
    }

    Alert.alert(
      '쿠폰 판매',
      `선택한 ${sellableCoupons.length}개의 쿠폰을 판매하시겠습니까?`,
      [
        { text: '취소', style: 'cancel' },
        {
          text: '판매하기',
          onPress: async () => {
            try {
              const salePromises = sellableCoupons.map(async coupon => {
                const originalPrice = coupon.originalPrice || 0;
                const salePrice = Math.floor(originalPrice * 0.8); // 20% 할인

                return createSale({
                  gifticonId: coupon.gifticonId,
                  originalPrice: originalPrice,
                  salePrice: salePrice,
                });
              });

              await Promise.all(salePromises);

              Alert.alert(
                '알림',
                `${sellableCoupons.length}개의 쿠폰이 판매 등록되었습니다.`,
              );
              setIsSelectionMode(false);
              setSelectedCouponIds(new Set());
              fetchCoupons();
            } catch (error: any) {
              console.error('[CouponList] 다중 판매 실패:', error);
              Alert.alert('오류', '쿠폰 판매 등록 중 오류가 발생했습니다.');
            }
          },
        },
      ],
    );
  }, [selectedCouponIds, coupons, fetchCoupons]);

  return (
    <>
      <ContentLayout headerTitle="내 쿠폰함">
        <StyledScrollView>
          <ContentContainer>
            <StickyHeader>
              <FolderList
                folders={folders}
                onFolderClick={handleFolderClick}
                onFolderLongPress={handleFolderLongPress}
                onRoomCreated={fetchRooms}
              />
            </StickyHeader>
            {selectedRoomId !== null && (
              <SharedCouponContainer>
                <ShareCoupon
                  invitationCode={
                    rooms.find(r => r.roomId === selectedRoomId)?.roomCode
                  }
                  invitedCount={
                    rooms.find(r => r.roomId === selectedRoomId)?.memberCount ||
                    0
                  }
                  onShareClick={() => {
                    if (selectedRoomId) {
                      const room = rooms.find(r => r.roomId === selectedRoomId);
                      if (room) {
                        setSelectedRoomForDetail(room.roomId);
                        setRoomDetailModalVisible(true);
                      }
                    }
                  }}
                  onEditClick={() => {
                    if (selectedRoomId) {
                      const room = rooms.find(r => r.roomId === selectedRoomId);
                      if (room) {
                        setSelectedRoomForDetail(room.roomId);
                        setRoomDetailModalVisible(true);
                      }
                    }
                  }}
                  onCopyClick={() => {
                    // 복사 완료 알림은 ShareCoupon 내부에서 처리
                  }}
                />
              </SharedCouponContainer>
            )}
            <Filter
              key={`filter-${selectedSort}`}
              selectedSort={selectedSort}
              onSortChange={setSelectedSort}
              onSearch={query => setSearchKeyword(query)}
            />
            <AvailableFilter
              selectedType={selectedType}
              onTypeChange={setSelectedType}
            />
            <CouponsContainer>
              {coupons.length > 0 ? (
                coupons.map(coupon => (
                  <HorizontalGiftCard
                    key={coupon.gifticonId}
                    coupon={coupon}
                    filter={routeFilter}
                    isSelectionMode={isSelectionMode}
                    isSelected={selectedCouponIds.has(coupon.gifticonId)}
                    onLongPress={() => handleCardLongPress(coupon.gifticonId)}
                    onPress={() => handleCardPress(coupon.gifticonId)}
                  />
                ))
              ) : (
                <StyledText
                  fontSize={14}
                  fontWeight={400}
                  color={COLORS.text.secondary}
                >
                  {selectedRoomId
                    ? `이 폴더에 쿠폰이 없습니다`
                    : `쿠폰이 없습니다`}
                </StyledText>
              )}
            </CouponsContainer>
          </ContentContainer>
        </StyledScrollView>
        <RoomDetailModal
          visible={roomDetailModalVisible}
          roomId={selectedRoomForDetail}
          onClose={() => {
            setRoomDetailModalVisible(false);
            setSelectedRoomForDetail(null);
          }}
        />
      </ContentLayout>
      {isSelectionMode && (
        <SelectionBar>
          <SelectionInfo>
            <StyledText
              fontSize={16}
              fontWeight={600}
              color={COLORS.text.primary}
            >
              {selectedCouponIds.size}개 선택됨
            </StyledText>
            <TouchableOpacity onPress={handleCancelSelection}>
              <StyledText
                fontSize={14}
                fontWeight={400}
                color={COLORS.text.secondary}
              >
                취소
              </StyledText>
            </TouchableOpacity>
          </SelectionInfo>
          <ActionButtons>
            <TouchableOpacity
              onPress={() => setFolderChangeModalVisible(true)}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                backgroundColor: COLORS.secondary,
                borderRadius: 8,
              }}
            >
              <StyledText fontSize={14} fontWeight={600} color={COLORS.white}>
                폴더 변경
              </StyledText>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDeleteSelected}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                backgroundColor: COLORS.error,
                borderRadius: 8,
              }}
            >
              <StyledText fontSize={14} fontWeight={600} color={COLORS.white}>
                삭제
              </StyledText>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSellSelected}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                backgroundColor: COLORS.primary,
                borderRadius: 8,
              }}
            >
              <StyledText fontSize={14} fontWeight={600} color={COLORS.white}>
                판매
              </StyledText>
            </TouchableOpacity>
          </ActionButtons>
        </SelectionBar>
      )}

      {/* 폴더 변경 모달 */}
      <Modal
        visible={folderChangeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFolderChangeModalVisible(false)}
      >
        <FolderModalOverlay
          activeOpacity={1}
          onPress={() => setFolderChangeModalVisible(false)}
        >
          <FolderModalContent onStartShouldSetResponder={() => true}>
            <FolderModalTitle>폴더 선택</FolderModalTitle>
            <FolderListContainer>
              {/* 전체 폴더 */}
              <FolderItem
                isSelected={false}
                onPress={() => handleChangeFolder(null)}
                activeOpacity={0.7}
              >
                <FolderItemText>전체</FolderItemText>
              </FolderItem>

              {/* 공유방 폴더들 */}
              {rooms.map(room => (
                <FolderItem
                  key={room.roomId}
                  isSelected={false}
                  onPress={() => handleChangeFolder(room.roomId)}
                  activeOpacity={0.7}
                >
                  <FolderItemText>{room.name}</FolderItemText>
                </FolderItem>
              ))}
            </FolderListContainer>
            <TouchableOpacity
              onPress={() => setFolderChangeModalVisible(false)}
              style={{
                marginTop: 16,
                padding: 12,
                alignItems: 'center',
              }}
            >
              <StyledText
                fontSize={14}
                fontWeight={600}
                color={COLORS.text.secondary}
              >
                취소
              </StyledText>
            </TouchableOpacity>
          </FolderModalContent>
        </FolderModalOverlay>
      </Modal>
    </>
  );
};

export default CouponList;
