import React, { useState } from 'react';
import { ScrollView, Modal, TextInput, Alert } from 'react-native';
import styled from 'styled-components/native';
import Folder from './atomic/Folder';
import { FolderData } from '@/types/coupon/coupon';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';
import { createRoom, joinRoomByCode } from '@/api/room/roomApi';
import { Svg, Path } from 'react-native-svg';

const Container = styled.View`
  flex-direction: row;
  gap: 20px;
  padding-top: 20px;
`;

const AddButton = styled.TouchableOpacity`
  width: 80px;
  aspect-ratio: 1.4;
  border-width: 2px;
  border-color: ${COLORS.background.lightGray};
  border-style: dashed;
  border-radius: 16px;
  justify-content: center;
  align-items: center;
  background-color: ${COLORS.white};
`;

const ModalOverlay = styled.TouchableOpacity`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
  justify-content: center;
  align-items: center;
`;

const ModalContent = styled.TouchableOpacity`
  background-color: ${COLORS.white};
  border-radius: 12px;
  padding: 24px;
  width: 80%;
  max-width: 400px;
  shadow-color: #000;
  shadow-offset: 0px 4px;
  shadow-opacity: 0.1;
  shadow-radius: 12px;
  elevation: 5;
`;

const RoomNameInput = styled.TextInput`
  border-width: 1px;
  border-color: ${COLORS.background.lightGray};
  border-radius: 8px;
  padding-vertical: 12px;
  padding-horizontal: 16px;
  font-size: 14px;
  color: ${COLORS.text.primary};
  margin-bottom: 20px;
  margin-top: 12px;
`;

const RoomCodeInput = styled.TextInput`
  border-width: 1px;
  border-color: ${COLORS.background.lightGray};
  border-radius: 8px;
  padding-vertical: 12px;
  padding-horizontal: 16px;
  font-size: 14px;
  color: ${COLORS.text.primary};
  margin-bottom: 20px;
  margin-top: 12px;
  text-transform: uppercase;
`;

const ButtonGroup = styled.View`
  flex-direction: row;
  gap: 12px;
  justify-content: flex-end;
`;

const ModalButton = styled.TouchableOpacity<{ variant?: 'cancel' | 'confirm' }>`
  padding-vertical: 5px;
  padding-horizontal: 10px;
  border-radius: 10px;
  align-items: center;
`;

const OptionButton = styled.TouchableOpacity`
  flex-direction: row;
  align-items: center;
  gap: 12px;
  padding-vertical: 8px;
  margin-bottom: 12px;
`;

const OptionButtonContent = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 12px;
`;

const PlusIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={COLORS.background.lightGray} strokeWidth={2}>
    <Path d="M12 5v14M5 12h14" />
  </Svg>
);

const FolderPlusIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={COLORS.text.primary} strokeWidth={2}>
    <Path d="M3 7C3 5.89543 3.89543 5 5 5H9.58579C9.851 5 10.1054 5.10536 10.2929 5.29289L12.7071 7.70711C12.8946 7.89464 13.149 8 13.4142 8H19C20.1046 8 21 8.89543 21 10V17C21 18.1046 20.1046 19 19 19H5C3.89543 19 3 18.1046 3 17V7Z" />
    <Path d="M12 11v6M9 14h6" strokeLinecap="round" />
  </Svg>
);

const LinkIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={COLORS.text.primary} strokeWidth={2}>
    <Path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <Path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </Svg>
);

interface FolderListProps {
  folders: FolderData[];
  onFolderClick?: (folderId: string) => void;
  onFolderLongPress?: (folderId: string) => void;
  onRoomCreated?: () => void; // 공유방 생성 후 목록 새로고침 콜백
}

const FolderList = ({ folders, onFolderClick, onFolderLongPress, onRoomCreated }: FolderListProps) => {
  const [isSelectModalOpen, setIsSelectModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [joinRoomCode, setJoinRoomCode] = useState('');

  const handleFolderClick = (folderId: string) => {
    onFolderClick?.(folderId);
  };

  const handleFolderLongPress = (folderId: string) => {
    onFolderLongPress?.(folderId);
  };

  const handleCreateRoom = async () => {
    if (!newRoomName.trim()) {
      Alert.alert('알림', '공유방 이름을 입력해주세요.');
      return;
    }

    try {
      await createRoom({ name: newRoomName.trim() });
      Alert.alert('알림', '공유방이 생성되었습니다.', [
        {
          text: '확인',
          onPress: () => {
            setIsCreateModalOpen(false);
            setNewRoomName('');
            onRoomCreated?.(); // 목록 새로고침
          },
        },
      ]);
    } catch (error: any) {
      console.error('공유방 생성 실패:', error);
      Alert.alert('오류', `공유방 생성에 실패했습니다.\n${error?.message || '알 수 없는 오류가 발생했습니다.'}`);
    }
  };

  const handleJoinRoom = async () => {
    if (!joinRoomCode.trim()) {
      Alert.alert('알림', '초대 코드를 입력해주세요.');
      return;
    }

    try {
      await joinRoomByCode(joinRoomCode.trim().toUpperCase());
      Alert.alert('알림', '공유방에 참여했습니다.', [
        {
          text: '확인',
          onPress: () => {
            setIsJoinModalOpen(false);
            setJoinRoomCode('');
            onRoomCreated?.(); // 목록 새로고침
          },
        },
      ]);
    } catch (error: any) {
      console.error('공유방 참여 실패:', error);
      Alert.alert('오류', `공유방 참여에 실패했습니다.\n${error?.message || '알 수 없는 오류가 발생했습니다.'}`);
    }
  };

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingLeft: '6%', paddingRight: '6%' }}
      >
        <Container>
          {folders.map((folder) => (
            <Folder
              key={folder.id}
              type={folder.type}
              title={folder.title}
              onPress={() => handleFolderClick(folder.id)}
              onLongPress={() => handleFolderLongPress(folder.id)}
            />
          ))}
          {/* 폴더 추가 버튼 */}
          <AddButton
            onPress={() => setIsSelectModalOpen(true)}
            activeOpacity={0.7}
          >
            <PlusIcon />
          </AddButton>
        </Container>
      </ScrollView>

      {/* 선택 모달 (생성하기/참여하기 선택) */}
      <Modal
        visible={isSelectModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsSelectModalOpen(false)}
      >
        <ModalOverlay
          activeOpacity={1}
          onPress={() => setIsSelectModalOpen(false)}
        >
          <ModalContent
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            <StyledText fontSize={15} fontWeight={700} color={COLORS.text.primary} style={{ marginBottom: 20 }}>
              폴더 추가
            </StyledText>
            <OptionButton
              onPress={() => {
                setIsSelectModalOpen(false);
                setIsCreateModalOpen(true);
              }}
              activeOpacity={0.7}
            >
              <OptionButtonContent>
                <FolderPlusIcon />
                <StyledText fontSize={13} fontWeight={400} color={COLORS.text.primary}>
                  새 폴더 만들기
                </StyledText>
              </OptionButtonContent>
            </OptionButton>
            <OptionButton
              onPress={() => {
                setIsSelectModalOpen(false);
                setIsJoinModalOpen(true);
              }}
              activeOpacity={0.7}
            >
              <OptionButtonContent>
                <LinkIcon />
                <StyledText fontSize={13} fontWeight={400} color={COLORS.text.primary}>
                  초대코드로 참여하기
                </StyledText>
              </OptionButtonContent>
            </OptionButton>
            <ButtonGroup style={{ marginTop: 8 }}>
              <ModalButton
                variant="cancel"
                onPress={() => setIsSelectModalOpen(false)}
              >
                <StyledText fontSize={13} fontWeight={700} color={COLORS.text.primary}>
                  취소
                </StyledText>
              </ModalButton>
            </ButtonGroup>
          </ModalContent>
        </ModalOverlay>
      </Modal>

      {/* 공유방 생성 모달 */}
      <Modal
        visible={isCreateModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsCreateModalOpen(false)}
      >
        <ModalOverlay
          activeOpacity={1}
          onPress={() => setIsCreateModalOpen(false)}
        >
          <ModalContent
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            <StyledText fontSize={15} fontWeight={700} color={COLORS.text.primary} style={{ marginBottom: 12 }}>
              새 공유방 만들기
            </StyledText>
            <StyledText fontSize={13} fontWeight={400} color={COLORS.text.secondary} style={{ marginBottom: 8 }}>
              공유방 이름
            </StyledText>
            <RoomNameInput
              placeholder="공유방 이름을 입력하세요"
              value={newRoomName}
              onChangeText={setNewRoomName}
              autoFocus
            />
            <ButtonGroup>
              <ModalButton
                variant="cancel"
                onPress={() => {
                  setIsCreateModalOpen(false);
                  setNewRoomName('');
                }}
              >
                <StyledText fontSize={13} fontWeight={700} color={COLORS.text.secondary}>
                  취소
                </StyledText>
              </ModalButton>
              <ModalButton
                variant="confirm"
                onPress={handleCreateRoom}
                style={{ backgroundColor: COLORS.primary }}
              >
                <StyledText fontSize={13} fontWeight={700} color={COLORS.white}>
                  생성
                </StyledText>
              </ModalButton>
            </ButtonGroup>
          </ModalContent>
        </ModalOverlay>
      </Modal>

      {/* 초대코드로 참여하기 모달 */}
      <Modal
        visible={isJoinModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsJoinModalOpen(false)}
      >
        <ModalOverlay
          activeOpacity={1}
          onPress={() => setIsJoinModalOpen(false)}
        >
          <ModalContent
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            <StyledText fontSize={15} fontWeight={700} color={COLORS.text.primary} style={{ marginBottom: 12 }}>
              초대코드로 참여하기
            </StyledText>
            <StyledText fontSize={13} fontWeight={400} color={COLORS.text.secondary} style={{ marginBottom: 8 }}>
              초대 코드
            </StyledText>
            <RoomCodeInput
              placeholder="초대 코드를 입력하세요"
              value={joinRoomCode}
              onChangeText={(text) => setJoinRoomCode(text.toUpperCase())}
              autoCapitalize="characters"
              autoFocus
            />
            <ButtonGroup>
              <ModalButton
                variant="cancel"
                onPress={() => {
                  setIsJoinModalOpen(false);
                  setJoinRoomCode('');
                }}
              >
                <StyledText fontSize={13} fontWeight={700} color={COLORS.text.secondary}>
                  취소
                </StyledText>
              </ModalButton>
              <ModalButton
                variant="confirm"
                onPress={handleJoinRoom}
                style={{ backgroundColor: COLORS.primary }}
              >
                <StyledText fontSize={13} fontWeight={700} color={COLORS.white}>
                  참여
                </StyledText>
              </ModalButton>
            </ButtonGroup>
          </ModalContent>
        </ModalOverlay>
      </Modal>
    </>
  );
};

export default FolderList;
