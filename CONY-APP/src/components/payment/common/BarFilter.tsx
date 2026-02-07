import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';
import { CategoryResponseDto } from '@/types/gifticon/gifticon';
import { SaleCategory } from '@/types/sale/sale';

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.background.lightGray,
  },
  scrollContainer: {
    flexDirection: 'row',
    paddingHorizontal: '12%',
    gap: 20,
  },
});

const getTabButtonStyle = (isSelected: boolean) => ({
  paddingBottom: 12,
  paddingHorizontal: 4,
  borderBottomWidth: isSelected ? 3 : 0,
  borderBottomColor: isSelected ? COLORS.primary : 'transparent',
});

// 카테고리 이름을 SaleCategory enum으로 매핑 (백엔드 enum 값과 일치)
const mapCategoryNameToSaleCategory = (categoryName: string): SaleCategory | null => {
  const mapping: Record<string, SaleCategory> = {
    '카페': 'CAFE',
    '편의점': 'CONVENIENCE', // 백엔드는 CONVENIENCE 사용
    '치킨': 'CHICKEN', // 백엔드는 CHICKEN 사용
    '아이스크림/빙수': 'ICE_CREAM', // 백엔드는 ICE_CREAM 사용
  };
  const mapped = mapping[categoryName];
  console.log('[BarFilter] 카테고리 매핑:', { categoryName, mapped });
  return mapped || null;
};

interface BarFilterProps {
  categories?: CategoryResponseDto[];
  selectedCategoryId?: number | null;
  onCategoryChange?: (categoryId: number | null, saleCategory: SaleCategory | null) => void;
}

const BarFilter = ({
  categories = [],
  selectedCategoryId: initialCategoryId = null,
  onCategoryChange,
}: BarFilterProps) => {
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(initialCategoryId);

  useEffect(() => {
    setSelectedCategoryId(initialCategoryId);
  }, [initialCategoryId]);

  const handleTabClick = (categoryId: number | null) => {
    setSelectedCategoryId(categoryId);
    const category = categories.find(c => c.id === categoryId);
    const saleCategory = category ? mapCategoryNameToSaleCategory(category.name) : null;
    onCategoryChange?.(categoryId, saleCategory);
  };

  return (
    <View style={styles.container}>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContainer}
      >
        <TouchableOpacity
          style={getTabButtonStyle(selectedCategoryId === null)}
          onPress={() => handleTabClick(null)}
        >
          <StyledText fontSize={16} fontWeight={500} color={COLORS.text.primary}>
            전체보기
          </StyledText>
        </TouchableOpacity>
        {categories.map((category) => {
          return (
            <TouchableOpacity
              key={category.id}
              style={getTabButtonStyle(selectedCategoryId === category.id)}
              onPress={() => handleTabClick(selectedCategoryId === category.id ? null : category.id)}
            >
              <StyledText fontSize={16} fontWeight={500} color={COLORS.text.primary}>
                {category.name}
              </StyledText>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

export default BarFilter;
