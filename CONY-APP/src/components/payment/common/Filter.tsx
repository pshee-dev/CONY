import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';
import { SaleSort } from '@/types/sale/sale';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: 15,
    flex: 1,
  },
});

const getFilterButtonStyle = (isSelected: boolean) => ({
  paddingVertical: 6,
  paddingHorizontal: 12,
  borderRadius: 20,
  borderWidth: 1,
  borderColor: isSelected ? COLORS.primary : COLORS.background.lightGray,
  backgroundColor: isSelected ? COLORS.white : COLORS.background.lightGray,
});

interface FilterProps {
  selectedSort?: SaleSort;
  onSortChange?: (sort: SaleSort) => void;
  onSearch?: (query: string) => void;
}

const Filter = ({
  selectedSort: initialSort = 'EXPIRY',
  onSortChange,
  onSearch,
}: FilterProps) => {
  const [selectedSort, setSelectedSort] = useState<SaleSort>(initialSort);

  useEffect(() => {
    setSelectedSort(initialSort);
  }, [initialSort]);

  const handleSortClick = (sort: SaleSort) => {
    setSelectedSort(sort);
    onSortChange?.(sort);
  };

  return (
    <View style={styles.container}>
      <View style={styles.buttonGroup}>
        <TouchableOpacity
          style={getFilterButtonStyle(selectedSort === 'LATEST')}
          onPress={() => handleSortClick('LATEST')}
        >
          <StyledText
            fontSize={12}
            fontWeight={500}
            color={selectedSort === 'LATEST' ? COLORS.primary : COLORS.text.primary}
          >
            등록순
          </StyledText>
        </TouchableOpacity>
        <TouchableOpacity
          style={getFilterButtonStyle(selectedSort === 'EXPIRY')}
          onPress={() => handleSortClick('EXPIRY')}
        >
          <StyledText
            fontSize={12}
            fontWeight={500}
            color={selectedSort === 'EXPIRY' ? COLORS.primary : COLORS.text.primary}
          >
            기간순
          </StyledText>
        </TouchableOpacity>
        <TouchableOpacity
          style={getFilterButtonStyle(selectedSort === 'DISTANCE')}
          onPress={() => handleSortClick('DISTANCE')}
        >
          <StyledText
            fontSize={12}
            fontWeight={500}
            color={selectedSort === 'DISTANCE' ? COLORS.primary : COLORS.text.primary}
          >
            거리순
          </StyledText>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default Filter;
