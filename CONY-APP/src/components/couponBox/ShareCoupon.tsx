import React from 'react';
import { Image, Alert, Share } from 'react-native';
import styled from 'styled-components/native';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';
import { Svg, Path, Rect, Circle } from 'react-native-svg';

const Container = styled.View`
  width: 90%;
  background-color: ${COLORS.white};
  border-radius: 12px;
  padding-vertical: 10px;
  padding-horizontal: 20px;
  flex-direction: row;
  align-items: space-between;
  justify-content: space-between;
  shadow-color: #000;
  shadow-offset: 0px 2px;
  shadow-opacity: 0.08;
  shadow-radius: 8px;
  elevation: 3;
`;

const Section = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 15px;
  max-width: 55%;
`;

const SectionTouchable = styled.TouchableOpacity`
  flex-direction: row;
  align-items: center;
  gap: 15px;
`;

const IconGroup = styled.View`
  flex-direction: row;
  align-items: center;
  position: relative;
`;

const ProfileIcon = styled.View<{ index: number }>`
  width: 24px;
  height: 24px;
  border-radius: 12px;
  background-color: gray;
  border-width: 2px;
  border-color: ${COLORS.white};
  margin-left: ${(props) => (props.index > 0 ? '-8px' : '0px')};
  z-index: ${(props) => 3 - props.index};
`;

const IconButton = styled.TouchableOpacity`
  padding: 4px;
  align-items: center;
  justify-content: center;
`;

const CodeText = styled.View`
  flex-direction: row;
  align-items: flex-end;
  justify-content: flex-end;
  gap: 12px;
`;

const CodeTouchable = styled.TouchableOpacity`
  flex-direction: row;
  align-items: center;
  gap: 15px;
  flex: 1;
`;

const ProfileImage = styled.Image`
  width: 100%;
  height: 100%;
  border-radius: 12px;
`;

const EditIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={COLORS.text.primary} strokeWidth={2}>
    <Path d="M12 20h9" />
    <Path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
  </Svg>
);

const ShareIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={COLORS.text.primary} strokeWidth={2}>
    <Circle cx="18" cy="5" r="3" />
    <Circle cx="6" cy="12" r="3" />
    <Circle cx="18" cy="19" r="3" />
    <Path d="m8.59 13.51 6.83 3.98" />
    <Path d="m15.41 6.51-6.82 3.98" />
  </Svg>
);

interface ShareCouponProps {
  invitationCode?: string;
  invitedCount?: number;
  onShareClick?: () => void;
  onEditClick?: () => void;
  onCopyClick?: () => void;
}

const ShareCoupon = ({
  invitationCode,
  invitedCount = 0,
  onShareClick,
  onEditClick,
  onCopyClick,
}: ShareCouponProps) => {
  const handleShare = async () => {
    if (!invitationCode) {
      Alert.alert('알림', '초대 코드가 없습니다.');
      return;
    }

    try {
      const shareMessage = `🎁 CONY 공유방 초대코드\n\n초대코드: ${invitationCode}\n\n이 코드로 공유방에 참여하세요!`;

      const result = await Share.share({
        message: shareMessage,
        title: 'CONY 공유방 초대',
      });

      if (result.action === Share.sharedAction) {
        if (result.activityType) {
          console.log('공유 완료:', result.activityType);
        } else {
          console.log('공유 완료');
        }
      } else if (result.action === Share.dismissedAction) {
        console.log('공유 취소');
      }
    } catch (error: any) {
      console.error('공유 실패:', error);
      Alert.alert('오류', '공유에 실패했습니다.');
    }
  };

  const displayCount = Math.min(invitedCount, 3);
  const profileIcons = [
    'https://via.placeholder.com/150',
    'https://via.placeholder.com/150',
    'https://via.placeholder.com/150',
  ];

  return (
    <Container>
      <SectionTouchable onPress={onShareClick}>
        <StyledText fontSize={16} fontWeight={600} color={COLORS.primary}>
          공유
        </StyledText>
        <IconGroup>
          {profileIcons.slice(0, displayCount).map((profile, index) => (
            <ProfileIcon key={index} index={index}>
              <ProfileImage source={{ uri: profile }} />
            </ProfileIcon>
          ))}
        </IconGroup>
        <IconButton
          onPress={(e) => {
            e.stopPropagation();
            onEditClick?.();
          }}
        >
          <EditIcon />
        </IconButton>
      </SectionTouchable>

      <Section>
        <CodeTouchable 
          disabled={!invitationCode}
        >
          <StyledText fontSize={12} fontWeight={400} color={COLORS.text.secondary}>
            초대 코드
          </StyledText>
          <CodeText>
            <StyledText fontSize={16} fontWeight={700} color={invitationCode ? COLORS.text.primary : COLORS.text.secondary}>
              {invitationCode || '코드 없음'}
            </StyledText>
          </CodeText>
        </CodeTouchable>
        {invitationCode && (
          <IconButton onPress={handleShare}>
            <ShareIcon />
          </IconButton>
        )}
      </Section>
    </Container>
  );
};

export default ShareCoupon;
