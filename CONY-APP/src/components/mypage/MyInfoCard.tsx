import React, { useEffect, useState, useCallback } from 'react';
import { Alert, Platform } from 'react-native';
import styled from 'styled-components/native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';
import { getUserInfo } from '@/api/user/userApi';
import { UserInfo } from '@/types/user/user';
import { readyPayment } from '@/api/payment/paymentApi';

const Container = styled.View`
  background-color: ${COLORS.white};
  width: 90%;
  border-radius: 12px;
  padding-vertical: 3%;
  padding-horizontal: 5%;
  flex-direction: row;
  align-items: center;
  gap: 16px;
  shadow-color: #000;
  shadow-offset: 0px 2px;
  shadow-opacity: 0.1;
  shadow-radius: 8px;
  elevation: 3;
`;

const AvatarPlaceholder = styled.View`
  width: 20%;
  aspect-ratio: 1;
  border-radius: 999px;
  background-color: ${COLORS.background.lightGray};
`;

const InfoSection = styled.View`
  flex: 1;
  justify-content: space-between;
`;

const NameEmailContainer = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 8px;
`;

const BalanceContainer = styled.View`
  flex-direction: row;
  align-items: baseline;
  gap: 4px;
`;

const BottomRow = styled.View`
  flex-direction: row;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px;
`;

const ButtonRow = styled.View`
  flex-direction: row;
  justify-content: flex-end;
  gap: 8px;
`;

const EditButton = styled.TouchableOpacity`
  background-color: ${COLORS.primary};
  width: 80px;
  height: 30px;
  border-radius: 20px;
  align-items: center;
  justify-content: center;
`;

const ChargeButton = styled.TouchableOpacity<{ disabled?: boolean }>`
  background-color: ${COLORS.secondary};
  width: 80px;
  height: 30px;
  border-radius: 20px;
  align-items: center;
  justify-content: center;
  opacity: ${(props) => (props.disabled ? 0.6 : 1)};
`;

const MyInfoCard = () => {
  const navigation = useNavigation();
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [isCharging, setIsCharging] = useState(false);

  const fetchUserInfo = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getUserInfo();
      setUserInfo(data);
    } catch (err) {
      console.error('사용자 정보 조회 실패:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUserInfo();
  }, [fetchUserInfo]);

  // 화면이 포커스될 때마다 사용자 정보 다시 불러오기 (충전 후 잔액 업데이트)
  useFocusEffect(
    useCallback(() => {
      fetchUserInfo();
    }, [fetchUserInfo])
  );

  if (loading || !userInfo) {
    return (
      <Container>
        <StyledText fontSize={14} fontWeight={400} color={COLORS.text.secondary}>
          로딩 중...
        </StyledText>
      </Container>
    );
  }

  const formattedBalance = userInfo.balance.toLocaleString();

  const handleCharge = async () => {
    if (isCharging) return;

    // 충전 금액 선택
    Alert.alert(
      '코인 충전',
      '충전할 금액을 선택해주세요.',
      [
        {
          text: '5,000원',
          onPress: () => chargeCoin(5000),
        },
        {
          text: '10,000원',
          onPress: () => chargeCoin(10000),
        },
        {
          text: '20,000원',
          onPress: () => chargeCoin(20000),
        },
        {
          text: '50,000원',
          onPress: () => chargeCoin(50000),
        },
        {
          text: '취소',
          style: 'cancel',
        },
      ]
    );
  };

  const chargeCoin = async (amount: number) => {
    try {
      setIsCharging(true);
      
      // 카카오페이 결제 준비
      const paymentResponse = await readyPayment({ amount });
      
      // 앱 URL만 사용 (웹 URL 제거)
      if (!paymentResponse.next_redirect_app_url) {
        Alert.alert('결제 오류', '카카오톡 앱이 필요합니다. 카카오톡을 설치해주세요.');
        setIsCharging(false);
        return;
      }
      
      console.log('[MyInfoCard] 충전 URL 선택:', {
        platform: Platform.OS,
        appUrl: paymentResponse.next_redirect_app_url,
      });
      
      // WebView로 카카오페이 결제 페이지 열기
      (navigation as any).navigate('OAuthWebView', {
        url: paymentResponse.next_redirect_app_url,
        provider: 'kakao',
        paymentMode: true,
        partnerOrderId: paymentResponse.partner_order_id || paymentResponse.tid,
        // saleId 없이 충전만 진행
      });
    } catch (error: any) {
      console.error('충전 준비 오류:', error);
      const errorMessage = error.message || '충전 준비 중 오류가 발생했습니다.';
      Alert.alert('충전 오류', errorMessage);
    } finally {
      setIsCharging(false);
    }
  };

  return (
    <Container>
      <AvatarPlaceholder />
      <InfoSection>
        <NameEmailContainer>
          <StyledText fontSize={18} fontWeight={700} color={COLORS.text.primary}>
            {userInfo.name}
          </StyledText>
          <StyledText fontSize={14} fontWeight={400} color={COLORS.text.secondary}>
            {userInfo.email}
          </StyledText>
        </NameEmailContainer>
          <BalanceContainer>
            <StyledText fontSize={24} fontWeight={700} color={COLORS.text.primary}>
              {formattedBalance}
            </StyledText>
            <StyledText fontSize={24} fontWeight={700} color={COLORS.primary}>
              C
            </StyledText>
          </BalanceContainer>
          <ButtonRow>
            <ChargeButton 
              onPress={handleCharge}
              disabled={isCharging}
            >
              <StyledText fontSize={10} fontWeight={700} color={COLORS.white}>
                {isCharging ? '충전 중...' : '충전'}
              </StyledText>
            </ChargeButton>
            <EditButton>
              <StyledText fontSize={10} fontWeight={700} color={COLORS.white}>
                정보 수정
              </StyledText>
            </EditButton>
          </ButtonRow>
      </InfoSection>
    </Container>
  );
};

export default MyInfoCard;
