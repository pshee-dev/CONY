export type SaleCategory =
  | 'ALL'
  | 'CAFE'
  | 'ICE_CREAM'
  | 'CHICKEN'
  | 'CONVENIENCE';
export type SaleSort = 'LATEST' | 'EXPIRY';
export type SaleStatus = 'PENDING' | 'ON_SALE' | 'SOLD_OUT' | 'CANCELLED';

export interface SaleListResponseDto {
  saleId: number;
  gifticonId: number;
  brandName: string;
  productName: string;
  salePrice: number;
  originalPrice: number;
  expiryDate: string;
  imageUrl: string;
  category: SaleCategory;
  status: SaleStatus;
  createdAt: string;
  distance?: number;
}

export interface SaleRequestDto {
  gifticonId: number;
  originalPrice: number;
  salePrice: number;
  scheduledSaleDate?: string; // ISO date string (YYYY-MM-DD)
}

export interface SaleUpdateRequestDto {
  salePrice: number;
}

export interface SaleSearchCondition {
  keyword?: string;
  category?: SaleCategory;
  brand?: string;
  sort?: SaleSort;
  latitude?: number;
  longitude?: number;
}

export interface SaleStatsDto {
  pendingCount: number; // 판매 대기 개수
  onSaleCount: number; // 판매 중 개수
  soldOutCount: number; // 판매 완료 개수
  totalCount?: number; // 전체 개수 (pendingCount + onSaleCount + soldOutCount)
}

export interface PageSaleListResponseDto {
  content: SaleListResponseDto[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
  empty: boolean;
}

export type RecommendContext = 'MARKET' | 'OWNED';

export interface RecommendRequestDto {
  context?: RecommendContext;
  limit?: number;
  lat?: number;
  lon?: number;
}

export interface RecommendGifticonSummaryDto {
  saleId?: number; // MARKET 전용, 구매 상세 이동 시 필요
  gifticonId: number;
  brandName: string;
  productName: string;
  dDay: number | null; // null일 수 있음
  originalPrice: number;
  discountRate?: number; // market만
  salePrice?: number; // market만
  imageUrl: string;
}

export interface RecommendResponseDto {
  context: RecommendContext;
  limit: number;
  items: RecommendGifticonSummaryDto[];
}
