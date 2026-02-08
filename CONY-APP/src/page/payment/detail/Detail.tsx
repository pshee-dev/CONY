import React, { useEffect, useState, useCallback } from 'react';
import {
  ScrollView,
  View,
  BackHandler,
  Alert,
  ActivityIndicator,
  Platform,
  Linking,
} from 'react-native';
import styled from 'styled-components/native';
import {
  useRoute,
  useNavigation,
  useFocusEffect,
} from '@react-navigation/native';
import DetailInfoCard from '@/components/payment/common/detail/DetailInfoCard';
import { DefaultButton } from '@/components/common/atomic/Button';
import {
  GifticonDetailResponseDto,
  GifticonListResponseDto,
} from '@/types/gifticon/gifticon';
import ContentLayout from '@/components/layout/ContentLayout';
import CouponList from '@/components/common/card/CouponList';
import RecommendCouponCard from '@/components/common/card/RecommendCouponCard';
import { purchaseGifticon } from '@/api/purchase/purchaseApi';
import { getPointBalance } from '@/api/point/pointApi';
import { readyPayment, createInteraction } from '@/api/payment/paymentApi';
import { getRecommendations } from '@/api/sale/saleApi';
import { RecommendGifticonSummaryDto } from '@/types/sale/sale';
import Geolocation from '@react-native-community/geolocation';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';

const StyledScrollView = styled.ScrollView`
  flex: 1;
`;

const ContentContainer = styled.View`
  gap: 20px;
`;

const Container = styled.View`
  align-items: center;
  justify-content: center;
  width: 100%;
  padding-left: 10%;
  padding-right: 10%;
`;

const ButtonWrapper = styled.View`
  justify-content: center;
  align-items: center;
  width: 50%;
  padding: 24px;
`;

const LoadingContainer = styled.View`
  padding: 24px;
  align-items: center;
`;

const PaymentDetail = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { coupon } = (route.params as any) || {};
  const [recommendedCoupons, setRecommendedCoupons] = useState<
    RecommendGifticonSummaryDto[]
  >([]);
  const [isPurchasing, setIsPurchasing] = useState(false);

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

  const fetchRecommended = useCallback(async () => {
    try {
      // 현재 위치 가져오기
      const getCurrentPosition = (): Promise<{ lat: number; lon: number }> => {
        return new Promise(resolve => {
          Geolocation.getCurrentPosition(
            position => {
              resolve({
                lat: position.coords.latitude,
                lon: position.coords.longitude,
              });
            },
            error => {
              console.warn('위치 정보 가져오기 실패:', error);
              resolve({ lat: 0, lon: 0 });
            },
            {
              enableHighAccuracy: false,
              timeout: 10000,
              maximumAge: 300000, // 5분 캐시 허용
            },
          );
        });
      };

      const position = await getCurrentPosition();

      const response = await getRecommendations({
        context: 'MARKET',
        limit: 10,
        lat: position.lat !== 0 ? position.lat : undefined,
        lon: position.lon !== 0 ? position.lon : undefined,
      });

      console.log('[Detail] 추천 API 응답:', JSON.stringify(response, null, 2));
      console.log(
        '[Detail] 첫 번째 아이템 dDay:',
        response.items[0]?.dDay,
        typeof response.items[0]?.dDay,
      );

      // RecommendGifticonSummaryDto를 그대로 사용
      setRecommendedCoupons(response.items);
    } catch (err) {
      console.error('추천 쿠폰 조회 실패:', err);
    }
  }, []);

  useEffect(() => {
    fetchRecommended();
  }, [fetchRecommended]);

  // 화면이 포커스될 때마다 추천 쿠폰 다시 불러오기 (구매 후 돌아왔을 때 반영)
  useFocusEffect(
    useCallback(() => {
      console.log('[PaymentDetail] 화면 포커스됨, 추천 쿠폰 다시 불러오기...');
      fetchRecommended();
    }, [fetchRecommended]),
  );

  // 구매 상세 페이지 진입 시 상호작용 로그 생성
  useEffect(() => {
    const logInteraction = async () => {
      if (!coupon || !('saleId' in coupon) || !coupon.saleId) {
        return;
      }

      try {
        await createInteraction({
          saleId: coupon.saleId,
          eventType: 'CLICK',
        });
        console.log('[PaymentDetail] 상호작용 로그 생성 완료:', coupon.saleId);
      } catch (err) {
        console.error('[PaymentDetail] 상호작용 로그 생성 실패:', err);
        // 상호작용 로그 실패는 사용자에게 알리지 않음 (비동기 처리)
      }
    };

    logInteraction();
  }, [coupon]);

  const handlePurchase = async () => {
    if (!coupon || !('saleId' in coupon) || !coupon.saleId) {
      Alert.alert('오류', '판매 정보를 찾을 수 없습니다.');
      return;
    }

    const saleId = coupon.saleId;
    const salePrice = 'salePrice' in coupon ? coupon.salePrice : 0;

    if (salePrice <= 0) {
      Alert.alert('오류', '판매 가격 정보가 올바르지 않습니다.');
      return;
    }

    setIsPurchasing(true);

    try {
      // 포인트 잔액 확인
      const pointInfo = await getPointBalance();
      const currentBalance = pointInfo.pointBalance || 0;

      // 포인트가 부족한 경우 카카오페이로 충전
      if (currentBalance < salePrice) {
        const shortage = salePrice - currentBalance;
        const chargeAmount = Math.ceil(shortage / 1000) * 1000; // 천원 단위로 올림

        Alert.alert(
          '포인트 부족',
          `포인트가 부족합니다.\n현재 잔액: ${currentBalance.toLocaleString(
            'ko-KR',
          )}원\n필요 금액: ${salePrice.toLocaleString(
            'ko-KR',
          )}원\n\n${chargeAmount.toLocaleString(
            'ko-KR',
          )}원을 충전하시겠습니까?`,
          [
            {
              text: '취소',
              style: 'cancel',
              onPress: () => setIsPurchasing(false),
            },
            {
              text: '충전하기',
              onPress: async () => {
                try {
                  // 카카오페이 결제 준비
                  const paymentResponse = await readyPayment({
                    amount: Math.floor(chargeAmount),
                  });

                  // 앱 URL만 사용 (웹 URL 제거)
                  if (!paymentResponse.next_redirect_app_url) {
                    Alert.alert(
                      '결제 오류',
                      '카카오톡 앱이 필요합니다. 카카오톡을 설치해주세요.',
                    );
                    setIsPurchasing(false);
                    return;
                  }

                  console.log('[PaymentDetail] 결제 URL 선택:', {
                    platform: Platform.OS,
                    appUrl: paymentResponse.next_redirect_app_url,
                  });

                  // WebView로 카카오페이 결제 페이지 열기
                  (navigation as any).navigate('OAuthWebView', {
                    url: paymentResponse.next_redirect_app_url,
                    provider: 'kakao',
                    paymentMode: true,
                    partnerOrderId:
                      paymentResponse.partner_order_id || paymentResponse.tid, // partner_order_id 우선 사용
                    saleId: saleId,
                  });
                } catch (error: any) {
                  console.error('결제 준비 오류:', error);
                  const errorMessage =
                    error.message || '결제 준비 중 오류가 발생했습니다.';
                  Alert.alert('결제 오류', errorMessage);
                } finally {
                  setIsPurchasing(false);
                }
              },
            },
          ],
        );
        return;
      }

      // 포인트가 충분한 경우 바로 구매
      await purchaseGifticon(saleId);
      Alert.alert('구매 완료', '기프티콘 구매가 완료되었습니다.', [
        {
          text: '확인',
          onPress: () => {
            (navigation as any).goBack();
          },
        },
      ]);
    } catch (error: any) {
      console.error('구매 오류:', error);
      const errorMessage = error.message || '구매 중 오류가 발생했습니다.';

      // 포인트 부족 오류인 경우
      if (errorMessage.includes('포인트') || errorMessage.includes('잔액')) {
        const shortage = salePrice;
        const chargeAmount = Math.ceil(shortage / 1000) * 1000;

        Alert.alert(
          '포인트 부족',
          `${errorMessage}\n\n${chargeAmount.toLocaleString(
            'ko-KR',
          )}원을 충전하시겠습니까?`,
          [
            {
              text: '취소',
              style: 'cancel',
            },
            {
              text: '충전하기',
              onPress: async () => {
                try {
                  const paymentResponse = await readyPayment({
                    amount: Math.floor(chargeAmount),
                  });

                  // 앱 URL만 사용 (웹 URL 제거)
                  if (!paymentResponse.next_redirect_app_url) {
                    Alert.alert(
                      '결제 오류',
                      '카카오톡 앱이 필요합니다. 카카오톡을 설치해주세요.',
                    );
                    return;
                  }

                  (navigation as any).navigate('OAuthWebView', {
                    url: paymentResponse.next_redirect_app_url,
                    provider: 'kakao',
                    paymentMode: true,
                    partnerOrderId:
                      paymentResponse.partner_order_id || paymentResponse.tid, // partner_order_id 우선 사용
                    saleId: saleId,
                  });
                } catch (paymentError: any) {
                  console.error('결제 준비 오류:', paymentError);
                  const errorMessage =
                    paymentError.message || '결제 준비 중 오류가 발생했습니다.';
                  Alert.alert('결제 오류', errorMessage);
                }
              },
            },
          ],
        );
      } else {
        Alert.alert('구매 실패', errorMessage);
      }
    } finally {
      setIsPurchasing(false);
    }
  };

  if (!coupon) {
    return (
      <ContentLayout
        headerType="back"
        headerTitle="쿠폰 구매"
        onBack={handleBack}
      >
        <Container>
          <DefaultButton onPress={handleBack}>
            쿠폰 정보가 없습니다
          </DefaultButton>
        </Container>
      </ContentLayout>
    );
  }

  // 할인율 계산
  const salePrice =
    'salePrice' in coupon ? coupon.salePrice : coupon.originalPrice;
  const originalPrice =
    'originalPrice' in coupon ? coupon.originalPrice : coupon.originalPrice;
  const discountRate =
    originalPrice > 0 && salePrice < originalPrice
      ? Math.round((1 - salePrice / originalPrice) * 100)
      : 0;

  return (
    <ContentLayout
      headerType="back"
      headerTitle="쿠폰 구매"
      onBack={handleBack}
    >
      <StyledScrollView>
        <ContentContainer>
          <Container>
            <DetailInfoCard
              coupon={coupon as GifticonDetailResponseDto}
              originalPrice={originalPrice}
              discountRate={discountRate}
              salePrice={salePrice}
            />
            <ButtonWrapper>
              {isPurchasing ? (
                <LoadingContainer>
                  <ActivityIndicator size="large" color="#007AFF" />
                </LoadingContainer>
              ) : (
                <DefaultButton onPress={handlePurchase}>구매하기</DefaultButton>
              )}
            </ButtonWrapper>
          </Container>

          {recommendedCoupons.length > 0 && (
            <View style={{ width: '100%', marginBottom: 24 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 16,
                  paddingHorizontal: '7%',
                }}
              >
                <StyledText
                  fontSize={18}
                  fontWeight={900}
                  color={COLORS.primary}
                >
                  추천 쿠폰
                </StyledText>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  paddingLeft: '7%',
                  paddingRight: '7%',
                }}
              >
                {recommendedCoupons.map((coupon, index) => (
                  <View
                    key={coupon.gifticonId}
                    style={{
                      width: 200,
                      marginRight:
                        index < recommendedCoupons.length - 1 ? 10 : 0,
                    }}
                  >
                    <RecommendCouponCard coupon={coupon} />
                  </View>
                ))}
              </ScrollView>
            </View>
          )}
        </ContentContainer>
      </StyledScrollView>
    </ContentLayout>
  );
};

export default PaymentDetail;
