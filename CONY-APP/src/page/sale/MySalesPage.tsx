import React, { useState, useEffect, useCallback } from 'react';
import { ScrollView, Alert } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import styled from 'styled-components/native';
import ContentLayout from '@/components/layout/ContentLayout';
import SaleTabBar from '@/components/sale/SaleTabBar';
import SaleSearchBar from '@/components/sale/SaleSearchBar';
import SaleCard from '@/components/sale/SaleCard';
import AutoSaleCard from '@/components/sale/AutoSaleCard';
import AddProductButton from '@/components/sale/AddProductButton';
import EmptyState from '@/components/sale/EmptyState';
import { getMySales, cancelSale } from '@/api/sale/saleApi';
import { getMyGifticons, cancelAutoSale } from '@/api/gifticon/gifticonApi';
import { SaleListResponseDto, SaleStatus } from '@/types/sale/sale';
import { GifticonListResponseDto } from '@/types/gifticon/gifticon';
import { COLORS } from '@/constants/colors';

const Container = styled.View`
  padding-top: 10%;
  flex: 1;
`;

const CouponListContainer = styled.View`
  padding: 20px;
  gap: 16px;
  padding-bottom: 100px;
`;

type TabType = 'AUTO_SALE' | 'ON_SALE' | 'SOLD_OUT';

const MySalesPage = () => {
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState<TabType>('AUTO_SALE');
  const [sales, setSales] = useState<{
    onSale: SaleListResponseDto[];
    pending: SaleListResponseDto[];
  }>({ onSale: [], pending: [] });
  const [autoSaleGifticons, setAutoSaleGifticons] = useState<
    GifticonListResponseDto[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');

  const fetchSales = useCallback(async () => {
    try {
      setLoading(true);

      if (activeTab === 'AUTO_SALE') {
        // 자동판매 예정: 자동 판매 등록된 기프티콘만 조회
        const gifticonResponse = await getMyGifticons({ page: 0, size: 50 });

        console.log(
          '[MySalesPage] 전체 기프티콘 개수:',
          gifticonResponse.content.length,
        );

        // scheduledSaleDate가 있는 기프티콘만 필터링 (자동 판매 등록된 것)
        const autoSaleList = gifticonResponse.content.filter(gifticon => {
          const hasScheduledDate = !!(
            gifticon.scheduledSaleDate || gifticon.autoSellDate
          );
          if (hasScheduledDate) {
            console.log('[MySalesPage] 자동 판매 기프티콘 발견:', {
              gifticonId: gifticon.gifticonId,
              productName: gifticon.productName,
              scheduledSaleDate: gifticon.scheduledSaleDate,
              autoSellDate: gifticon.autoSellDate,
              plannedSalePrice: gifticon.plannedSalePrice,
              autoSellAmount: gifticon.autoSellAmount,
            });
          }
          return hasScheduledDate;
        });

        console.log(
          '[MySalesPage] 자동 판매 등록된 기프티콘 개수:',
          autoSaleList.length,
        );

        // 검색 키워드가 있으면 필터링
        const filteredAutoSale = searchKeyword
          ? autoSaleList.filter(
              gifticon =>
                gifticon.brandName
                  .toLowerCase()
                  .includes(searchKeyword.toLowerCase()) ||
                gifticon.productName
                  .toLowerCase()
                  .includes(searchKeyword.toLowerCase()),
            )
          : autoSaleList;

        setAutoSaleGifticons(filteredAutoSale);
        setSales({ onSale: [], pending: [] });
      } else if (activeTab === 'ON_SALE') {
        // 판매 중: ON_SALE 상태의 판매글만 조회
        const onSaleResponse = await getMySales(
          'ON_SALE',
          searchKeyword || undefined,
          { page: 0, size: 50 },
        );
        console.log(
          '[MySalesPage] 판매 중인 쿠폰 개수:',
          onSaleResponse.content.length,
        );

        setAutoSaleGifticons([]);
        setSales({
          onSale: onSaleResponse.content, // 판매 중
          pending: [],
        });
      } else {
        // 판매 완료: 실제 판매 목록 조회
        const response = await getMySales(
          'SOLD_OUT',
          searchKeyword || undefined,
          { page: 0, size: 50 },
        );
        setSales({ onSale: [], pending: response.content });
        setAutoSaleGifticons([]);
      }
    } catch (error: any) {
      console.error('데이터 조회 실패:', error);
      Alert.alert('오류', '데이터를 불러올 수 없습니다.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchKeyword]);

  useEffect(() => {
    fetchSales();
  }, [fetchSales]);

  // 화면이 포커스될 때마다 데이터 다시 불러오기 (구매/취소 후 돌아왔을 때 반영)
  useFocusEffect(
    useCallback(() => {
      console.log('[MySalesPage] 화면 포커스됨, 데이터 다시 불러오기...');
      fetchSales();
    }, [fetchSales]),
  );

  const handleCancelSale = async (saleId: number) => {
    console.log('[MySalesPage] 판매 취소 시도:', { saleId });

    // saleId 유효성 검증
    if (!saleId || saleId <= 0) {
      Alert.alert('오류', '유효하지 않은 판매 ID입니다.');
      return;
    }

    // 해당 판매글이 존재하는지 확인 (판매 대기 중인 것만 찾기)
    const targetSale = sales.pending.find(sale => sale.saleId === saleId);
    if (!targetSale) {
      Alert.alert('오류', '판매글을 찾을 수 없습니다.');
      return;
    }

    console.log('[MySalesPage] 취소할 판매글 정보:', {
      saleId: targetSale.saleId,
      status: targetSale.status,
      gifticonId: targetSale.gifticonId,
    });

    Alert.alert('판매 취소', '정말 판매를 취소하시겠습니까?', [
      { text: '아니오', style: 'cancel' },
      {
        text: '예',
        onPress: async () => {
          try {
            console.log('[MySalesPage] 판매 취소 API 호출 시작:', saleId);
            await cancelSale(saleId);
            console.log('[MySalesPage] 판매 취소 성공:', saleId);
            Alert.alert('알림', '판매가 취소되었습니다.');
            fetchSales();
          } catch (error: any) {
            console.error('[MySalesPage] 판매 취소 실패:', {
              saleId,
              error: error?.message || error,
              stack: error?.stack,
            });
            const errorMessage = error?.message || '판매 취소에 실패했습니다.';
            Alert.alert('판매 취소 오류', errorMessage);
          }
        },
      },
    ]);
  };

  const handleCancelAutoSale = async (gifticonId: number) => {
    Alert.alert('자동 판매 취소', '자동 판매 설정을 취소하시겠습니까?', [
      { text: '아니오', style: 'cancel' },
      {
        text: '예',
        onPress: async () => {
          try {
            // 자동 판매 등록된 기프티콘은 판매 대기 상태이므로 자동 판매 설정만 취소
            console.log('[MySalesPage] 자동 판매 설정 취소:', gifticonId);
            await cancelAutoSale(gifticonId);
            Alert.alert('알림', '판매 대기가 취소되었습니다.');
            fetchSales();
          } catch (error: any) {
            console.error('[MySalesPage] 자동 판매 취소 실패:', error);
            const errorMessage =
              error?.message || '자동 판매 취소에 실패했습니다.';
            Alert.alert('자동 판매 취소 오류', errorMessage);
          }
        },
      },
    ]);
  };

  const handleAddProduct = () => {
    // 쿠폰 리스트로 이동하여 판매할 쿠폰 선택
    (navigation as any).navigate('CouponList');
  };

  const getEmptyMessage = () => {
    if (activeTab === 'AUTO_SALE') return '자동판매 예정인 쿠폰이 없습니다.';
    if (activeTab === 'ON_SALE') return '판매 중인 쿠폰이 없습니다.';
    return '판매 완료된 쿠폰이 없습니다.';
  };

  return (
    <ContentLayout headerTitle="판매 중인 쿠폰">
      <Container>
        <SaleTabBar activeTab={activeTab} onTabChange={setActiveTab} />
        <SaleSearchBar value={searchKeyword} onChangeText={setSearchKeyword} />

        <ScrollView>
          <CouponListContainer>
            {loading ? (
              <EmptyState message="로딩 중..." />
            ) : activeTab === 'AUTO_SALE' ? (
              // 자동판매 예정 탭
              autoSaleGifticons.length === 0 ? (
                <EmptyState message={getEmptyMessage()} />
              ) : (
                autoSaleGifticons.map(gifticon => (
                  <AutoSaleCard
                    key={gifticon.gifticonId}
                    gifticon={gifticon}
                    onCancel={handleCancelAutoSale}
                  />
                ))
              )
            ) : activeTab === 'ON_SALE' ? (
              // 판매 중 탭
              sales.onSale.length === 0 ? (
                <EmptyState message={getEmptyMessage()} />
              ) : (
                sales.onSale.map(sale => (
                  <SaleCard
                    key={sale.saleId}
                    sale={sale}
                    showCancelButton={false}
                    onCancel={() => {}}
                  />
                ))
              )
            ) : // 판매 완료 탭
            sales.pending.length === 0 ? (
              <EmptyState message={getEmptyMessage()} />
            ) : (
              sales.pending.map(sale => (
                <SaleCard
                  key={sale.saleId}
                  sale={sale}
                  showCancelButton={false}
                  onCancel={() => {}}
                />
              ))
            )}
          </CouponListContainer>
        </ScrollView>

        {(activeTab === 'AUTO_SALE' || activeTab === 'ON_SALE') && (
          <AddProductButton onPress={handleAddProduct} />
        )}
      </Container>
    </ContentLayout>
  );
};

export default MySalesPage;
