import React, { useState } from 'react';
import { View, StyleSheet, Modal, TextInput, TouchableOpacity, Platform, Alert } from 'react-native';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';

interface NicknameEditModalProps {
  visible: boolean;
  currentName: string;
  onClose: () => void;
  onSave: (newName: string) => Promise<void>;
}

const NicknameEditModal = ({
  visible,
  currentName,
  onClose,
  onSave,
}: NicknameEditModalProps) => {
  const [nickname, setNickname] = useState(currentName);
  const [isSaving, setIsSaving] = useState(false);

  React.useEffect(() => {
    if (visible) {
      setNickname(currentName);
    }
  }, [visible, currentName]);

  const handleSave = async () => {
    const trimmedName = nickname.trim();
    
    if (!trimmedName) {
      Alert.alert('오류', '닉네임을 입력해주세요.');
      return;
    }

    if (trimmedName === currentName) {
      onClose();
      return;
    }

    if (trimmedName.length > 20) {
      Alert.alert('오류', '닉네임은 20자 이하로 입력해주세요.');
      return;
    }

    try {
      setIsSaving(true);
      await onSave(trimmedName);
      onClose();
    } catch (error: any) {
      Alert.alert('오류', error.message || '닉네임 변경에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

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
            닉네임 변경
          </StyledText>
          
          <View style={styles.inputGroup}>
            <TextInput
              style={styles.input}
              value={nickname}
              onChangeText={setNickname}
              placeholder="닉네임을 입력하세요"
              placeholderTextColor={COLORS.text.secondary}
              maxLength={20}
              autoFocus={true}
            />
            <StyledText fontSize={12} fontWeight={400} color={COLORS.text.secondary} style={styles.hint}>
              최대 20자까지 입력 가능합니다.
            </StyledText>
          </View>

          <View style={styles.buttonGroup}>
            <TouchableOpacity 
              style={styles.cancelButton} 
              onPress={onClose}
              disabled={isSaving}
            >
              <StyledText fontSize={15} fontWeight={600} color={COLORS.text.secondary}>
                취소
              </StyledText>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.saveButton, isSaving && styles.saveButtonDisabled]} 
              onPress={handleSave}
              disabled={isSaving}
            >
              <StyledText fontSize={15} fontWeight={600} color={COLORS.white}>
                {isSaving ? '저장 중...' : '저장'}
              </StyledText>
            </TouchableOpacity>
          </View>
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
  inputGroup: {
    gap: 8,
  },
  input: {
    width: '100%',
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.background.lightGray,
    borderRadius: 8,
    fontSize: 16,
    fontFamily: 'Pretendard',
  },
  hint: {
    marginTop: -4,
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
  },
  cancelButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: COLORS.background.lightGray,
  },
  saveButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
});

export default NicknameEditModal;
