import React, { useState, useEffect, useCallback } from 'react';
import { View } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import styled from 'styled-components/native';
import LinearGradient from 'react-native-linear-gradient';
import Geolocation from '@react-native-community/geolocation';
import { COLORS } from '@/constants/colors';
import MainGiftCardCarousel from '@/components/common/card/MainGiftCardCarousel';
import CouponList from '@/components/common/card/CouponList';
import MainLayout from '@/components/layout/MainLayout';
import { StyledText } from '@/utils/StyledText';
import { getMyGifticons } from '@/api/gifticon/gifticonApi';
import { getUserInfo } from '@/api/user/userApi';
import { GifticonListResponseDto } from '@/types/gifticon/gifticon';

const GradientContainer = styled.View`
  padding-top: 5%;
  padding-bottom: 32px;
`;

const MainTitleContainer = styled.View`
  padding-top: 60px;
  padding-left: 40px;
`;

const TitleContainer = styled.View`
  z-index: 1;
`;

const TitleRow = styled.View`
  flex-direction: row;
  align-items: center;
  margin-bottom: 4px;
`;

const TitleRow2 = styled.View`
  flex-direction: row;
  align-items: center;
`;

const MainPage = () => {
  const navigation = useNavigation();
  const [coupons, setCoupons] = useState<GifticonListResponseDto[]>([]);
  const [nearbyCoupons, setNearbyCoupons] = useState<GifticonListResponseDto[]>([]);
  const [expiringSoonCoupons, setExpiringSoonCoupons] = useState<GifticonListResponseDto[]>([]);
  const [isAtTop, setIsAtTop] = useState(true);
  const [userName, setUserName] = useState('사용자');

  const fetchCoupons = useCallback(async () => {
    try {
      console.log('[MainPage] 쿠폰 데이터 불러오기 시작...');
      
      // 전체 쿠폰 목록 (캐러셀용) - 사용 불가능한 기프티콘 제외
      const response = await getMyGifticons(
        { page: 0, size: 20 },
        { excludeUsed: true }
      );
      setCoupons(response.content);
      console.log('[MainPage] 전체 쿠폰 목록 불러오기 완료:', response.content.length, '개');

      // 위치 정보 가져오기
      Geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            // 근처 사용 가능 쿠폰 (거리 순) - 사용 불가능한 기프티콘 제외
            const nearbyResponse = await getMyGifticons(
              { page: 0, size: 10 },
              {
                latitude,
                longitude,
                radius: 1000, // 1km 반경
                excludeUsed: true,
              }
            );
            setNearbyCoupons(nearbyResponse.content);
            console.log('[MainPage] 근처 쿠폰 목록 불러오기 완료:', nearbyResponse.content.length, '개');
          } catch (err) {
            console.error('근처 쿠폰 조회 실패:', err);
          }
        },
        (error) => {
          console.warn('위치 정보를 가져올 수 없습니다:', error);
          // 위치 정보가 없어도 유효기간 임박 쿠폰은 조회 가능
        }
      );

      // 유효기간 임박 쿠폰 (유효기간 임박 순) - 사용 불가능한 기프티콘 제외
      const expiringResponse = await getMyGifticons(
        { page: 0, size: 10, sort: ['expiryDate,asc'] },
        {
          expiringSoon: true,
          excludeUsed: true,
        }
      );
      setExpiringSoonCoupons(expiringResponse.content);
      console.log('[MainPage] 유효기간 임박 쿠폰 목록 불러오기 완료:', expiringResponse.content.length, '개');
    } catch (err) {
      console.error('[MainPage] 기프티콘 목록 조회 실패:', err);
    }
  }, []);

  // 사용자 정보 불러오기
  useEffect(() => {
    const fetchUserInfo = async () => {
      try {
        const userInfo = await getUserInfo();
        if (userInfo?.name) {
          setUserName(userInfo.name);
        }
      } catch (err) {
        console.error('사용자 정보 조회 실패:', err);
        // 에러 발생 시 기본값 유지
      }
    };
    fetchUserInfo();
  }, []);

  // 초기 로드 시 데이터 불러오기
  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  // 화면이 포커스될 때마다 데이터 다시 불러오기 (쿠폰 수정 후 돌아올 때 갱신)
  useFocusEffect(
    useCallback(() => {
      console.log('[MainPage] 화면 포커스됨, 데이터 다시 불러오기...');
      fetchCoupons();
    }, [fetchCoupons])
  );

  const handleScroll = (scrollTop: number) => {
    setIsAtTop(scrollTop === 0);
  };

  const handleMoreClick = (sortType?: 'distance' | 'period', expiringSoonFilter?: boolean) => {
    console.log('[MainPage] handleMoreClick 호출:', { sortType, expiringSoonFilter });
    (navigation as any).navigate('CouponList', { 
      initialSort: sortType,
      initialExpiringSoon: expiringSoonFilter 
    });
  };

  const mainTitle = (name: string) => {
    return (
      <TitleContainer>
        <TitleRow>
          <StyledText
            fontSize={18}
            fontWeight={900}
            color={COLORS.text.white}
          >
            {name}
          </StyledText>
          <StyledText
            fontSize={18}
            fontWeight={600}
            color={COLORS.text.white}
          >
            님
          </StyledText>
        </TitleRow>
        <TitleRow2>
          <StyledText
            fontSize={24}
            fontWeight={900}
            color={COLORS.text.white}
          >
            지금 쓰기 좋은 쿠폰
          </StyledText>
          <StyledText
            fontSize={24}
            fontWeight={600}
            color={COLORS.text.white}
          >
            이에요
          </StyledText>
        </TitleRow2>
      </TitleContainer>
    );
  };



  return (
    <MainLayout onScroll={handleScroll} isAtTop={isAtTop}>
        <LinearGradient
          colors={[COLORS.primary, '#f5f5f5', 'rgba(224, 224, 224, 0)']}
          locations={[0, 0.75, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        >
          <GradientContainer>
            <MainTitleContainer>
              {mainTitle(userName)}
            </MainTitleContainer>
            {coupons.length > 0 && (
              <MainGiftCardCarousel coupons={coupons.slice(0, 5)} />
            )}
          </GradientContainer>
        </LinearGradient>
      
      {nearbyCoupons.length > 0 && (
        <View>
          <CouponList
            coupons={nearbyCoupons}
            title="근처 사용 가능 쿠폰"
            onMoreClick={() => handleMoreClick('distance', false)}
          />
        </View>
      )}

      {expiringSoonCoupons.length > 0 && (
        <View style={{ marginTop: nearbyCoupons.length > 0 ? 32 : 0 }}>
          <CouponList
            coupons={expiringSoonCoupons}
            title="유효기간 임박 쿠폰"
            onMoreClick={() => handleMoreClick('period', true)}
          />
        </View>
      )}
      
    </MainLayout>
  );
};

export default MainPage;
