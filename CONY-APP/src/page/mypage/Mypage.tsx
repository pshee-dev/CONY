import React, { useEffect, useState, useCallback } from 'react';
import { ScrollView } from 'react-native';
import styled from 'styled-components/native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import MyInfoCard from '@/components/mypage/MyInfoCard';
import ContentLayout from '@/components/layout/ContentLayout';
import ConnectAccount from '@/components/mypage/ConnectAccount';
import CouponStatTable from '@/components/mypage/CouponStatTable';
import LogoutButton from '@/components/mypage/LogoutButton';
import CouponList from '@/components/common/card/CouponList';
import { COLORS } from '@/constants/colors';
import { getMyGifticons } from '@/api/gifticon/gifticonApi';
import { getMyRooms, getGifticonsInRoom } from '@/api/room/roomApi';
import { getMySaleStats, getMySales } from '@/api/sale/saleApi';
import { GifticonListResponseDto } from '@/types/gifticon/gifticon';
import { SaleListResponseDto } from '@/types/sale/sale';

const Container = styled.View`
  padding: 5% 0;
  gap: 40px;
  align-items: center;
  margin-top: 10%;
  padding-bottom: 10%;
`;

const Divider = styled.View`
  width: 100%;
  border-bottom-width: 1px;
  border-bottom-color: ${COLORS.background.lightGray};
`;

const Mypage = () => {
  const navigation = useNavigation();
  const [sellingCoupons, setSellingCoupons] = useState<
    GifticonListResponseDto[]
  >([]);
  const [myCouponCount, setMyCouponCount] = useState(0);
  const [sharedCouponCount, setSharedCouponCount] = useState(0);
  const [soldCouponCount, setSoldCouponCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 내 기프티콘 개수 조회
        const gifticonResponse = await getMyGifticons({ page: 0, size: 1 });
        setMyCouponCount(gifticonResponse.totalElements || 0);

        // 공유 중인 쿠폰 개수 (Room에 있는 쿠폰 개수)
        // 각 Room의 쿠폰 개수를 합산
        const rooms = await getMyRooms();
        let totalSharedCount = 0;
        for (const room of rooms) {
          try {
            const roomGifticons = await getGifticonsInRoom(
              room.roomId,
              'ALL',
              undefined,
              { page: 0, size: 1 },
            );
            totalSharedCount += roomGifticons.totalElements || 0;
          } catch (err) {
            console.error(`Room ${room.roomId} 쿠폰 개수 조회 실패:`, err);
          }
        }
        setSharedCouponCount(totalSharedCount);

        // 판매 중인 쿠폰 개수 (판매 대기 + 판매 중)
        const saleStats = await getMySaleStats();
        setSoldCouponCount(
          (saleStats.onSaleCount || 0) + (saleStats.pendingCount || 0),
        );

        // 판매 중인 기프티콘 목록 (판매 중인 판매글만 조회)
        const sellingResponse = await getMySales('ON_SALE', undefined, {
          page: 0,
          size: 20,
        });
        // SaleListResponseDto를 GifticonListResponseDto 형식으로 변환
        const convertedCoupons: GifticonListResponseDto[] =
          sellingResponse.content.map(sale => ({
            gifticonId: sale.gifticonId,
            brandName: sale.brandName,
            productName: sale.productName,
            barcodeNumber: '',
            expiryDate: sale.expiryDate,
            status: 'NOT_USED' as const,
            imageUrl: sale.imageUrl,
            originalPrice: sale.originalPrice,
            saleId: sale.saleId, // 판매 ID 포함
            salePrice: sale.salePrice, // 판매 가격 포함
          }));
        setSellingCoupons(convertedCoupons);
      } catch (err) {
        console.error('데이터 조회 실패:', err);
      }
    };
    fetchData();
  }, []);

  return (
    <ContentLayout headerTitle="마이페이지">
      <ScrollView>
        <Container>
          <MyInfoCard />
          <CouponStatTable
            myCouponCount={myCouponCount}
            sharedCouponCount={sharedCouponCount}
            soldCouponCount={soldCouponCount}
          />
          <Divider>
            <CouponList
              coupons={sellingCoupons}
              title="판매 중인 기프티콘"
              onMoreClick={() => {
                (navigation as any).navigate('MySalesPage');
              }}
            />
          </Divider>
          {/* <ConnectAccount /> */}
          <LogoutButton />
        </Container>
      </ScrollView>
    </ContentLayout>
  );
};

export default Mypage;
