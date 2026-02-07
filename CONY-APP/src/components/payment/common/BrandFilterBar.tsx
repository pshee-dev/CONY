import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import BrandButton from './atomic/BrandButton';
import { getBrandImage } from '@/utils/brandImageMapper';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
  },
  buttonContainer: {
    flexDirection: 'row',
  },
});

interface BrandFilterBarProps {
  brands: string[];
  selectedBrand?: string | null;
  onBrandChange?: (brand: string | null) => void;
}

const BrandFilterBar = ({ brands, selectedBrand: initialBrand = null, onBrandChange }: BrandFilterBarProps) => {
  const [selectedBrand, setSelectedBrand] = useState<string | null>(initialBrand);

  React.useEffect(() => {
    setSelectedBrand(initialBrand);
  }, [initialBrand]);

  const selectButton = (brand: string) => {
    const newBrand = selectedBrand === brand ? null : brand;
    setSelectedBrand(newBrand);
    onBrandChange?.(newBrand);
  };

  return (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false} 
      style={styles.container}
      contentContainerStyle={{ gap: 12, paddingRight: 40 }}
    >
      {brands.map((brand) => (
        <View key={brand} style={styles.buttonContainer}>
          <BrandButton
            label={brand}
            iconSrc={getBrandImage(brand)}
            isSelected={selectedBrand === brand}
            onPress={() => selectButton(brand)}
          />
        </View>
      ))}
    </ScrollView>
  );
};

export default BrandFilterBar;
