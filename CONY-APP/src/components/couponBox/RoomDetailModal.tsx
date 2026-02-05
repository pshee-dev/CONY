import React, { useState, useEffect, useCallback } from 'react';
import { Modal, TouchableOpacity, ScrollView, Alert, Image, TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import styled from 'styled-components/native';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';
import { getRoomDetail, getRoomMembers, updateRoomName, deleteRoom, kickMember } from '@/api/room/roomApi';
import { RoomResponseDto, RoomMemberResponseDto } from '@/types/room/room';
import { Svg, Path } from 'react-native-svg';
import Clipboard from '@react-native-clipboard/clipboard';

const ModalOverlay = styled.TouchableOpacity`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
  justify-content: center;
  align-items: center;
`;

const ModalContent = styled.TouchableOpacity`
  background-color: ${COLORS.white};
  border-radius: 16px;
  width: 85%;
  max-width: 400px;
  max-height: 80%;
  shadow-color: #000;
  shadow-offset: 0px 4px;
  shadow-opacity: 0.1;
  shadow-radius: 12px;
  elevation: 5;
`;

const ModalHeader = styled.View`
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom-width: 1px;
  border-bottom-color: ${COLORS.background.lightGray};
`;

const ModalBody = styled.ScrollView`
  padding: 20px;
`;

const Section = styled.View`
  margin-bottom: 24px;
`;

const SectionTitle = styled.View`
  margin-bottom: 12px;
`;

const InviteCodeContainer = styled.View`
  background-color: ${COLORS.background.lightGray};
  border-radius: 8px;
  padding: 16px;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
`;

const InviteCodeText = styled(StyledText)`
  font-family: monospace;
  letter-spacing: 2px;
`;

const CopyButton = styled.TouchableOpacity`
  padding-vertical: 6px;
  padding-horizontal: 12px;
  background-color: ${COLORS.primary};
  border-radius: 6px;
`;

const MemberList = styled.View`
  gap: 12px;
`;

const MemberItem = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-vertical: 8px;
`;

const MemberInfoContainer = styled.View`
  flex-direction: row;
  align-items: center;
  flex: 1;
  gap: 12px;
`;

const MemberAvatar = styled.View`
  width: 40px;
  height: 40px;
  border-radius: 20px;
  background-color: ${COLORS.background.lightGray};
  justify-content: center;
  align-items: center;
`;

const MemberInfo = styled.View`
  flex: 1;
`;

const MemberRole = styled(StyledText)`
  margin-top: 4px;
`;

const DeleteMemberButton = styled.TouchableOpacity`
  padding-vertical: 4px;
  padding-horizontal: 8px;
  border-radius: 6px;
`;

const LoadingContainer = styled.View`
  padding: 40px;
  align-items: center;
`;

const ErrorContainer = styled.View`
  padding: 40px;
  align-items: center;
`;

const ActionButtons = styled.View`
  flex-direction: row;
  gap: 8px;
  margin-top: 16px;
`;

const ActionButton = styled.TouchableOpacity`
  flex: 1;
  padding-vertical: 12px;
  padding-horizontal: 16px;
  border-radius: 8px;
  align-items: center;
  justify-content: center;
`;

const DeleteButton = styled(ActionButton)`
  background-color: #FF3B30;
`;

const NameInput = styled.TextInput`
  border-width: 1px;
  border-color: ${COLORS.background.lightGray};
  border-radius: 8px;
  padding: 12px;
  font-size: 16px;
  font-weight: 600;
  color: ${COLORS.text.primary};
  background-color: ${COLORS.white};
`;

const NameEditButtons = styled.View`
  flex-direction: row;
  gap: 8px;
  margin-top: 8px;
`;

const SaveButton = styled.TouchableOpacity`
  flex: 1;
  padding-vertical: 8px;
  padding-horizontal: 16px;
  border-radius: 8px;
  background-color: ${COLORS.primary};
  align-items: center;
  justify-content: center;
`;

const CancelButton = styled.TouchableOpacity`
  flex: 1;
  padding-vertical: 8px;
  padding-horizontal: 16px;
  border-radius: 8px;
  background-color: ${COLORS.background.lightGray};
  align-items: center;
  justify-content: center;
`;

const CloseIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={COLORS.text.primary} strokeWidth={2}>
    <Path d="M18 6L6 18M6 6l12 12" />
  </Svg>
);

const DeleteIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={COLORS.text.primary} strokeWidth={2}>
    <Path d="M18 6L6 18M6 6l12 12" />
  </Svg>
);

interface RoomDetailModalProps {
  visible: boolean;
  roomId: number | null;
  onClose: () => void;
  onRoomUpdated?: () => void; // 방 정보가 업데이트되면 호출
  onRoomDeleted?: () => void; // 방이 삭제되면 호출
}

const RoomDetailModal = ({ visible, roomId, onClose, onRoomUpdated, onRoomDeleted }: RoomDetailModalProps) => {
  const [roomDetail, setRoomDetail] = useState<RoomResponseDto | null>(null);
  const [members, setMembers] = useState<RoomMemberResponseDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');

  const fetchRoomDetail = useCallback(async () => {
    if (!roomId) return;

    try {
      setLoading(true);
      setError(null);
      const [detail, memberList] = await Promise.all([
        getRoomDetail(roomId),
        getRoomMembers(roomId),
      ]);
      console.log('[RoomDetailModal] 받은 방 상세 정보:', JSON.stringify(detail, null, 2));
      console.log('[RoomDetailModal] detail.owner:', detail.owner);
      console.log('[RoomDetailModal] detail.owner 타입:', typeof detail.owner);
      console.log('[RoomDetailModal] detail 전체 키:', Object.keys(detail || {}));
      setRoomDetail(detail);
      setMembers(memberList);
    } catch (err: any) {
      console.error('Room 상세 정보 조회 실패:', err);
      setError(err?.message || 'Room 정보를 불러올 수 없습니다.');
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    if (visible && roomId) {
      fetchRoomDetail();
    } else {
      setRoomDetail(null);
      setMembers([]);
      setError(null);
      setIsEditingName(false);
      setEditedName('');
    }
  }, [visible, roomId, fetchRoomDetail]);

  // 모달이 보일 때마다 데이터 새로고침 (삭제/수정 후 자동 리로드)
  useFocusEffect(
    useCallback(() => {
      if (visible && roomId) {
        fetchRoomDetail();
      }
    }, [visible, roomId, fetchRoomDetail])
  );

  const handleCopyInviteCode = () => {
    if (!roomDetail?.roomCode) {
      Alert.alert('알림', '초대 코드가 없습니다.');
      return;
    }

    try {
      Clipboard.setString(roomDetail.roomCode);
      Alert.alert('복사 완료', '초대 코드가 클립보드에 복사되었습니다.');
    } catch (error) {
      console.error('클립보드 복사 실패:', error);
      Alert.alert('오류', '초대 코드 복사에 실패했습니다.');
    }
  };

  const handleEditName = () => {
    if (!roomDetail) return;
    setEditedName(roomDetail.name);
    setIsEditingName(true);
  };

  const handleSaveName = async () => {
    if (!roomId || !editedName.trim()) {
      Alert.alert('알림', '방 이름을 입력해주세요.');
      return;
    }

    try {
      await updateRoomName(roomId, editedName.trim());
      setIsEditingName(false);
      // 방 정보 다시 불러오기
      await fetchRoomDetail();
      onRoomUpdated?.(); // 부모 컴포넌트에 알림
      Alert.alert('완료', '방 이름이 변경되었습니다.');
    } catch (err: any) {
      console.error('방 이름 수정 실패:', err);
      Alert.alert('오류', err?.message || '방 이름 수정에 실패했습니다.');
    }
  };

  const handleCancelEdit = () => {
    setIsEditingName(false);
    setEditedName('');
  };

  const handleDeleteRoom = () => {
    if (!roomId) return;

    Alert.alert(
      '공유방 삭제',
      '정말 이 공유방을 삭제하시겠습니까?\n삭제된 공유방은 복구할 수 없습니다.',
      [
        {
          text: '취소',
          style: 'cancel',
        },
        {
          text: '삭제',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteRoom(roomId);
              Alert.alert('완료', '공유방이 삭제되었습니다.', [
                {
                  text: '확인',
                  onPress: () => {
                    onRoomDeleted?.(); // 부모 컴포넌트에 알림
                    onClose();
                  },
                },
              ]);
            } catch (err: any) {
              console.error('공유방 삭제 실패:', err);
              Alert.alert('오류', err?.message || '공유방 삭제에 실패했습니다.');
            }
          },
        },
      ]
    );
  };

  const handleKickMember = (member: RoomMemberResponseDto) => {
    if (!roomId) return;

    Alert.alert(
      '멤버 삭제',
      `정말 ${member.name}님을 공유방에서 삭제하시겠습니까?`,
      [
        {
          text: '취소',
          style: 'cancel',
        },
        {
          text: '삭제',
          style: 'destructive',
          onPress: async () => {
            try {
              await kickMember(roomId, member.memberId);
              // 멤버 목록 다시 불러오기
              await fetchRoomDetail();
              onRoomUpdated?.(); // 부모 컴포넌트에 알림
              Alert.alert('완료', '멤버가 삭제 되었습니다.');
            } catch (err: any) {
              console.error('멤버 삭제 실패:', err);
              Alert.alert('오류', err?.message || '멤버 삭제에 실패했습니다.');
            }
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <ModalOverlay
        activeOpacity={1}
        onPress={onClose}
      >
        <ModalContent
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
        >
          <ModalHeader>
            <StyledText fontSize={18} fontWeight={700} color={COLORS.text.primary}>
              공유방 정보
            </StyledText>
            <TouchableOpacity onPress={onClose}>
              <CloseIcon />
            </TouchableOpacity>
          </ModalHeader>

          <ModalBody>
            {loading && (
              <LoadingContainer>
                <StyledText fontSize={14} fontWeight={400} color={COLORS.text.secondary}>
                  로딩 중...
                </StyledText>
              </LoadingContainer>
            )}

            {error && (
              <ErrorContainer>
                <StyledText fontSize={14} fontWeight={400} color={COLORS.text.error}>
                  {error}
                </StyledText>
              </ErrorContainer>
            )}

            {roomDetail && !loading && !error && (
              <>
                {/* 방 이름 섹션 (방장만 수정 가능) */}
                {roomDetail.owner && (
                  <Section>
                    <SectionTitle>
                      <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary}>
                        방 이름
                      </StyledText>
                    </SectionTitle>
                    {isEditingName ? (
                      <>
                        <NameInput
                          value={editedName}
                          onChangeText={setEditedName}
                          placeholder="방 이름을 입력하세요"
                          autoFocus
                        />
                        <NameEditButtons>
                          <CancelButton onPress={handleCancelEdit}>
                            <StyledText fontSize={12} fontWeight={600} color={COLORS.text.primary}>
                              취소
                            </StyledText>
                          </CancelButton>
                          <SaveButton onPress={handleSaveName}>
                            <StyledText fontSize={12} fontWeight={600} color={COLORS.white}>
                              저장
                            </StyledText>
                          </SaveButton>
                        </NameEditButtons>
                      </>
                    ) : (
                      <InviteCodeContainer>
                        <StyledText fontSize={16} fontWeight={700} color={COLORS.text.primary}>
                          {roomDetail.name}
                        </StyledText>
                        <CopyButton onPress={handleEditName}>
                          <StyledText fontSize={12} fontWeight={600} color={COLORS.white}>
                            수정
                          </StyledText>
                        </CopyButton>
                      </InviteCodeContainer>
                    )}
                  </Section>
                )}

                {/* 초대 코드 섹션 */}
                <Section>
                  <SectionTitle>
                    <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary}>
                      초대 코드
                    </StyledText>
                  </SectionTitle>
                  <InviteCodeContainer>
                    <InviteCodeText fontSize={16} fontWeight={700} color={COLORS.text.primary}>
                      {roomDetail.roomCode || '코드 없음'}
                    </InviteCodeText>
                    {roomDetail.roomCode && (
                      <CopyButton onPress={handleCopyInviteCode}>
                        <StyledText fontSize={12} fontWeight={600} color={COLORS.white}>
                          복사
                        </StyledText>
                      </CopyButton>
                    )}
                  </InviteCodeContainer>
                </Section>

                {/* 멤버 정보 섹션 */}
                <Section>
                  <SectionTitle>
                    <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary}>
                      멤버 ({members.length}명)
                    </StyledText>
                  </SectionTitle>
                  <MemberList>
                    {members.length > 0 ? (
                      members.map((member) => (
                        <MemberItem key={member.memberId}>
                          <MemberInfoContainer>
                            <MemberAvatar>
                              {member.profileImageUrl ? (
                                <Image
                                  source={{ uri: member.profileImageUrl }}
                                  style={{ width: 40, height: 40, borderRadius: 20 }}
                                />
                              ) : (
                                <StyledText fontSize={14} fontWeight={600} color={COLORS.text.secondary}>
                                  {member.name.charAt(0).toUpperCase()}
                                </StyledText>
                              )}
                            </MemberAvatar>
                            <MemberInfo>
                              <StyledText fontSize={12} fontWeight={600} color={COLORS.text.primary}>
                                {member.name}
                              </StyledText>
                              <MemberRole fontSize={11} fontWeight={400} color={COLORS.text.secondary}>
                                {member.role === 'OWNER' ? '방장' : '멤버'}
                              </MemberRole>
                            </MemberInfo>
                          </MemberInfoContainer>
                          {/* 방장만 보이고, 방장 자신은 삭제 불가 */}
                          {roomDetail.owner && member.role !== 'OWNER' && (
                            <DeleteMemberButton
                              onPress={() => handleKickMember(member)}
                            >
                              <DeleteIcon />
                            </DeleteMemberButton>
                          )}
                        </MemberItem>
                      ))
                    ) : (
                      <MemberItem>
                        <StyledText fontSize={12} fontWeight={400} color={COLORS.text.secondary}>
                          멤버가 없습니다
                        </StyledText>
                      </MemberItem>
                    )}
                  </MemberList>
                </Section>

                {/* 방장만 보이는 액션 버튼 */}
                {roomDetail.owner && (
                  <Section>
                    <ActionButtons>
                      <DeleteButton onPress={handleDeleteRoom}>
                        <StyledText fontSize={14} fontWeight={600} color={COLORS.white}>
                          공유방 삭제
                        </StyledText>
                      </DeleteButton>
                    </ActionButtons>
                  </Section>
                )}
              </>
            )}
          </ModalBody>
        </ModalContent>
      </ModalOverlay>
    </Modal>
  );
};

export default RoomDetailModal;
