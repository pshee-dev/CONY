import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 40,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.6,
  },
});

interface DefaultButtonProps {
  onPress?: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}

const DefaultButton = ({ onPress, disabled, children }: DefaultButtonProps) => {
  return (
    <TouchableOpacity 
      style={[styles.container, disabled && styles.disabled]} 
      onPress={onPress}
      disabled={disabled}
    >
      {typeof children === 'string' ? (
        <StyledText fontSize={15} fontWeight={800} color={COLORS.white}>
          {children}
        </StyledText>
      ) : (
        children
      )}
    </TouchableOpacity>
  );
};

export { DefaultButton };
