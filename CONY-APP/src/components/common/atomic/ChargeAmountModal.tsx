import React from 'react';
import { View, StyleSheet, Modal, TouchableOpacity, Platform } from 'react-native';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';

interface ChargeAmountModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectAmount: (amount: number) => void;
}

const CHARGE_AMOUNTS = [5000, 10000, 20000, 50000];

const ChargeAmountModal = ({
  visible,
  onClose,
  onSelectAmount,
}: ChargeAmountModalProps) => {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          style={styles.content}
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
        >
          <StyledText fontSize={18} fontWeight={700} color={COLORS.text.primary} style={styles.title}>
            코인 충전
          </StyledText>
          <StyledText fontSize={14} fontWeight={500} color={COLORS.text.secondary} style={styles.subtitle}>
            충전할 금액을 선택해주세요.
          </StyledText>
          
          <View style={styles.amountList}>
            {CHARGE_AMOUNTS.map((amount) => (
              <TouchableOpacity
                key={amount}
                style={styles.amountButton}
                onPress={() => {
                  onSelectAmount(amount);
                  onClose();
                }}
              >
                <StyledText fontSize={16} fontWeight={600} color={COLORS.text.primary}>
                  {amount.toLocaleString('ko-KR')}원
                </StyledText>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
            <StyledText fontSize={15} fontWeight={600} color={COLORS.text.secondary}>
              취소
            </StyledText>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    ...(Platform.OS === 'android' && {
      paddingTop: Platform.Version >= 23 ? 0 : 20,
    }),
  },
  content: {
    backgroundColor: COLORS.white,
    padding: 24,
    borderRadius: 12,
    width: '90%',
    maxWidth: 400,
    gap: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 5,
    ...(Platform.OS === 'android' && {
      marginTop: Platform.Version >= 23 ? 0 : -20,
    }),
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    marginTop: -10,
  },
  amountList: {
    gap: 12,
  },
  amountButton: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: COLORS.background.lightGray,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.background.lightGray,
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: COLORS.background.lightGray,
    alignItems: 'center',
    marginTop: 8,
  },
});

export default ChargeAmountModal;
