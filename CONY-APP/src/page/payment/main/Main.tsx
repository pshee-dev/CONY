import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import styled from 'styled-components/native';
import { GestureHandlerRootView, PanGestureHandler, State } from 'react-native-gesture-handler';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Geolocation from '@react-native-community/geolocation';
import ContentLayout from '@/components/layout/ContentLayout';
import SideMenu from '@/components/common/sideMenu/SideMenu';
import BarFilter from '@/components/payment/common/BarFilter';
import Filter from '@/components/payment/common/Filter';
import CouponList from '@/components/common/card/CouponList';
import SearchBar from '@/components/payment/common/SearchBar';
import BrandFilterBar from '@/components/payment/common/BrandFilterBar';
import CommonCouponCard from '@/components/common/card/CommonCouponCard';
import RecentSearch from '@/components/common/RecentSearch';
import EmptyState from '@/components/sale/EmptyState';
import { getSalesOnSale, getRecommendations } from '@/api/sale/saleApi';
import { getCategories } from '@/api/gifticon/gifticonApi';
import { SaleListResponseDto, RecommendGifticonSummaryDto, SaleCategory, SaleSort } from '@/types/sale/sale';
import { GifticonListResponseDto, CategoryResponseDto } from '@/types/gifticon/gifticon';
import { COLORS } from '@/constants/colors';

const RECENT_SEARCHES_KEY = 'recentSearches_payment';
const MAX_RECENT_SEARCHES = 10;

const screenWidth = Dimensions.get('window').width;
const cardWidth = (screenWidth - 60) / 2; // 화면 너비에서 패딩과 gap 제외 후 2로 나눔
const SWIPE_AREA_WIDTH = screenWidth * 0.1; // 좌측 10% 영역

const SearchBarContainer = styled.View`
  padding-top: 10%;
  padding-bottom: 0px;
  width: 100%;
`;

const StickyRecentSearch = styled.View`
  position: absolute;
  border-radius: 20px;
  top: 120px;
  left: 0;
  right: 0;
  z-index: 1000;
  background-color: ${COLORS.white};
  margin: 20px;
`;

const ContentContainer = styled.View`
  padding-top: 20px;
  padding-bottom: 20px;
  gap: 20px;
`;

const CouponContainer = styled.View`
  flex-direction: row;
  justify-content: center;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 20px;
  padding-left: 20px;
  padding-right: 20px;
`;

const CouponWrapper = styled.View`
  width: ${cardWidth}px;
  align-items: center;
`;

const Main = () => {
  const navigation = useNavigation();
  const [coupons, setCoupons] = useState<SaleListResponseDto[]>([]);
  const [recommendedCoupons, setRecommendedCoupons] = useState<GifticonListResponseDto[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [allBrands, setAllBrands] = useState<string[]>([]); // 모든 브랜드 목록 (필터링 전)
  const [categories, setCategories] = useState<CategoryResponseDto[]>([]);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<SaleCategory | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [selectedSort, setSelectedSort] = useState<SaleSort>('EXPIRY');
  const [menuVisible, setMenuVisible] = useState(false);
  const [gestureStartX, setGestureStartX] = useState<number | null>(null);
  const [isGestureEnabled, setIsGestureEnabled] = useState(false);
  const panGestureRef = useRef(null);

  // 최근 검색어 불러오기
  useEffect(() => {
    const loadRecentSearches = async () => {
      try {
        const stored = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
        if (stored) {
          const searches = JSON.parse(stored);
          setRecentSearches(Array.isArray(searches) ? searches : []);
        }
      } catch (err) {
        console.error('최근 검색어 불러오기 실패:', err);
      }
    };
    loadRecentSearches();
  }, []);

  // 최근 검색어 저장
  const saveRecentSearch = async (keyword: string) => {
    if (!keyword || keyword.trim() === '') return;
    
    try {
      const trimmedKeyword = keyword.trim();
      // 중복 제거 및 최신순으로 정렬
      const updatedSearches = [
        trimmedKeyword,
        ...recentSearches.filter(search => search !== trimmedKeyword)
      ].slice(0, MAX_RECENT_SEARCHES);
      
      await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updatedSearches));
      setRecentSearches(updatedSearches);
    } catch (err) {
      console.error('최근 검색어 저장 실패:', err);
    }
  };

  // 카테고리 목록 조회
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        console.log('[Main] 카테고리 목록 조회 시작');
        const categoryList = await getCategories();
        console.log('[Main] 카테고리 목록 조회 성공:', categoryList.length, '개');
        setCategories(categoryList);
      } catch (err) {
        console.error('[Main] 카테고리 목록 조회 실패:', err);
      }
    };
    fetchCategories();
  }, []);

  // 브랜드 목록 초기 로드 (필터링 전 모든 판매글에서 추출)
  useEffect(() => {
    const fetchAllBrands = async () => {
      try {
        setLoading(true);
        // 필터링 없이 모든 판매글 조회하여 브랜드 목록 추출
        const response = await getSalesOnSale({}, { page: 0, size: 1000 });
        const uniqueBrands = Array.from(new Set(response.content.map(c => c.brandName).filter(Boolean)));
        console.log('[Main] 전체 브랜드 목록:', uniqueBrands.length, '개');
        setAllBrands(uniqueBrands);
        setBrands(uniqueBrands); // 초기에는 전체 브랜드 표시
      } catch (err) {
        console.error('[Main] 브랜드 목록 조회 실패:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAllBrands();
  }, []);

  // 추천 쿠폰 조회
  useEffect(() => {
    const fetchRecommended = async () => {
      try {
        // 현재 위치 가져오기
        const getCurrentPosition = (): Promise<{ lat: number; lon: number }> => {
          return new Promise((resolve, reject) => {
            Geolocation.getCurrentPosition(
              (position) => {
                resolve({
                  lat: position.coords.latitude,
                  lon: position.coords.longitude,
                });
              },
              (error) => {
                console.warn('위치 정보 가져오기 실패:', error);
                // 위치 정보 실패 시 위/경도 없이 요청
                resolve({ lat: 0, lon: 0 });
              },
              {
                enableHighAccuracy: false,
                timeout: 10000,
                maximumAge: 300000, // 5분 캐시 허용
              }
            );
          });
        };

        const position = await getCurrentPosition();
        
        const response = await getRecommendations({
          context: 'MARKET',
          limit: 10,
          lat: position.lat !== 0 ? position.lat : undefined,
          lon: position.lon !== 0 ? position.lon : undefined,
        });
        // RecommendGifticonSummaryDto를 GifticonListResponseDto 형식으로 변환
        const converted: GifticonListResponseDto[] = response.items.map(item => ({
          gifticonId: item.gifticonId,
          brandName: item.brandName,
          productName: item.productName,
          barcodeNumber: '',
          expiryDate: '', // 추천 API에는 expiryDate가 없으므로 빈 문자열
          status: 'NOT_USED' as const,
          imageUrl: item.imageUrl,
          originalPrice: item.originalPrice,
        }));
        setRecommendedCoupons(converted);
      } catch (err) {
        console.error('추천 쿠폰 조회 실패:', err);
      }
    };
    fetchRecommended();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // 현재 위치 가져오기
        const getCurrentPosition = (): Promise<{ lat: number; lon: number }> => {
          return new Promise((resolve) => {
            Geolocation.getCurrentPosition(
              (position) => {
                resolve({
                  lat: position.coords.latitude,
                  lon: position.coords.longitude,
                });
              },
              (error) => {
                console.warn('위치 정보 가져오기 실패:', error);
                resolve({ lat: 0, lon: 0 });
              },
              {
                enableHighAccuracy: false,
                timeout: 10000,
                maximumAge: 300000,
              }
            );
          });
        };

        const position = await getCurrentPosition();
        
        // 거리순 정렬일 때는 위치 정보가 필수
        const hasValidPosition = position.lat !== 0 && position.lon !== 0;
        const needsPosition = selectedSort === 'DISTANCE';
        
        if (needsPosition && !hasValidPosition) {
          console.warn('[Main] 거리순 정렬을 위해 위치 정보가 필요하지만 위치 정보를 가져올 수 없습니다.');
        }
        
        const condition = {
          keyword: searchKeyword || undefined,
          category: selectedCategory || undefined,
          brand: selectedBrand || undefined,
          sort: selectedSort,
          latitude: hasValidPosition ? position.lat : undefined,
          longitude: hasValidPosition ? position.lon : undefined,
        };
        
        console.log('[Main] 판매 목록 조회 조건:', {
          keyword: condition.keyword,
          category: condition.category,
          brand: condition.brand,
          sort: condition.sort,
          latitude: condition.latitude,
          longitude: condition.longitude,
          hasValidPosition,
          needsPosition,
        });
        
        const response = await getSalesOnSale(condition, { page: 0, size: 100 });
        console.log('[Main] 판매 목록 조회 결과:', response.content.length, '개');
        setCoupons(response.content);
        // 브랜드 목록은 초기 로드 시 한 번만 설정하므로 여기서는 업데이트하지 않음
        // 대신 필터링된 결과에 맞는 브랜드만 표시하려면 아래 주석 해제
        // const filteredBrands = Array.from(new Set(response.content.map(c => c.brandName).filter(Boolean)));
        // setBrands(filteredBrands.length > 0 ? filteredBrands : allBrands);
      } catch (err) {
        console.error('판매 중인 기프티콘 목록 조회 실패:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [searchKeyword, selectedCategory, selectedBrand, selectedSort]);

  const handleGestureEvent = (event: any) => {
    // 제스처가 활성화된 경우에만 처리
    if (!isGestureEnabled) return;
    
    const { translationX } = event.nativeEvent;
    // 좌측에서 우측으로 스와이프 (translationX > 0)
    if (translationX > 50 && !menuVisible) {
      setMenuVisible(true);
    }
  };

  const handleGestureStateChange = (event: any) => {
    const { state, translationX, x, absoluteX } = event.nativeEvent;
    
    if (state === State.BEGAN) {
      // 제스처 시작 위치 확인 (좌측 10% 영역인지 체크)
      const startX = absoluteX !== undefined ? absoluteX : x;
      setGestureStartX(startX);
      
      // 좌측 10% 영역에서 시작한 경우에만 제스처 활성화
      if (startX !== undefined && startX <= SWIPE_AREA_WIDTH) {
        setIsGestureEnabled(true);
        console.log('[PaymentMain] 좌측 10% 영역에서 제스처 시작:', startX);
      } else {
        setIsGestureEnabled(false);
      }
    } else if (state === State.END || state === State.CANCELLED || state === State.FAILED) {
      // 제스처가 활성화된 경우에만 메뉴 열기/닫기 처리
      if (isGestureEnabled) {
        if (state === State.END) {
          // 스와이프 거리가 충분하면 메뉴 열기/닫기
          if (translationX > 100 && !menuVisible) {
            setMenuVisible(true);
          } else if (translationX < -100 && menuVisible) {
            setMenuVisible(false);
          }
        }
      }
      
      // 제스처 종료 시 상태 초기화
      setGestureStartX(null);
      setIsGestureEnabled(false);
    }
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PanGestureHandler
        ref={panGestureRef}
        onGestureEvent={handleGestureEvent}
        onHandlerStateChange={handleGestureStateChange}
        activeOffsetX={10}
        failOffsetY={[-10, 10]}
      >
        <View style={{ flex: 1 }}>
          <ContentLayout headerTitle="쿠폰 구매">
      <SearchBarContainer>
        <SearchBar 
          value={searchKeyword}
          onChange={(text) => {
            setSearchKeyword(text);
            // 검색어를 입력하면 최근 검색어가 사라짐
          }}
          onSearch={(query) => {
            if (query && query.trim()) {
              setSearchKeyword(query.trim());
              saveRecentSearch(query.trim());
            }
            setIsSearchFocused(false);
          }}
          onFocusChange={setIsSearchFocused} 
        />
      </SearchBarContainer>
      {isSearchFocused && !searchKeyword && (
        <StickyRecentSearch>
          <RecentSearch
            visible={isSearchFocused && !searchKeyword}
            searches={recentSearches}
            onSearchClick={(term) => {
              if (term && term.trim()) {
                setSearchKeyword(term.trim());
                saveRecentSearch(term.trim());
              }
              setIsSearchFocused(false);
            }}
            onClose={() => setIsSearchFocused(false)}
          />
        </StickyRecentSearch>
      )}
      <ContentContainer>
        {recommendedCoupons.length > 0 && (
          <CouponList
            coupons={recommendedCoupons}
            title="추천 쿠폰"
            onMoreClick={() => {
              // 더보기 클릭 시 추천 쿠폰 전체 목록으로 이동하거나 검색어 초기화
              setSearchKeyword('');
            }}
          />
        )}
        <BarFilter 
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onCategoryChange={(categoryId, saleCategory) => {
            setSelectedCategoryId(categoryId);
            setSelectedCategory(saleCategory);
          }}
        />
        <BrandFilterBar 
          brands={allBrands.length > 0 ? allBrands : brands}
          selectedBrand={selectedBrand}
          onBrandChange={setSelectedBrand}
        />
        <Filter 
          selectedSort={selectedSort}
          onSortChange={setSelectedSort}
        />
        {loading ? (
          <EmptyState message="로딩 중..." />
        ) : coupons.length === 0 ? (
          <EmptyState message="판매 중인 기프티콘이 없습니다." />
        ) : (
          <CouponContainer>
            {coupons.map((sale) => (
              <CouponWrapper key={sale.saleId}>
                <CommonCouponCard
                  coupon={{
                    gifticonId: sale.gifticonId,
                    brandName: sale.brandName,
                    productName: sale.productName,
                    barcodeNumber: '',
                    expiryDate: sale.expiryDate,
                    status: 'NOT_USED' as const,
                    imageUrl: sale.imageUrl,
                    originalPrice: sale.salePrice, // 할인가(판매가)를 coupon.originalPrice에 전달
                  }}
                  discountRate={sale.originalPrice > 0 ? Math.round((1 - sale.salePrice / sale.originalPrice) * 100) : 0}
                  originalPrice={sale.originalPrice} // 원가를 originalPrice prop으로 전달
                  handleCardClickProps={() => {
                    (navigation as any).navigate('PaymentDetail', { 
                      coupon: {
                        ...sale,
                        gifticonType: 'PRODUCT' as const,
                        originalPrice: sale.originalPrice,
                      }
                    });
                  }}
                />
              </CouponWrapper>
            ))}
          </CouponContainer>
        )}
      </ContentContainer>
    </ContentLayout>
    <SideMenu visible={menuVisible} onClose={() => setMenuVisible(false)} />
        </View>
      </PanGestureHandler>
    </GestureHandlerRootView>
  );
};

export default Main;
