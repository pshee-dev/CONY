export interface RoomCreateRequestDto {
  name: string;
}

export interface RoomResponseDto {
  roomId: number;
  name: string;
  memberCount: number;
  thumbnailUrls: string[];
  roomCode?: string; // 초대 코드
  owner?: boolean; // 현재 사용자가 방장인지 여부
}

export interface RoomMemberDto {
  userId: number;
  userName: string;
  role: 'OWNER' | 'MEMBER';
  profileImageUrl?: string;
}

export interface RoomMemberResponseDto {
  memberId: number;
  userId: number;
  name: string;
  profileImageUrl: string | null;
  role: 'OWNER' | 'MEMBER';
}

export type GifticonSearchStatus = 'ALL' | 'AVAILABLE' | 'USED';

export interface GifticonRoomResponseDto {
  gifticonId: number;
  brandName: string;
  productName: string;
  imageUrl: string;
  expiryDate: string;
  dDay: string;
  status: 'NOT_USED' | 'IN_USE' | 'USED';
  originalPrice?: number; // 원가 (공유방 조회 시 포함, nullable)
  barcodeNumber: string;
  isOwner: boolean;
  roomId?: number;
  roomName?: string;
}

export interface PageGifticonRoomResponseDto {
  content: GifticonRoomResponseDto[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
  empty: boolean;
}
