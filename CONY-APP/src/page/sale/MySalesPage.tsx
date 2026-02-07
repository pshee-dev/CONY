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

type TabType = 'PENDING' |'SOLD_OUT';

const MySalesPage = () => {
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState<TabType>('PENDING');
  const [sales, setSales] = useState<SaleListResponseDto[]>([]);
  const [autoSaleGifticons, setAutoSaleGifticons] = useState<GifticonListResponseDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');

  const fetchSales = useCallback(async () => {
    try {
      setLoading(true);
      
      if (activeTab === 'PENDING') {
        // 판매 대기: 자동 판매 등록된 기프티콘과 판매 중인 쿠폰 모두 조회
        // 1. 자동 판매 등록된 기프티콘 조회
        const gifticonResponse = await getMyGifticons({ page: 0, size: 50 });
        
        console.log('[MySalesPage] 전체 기프티콘 개수:', gifticonResponse.content.length);
        
        // scheduledSaleDate가 있는 기프티콘만 필터링 (자동 판매 등록된 것)
        const autoSaleList = gifticonResponse.content.filter(
          (gifticon) => {
            const hasScheduledDate = !!(gifticon.scheduledSaleDate || gifticon.autoSellDate);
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
          }
        );
        
        console.log('[MySalesPage] 자동 판매 등록된 기프티콘 개수:', autoSaleList.length);
        
        // 검색 키워드가 있으면 필터링
        const filteredAutoSale = searchKeyword
          ? autoSaleList.filter(
              (gifticon) =>
                gifticon.brandName.toLowerCase().includes(searchKeyword.toLowerCase()) ||
                gifticon.productName.toLowerCase().includes(searchKeyword.toLowerCase())
            )
          : autoSaleList;
        
        // 2. 판매 중인 쿠폰 조회 (ON_SALE 상태)
        const salesResponse = await getMySales('ON_SALE', searchKeyword || undefined, { page: 0, size: 50 });
        console.log('[MySalesPage] 판매 중인 쿠폰 개수:', salesResponse.content.length);
        
        // 3. 판매 대기 중인 쿠폰도 조회 (PENDING 상태 - 자동 판매로 생성된 판매글 포함)
        const pendingSalesResponse = await getMySales('PENDING', searchKeyword || undefined, { page: 0, size: 50 });
        console.log('[MySalesPage] 판매 대기 중인 쿠폰 개수:', pendingSalesResponse.content.length);
        
        // 판매 중인 쿠폰과 판매 대기 중인 쿠폰을 합침
        const allSales = [...salesResponse.content, ...pendingSalesResponse.content];
        
        setAutoSaleGifticons(filteredAutoSale);
        setSales(allSales);
      } else {
        // 판매 완료: 실제 판매 목록 조회
        const response = await getMySales('SOLD_OUT', searchKeyword || undefined, { page: 0, size: 50 });
        setSales(response.content);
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
    }, [fetchSales])
  );

  const handleCancelSale = async (saleId: number) => {
    console.log('[MySalesPage] 판매 취소 시도:', { saleId });
    
    // saleId 유효성 검증
    if (!saleId || saleId <= 0) {
      Alert.alert('오류', '유효하지 않은 판매 ID입니다.');
      return;
    }

    // 해당 판매글이 존재하는지 확인
    const targetSale = sales.find(sale => sale.saleId === saleId);
    if (!targetSale) {
      Alert.alert('오류', '판매글을 찾을 수 없습니다.');
      return;
    }

    console.log('[MySalesPage] 취소할 판매글 정보:', {
      saleId: targetSale.saleId,
      status: targetSale.status,
      gifticonId: targetSale.gifticonId,
    });

    Alert.alert(
      '판매 취소',
      '정말 판매를 취소하시겠습니까?',
      [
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
      ]
    );
  };

  const handleCancelAutoSale = async (gifticonId: number) => {
    Alert.alert(
      '자동 판매 취소',
      '자동 판매 설정을 취소하시겠습니까?',
      [
        { text: '아니오', style: 'cancel' },
        {
          text: '예',
          onPress: async () => {
            try {
              // 해당 기프티콘의 판매글이 있는지 확인 (ON_SALE과 PENDING 상태 모두 확인)
              let existingSale = sales.find(sale => sale.gifticonId === gifticonId);
              
              // sales 배열에 없으면 ON_SALE과 PENDING 상태의 판매글을 별도로 조회
              if (!existingSale) {
                try {
                  const onSaleResponse = await getMySales('ON_SALE', undefined, { page: 0, size: 50 });
                  const pendingResponse = await getMySales('PENDING', undefined, { page: 0, size: 50 });
                  const allActiveSales = [...onSaleResponse.content, ...pendingResponse.content];
                  existingSale = allActiveSales.find(sale => sale.gifticonId === gifticonId);
                } catch (err) {
                  console.warn('[MySalesPage] 판매글 조회 실패:', err);
                }
              }
              
              if (existingSale) {
                // 판매글이 있으면 cancelSale 호출 (자동판매 설정 해제 포함)
                console.log('[MySalesPage] 판매글 발견, 판매 취소:', { saleId: existingSale.saleId, gifticonId });
                await cancelSale(existingSale.saleId);
                Alert.alert('알림', '판매가 취소되었습니다.');
              } else {
                // 판매글이 없으면 자동 판매 설정만 취소
                console.log('[MySalesPage] 판매글 없음, 자동 판매 설정만 취소:', gifticonId);
                await cancelAutoSale(gifticonId);
                Alert.alert('알림', '자동 판매 설정이 취소되었습니다.');
              }
              
              fetchSales();
            } catch (error: any) {
              console.error('[MySalesPage] 자동 판매 취소 실패:', error);
              const errorMessage = error?.message || '자동 판매 취소에 실패했습니다.';
              Alert.alert('자동 판매 취소 오류', errorMessage);
            }
          },
        },
      ]
    );
  };

  const handleAddProduct = () => {
    // 쿠폰 리스트로 이동하여 판매할 쿠폰 선택
    (navigation as any).navigate('CouponList');
  };

  const getEmptyMessage = () => {
    if (activeTab === 'PENDING') return '판매 대기 중인 쿠폰이 없습니다.';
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
            ) : activeTab === 'PENDING' ? (
              autoSaleGifticons.length === 0 && sales.length === 0 ? (
                <EmptyState message={getEmptyMessage()} />
              ) : (
                <>
                  {/* 자동 판매 등록된 기프티콘 */}
                  {autoSaleGifticons.map((gifticon) => (
                    <AutoSaleCard
                      key={gifticon.gifticonId}
                      gifticon={gifticon}
                      onCancel={handleCancelAutoSale}
                    />
                  ))}
                  {/* 판매 중인 쿠폰 */}
                  {sales.map((sale) => (
                    <SaleCard
                      key={sale.saleId}
                      sale={sale}
                      showCancelButton={true}
                      onCancel={handleCancelSale}
                    />
                  ))}
                </>
              )
            ) : sales.length === 0 ? (
              <EmptyState message={getEmptyMessage()} />
            ) : (
              sales.map((sale) => (
                <SaleCard
                  key={sale.saleId}
                  sale={sale}
                  showCancelButton={false}
                  onCancel={handleCancelAutoSale}
                />
              ))
            )}
          </CouponListContainer>
        </ScrollView>

        {activeTab !== 'SOLD_OUT' && (
          <AddProductButton onPress={handleAddProduct} />
        )}
      </Container>
    </ContentLayout>
  );
};

export default MySalesPage;
