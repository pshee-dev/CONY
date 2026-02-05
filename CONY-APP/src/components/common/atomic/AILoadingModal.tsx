import React from 'react';
import { Modal, View, ActivityIndicator } from 'react-native';
import styled from 'styled-components/native';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';

const Overlay = styled.View`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
  justify-content: center;
  align-items: center;
`;

const Content = styled.View`
  background-color: ${COLORS.white};
  border-radius: 16px;
  padding: 32px;
  align-items: center;
  justify-content: center;
  min-width: 200px;
  shadow-color: #000;
  shadow-offset: 0px 4px;
  shadow-opacity: 0.25;
  shadow-radius: 8px;
  elevation: 5;
`;

const LoadingText = styled.View`
  margin-top: 16px;
  align-items: center;
`;

interface AILoadingModalProps {
  visible: boolean;
  message?: string;
}

const AILoadingModal = ({ visible, message = 'AI is analyzing the image...' }: AILoadingModalProps) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <Overlay>
        <Content>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <LoadingText>
            <StyledText fontSize={14} fontWeight={500} color={COLORS.text.primary} style={{ textAlign: 'center' }}>
              {message}
            </StyledText>
          </LoadingText>
        </Content>
      </Overlay>
    </Modal>
  );
};

export default AILoadingModal;
