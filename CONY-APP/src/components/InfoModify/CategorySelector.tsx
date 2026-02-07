import React, { useState } from 'react';
import { Modal, ScrollView } from 'react-native';
import styled from 'styled-components/native';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';
import { CategoryResponseDto } from '@/types/gifticon/gifticon';
import { Svg, Path, Polyline } from 'react-native-svg';

const Container = styled.View`
  position: relative;
  width: 100%;
`;

const SelectorButton = styled.TouchableOpacity`
  width: 100%;
  flex-direction: row;
  align-items: center;
  gap: 12px;
  padding-vertical: 12px;
  padding-horizontal: 16px;
  background-color: ${COLORS.white};
  border-width: 1px;
  border-color: ${COLORS.background.lightGray};
  border-radius: 8px;
`;

const TextContainer = styled.View`
  flex: 1;
  align-items: flex-start;
`;

const ChevronIcon = styled.View`
  width: 16px;
  height: 16px;
  align-items: center;
  justify-content: center;
`;

const ModalOverlay = styled.TouchableOpacity`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
  justify-content: center;
  align-items: center;
`;

const DropdownMenu = styled.View`
  background-color: ${COLORS.white};
  border-width: 1px;
  border-color: ${COLORS.background.lightGray};
  border-radius: 12px;
  max-height: 400px;
  width: 80%;
  shadow-color: #000;
  shadow-offset: 0px 4px;
  shadow-opacity: 0.1;
  shadow-radius: 12px;
  elevation: 5;
  overflow: hidden;
`;

const DropdownItem = styled.TouchableOpacity<{ hasBorder?: boolean; isSelected?: boolean; isFirst?: boolean; isLast?: boolean }>`
  width: 100%;
  flex-direction: row;
  align-items: center;
  gap: 12px;
  padding-vertical: 12px;
  padding-horizontal: 16px;
  background-color: ${(props) => props.isSelected ? COLORS.background.lightGray : COLORS.white};
  ${(props) => props.hasBorder && `
    border-top-width: 1px;
    border-top-color: ${COLORS.background.lightGray};
  `}
  ${(props) => props.isFirst && `
    border-top-left-radius: 12px;
    border-top-right-radius: 12px;
  `}
  ${(props) => props.isLast && `
    border-bottom-left-radius: 12px;
    border-bottom-right-radius: 12px;
  `}
`;

const CategoryIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 7C3 5.89543 3.89543 5 5 5H9.58579C9.851 5 10.1054 5.10536 10.2929 5.29289L12.7071 7.70711C12.8946 7.89464 13.149 8 13.4142 8H19C20.1046 8 21 8.89543 21 10V17C21 18.1046 20.1046 19 19 19H5C3.89543 19 3 18.1046 3 17V7Z"
      fill={COLORS.primary}
    />
  </Svg>
);

const ChevronDown = ({ isOpen }: { isOpen: boolean }) => (
  <Svg
    width={16}
    height={16}
    viewBox="0 0 24 24"
    fill="none"
    stroke={COLORS.text.secondary}
    strokeWidth={2}
    style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}
  >
    <Polyline points="6 9 12 15 18 9" />
  </Svg>
);

interface CategorySelectorProps {
  categories: CategoryResponseDto[];
  selectedCategoryName?: string;
  onSelect?: (categoryName: string) => void;
  placeholder?: string;
}

const CategorySelector = ({
  categories,
  selectedCategoryName,
  onSelect,
  placeholder = '카테고리를 선택하세요',
}: CategorySelectorProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const displayText = selectedCategoryName || placeholder;

  const handleSelect = (categoryName: string) => {
    onSelect?.(categoryName);
    setIsOpen(false);
  };

  return (
    <Container>
      <SelectorButton onPress={() => setIsOpen(true)}>
        <TextContainer>
          <StyledText fontSize={14} fontWeight={400} color={selectedCategoryName ? COLORS.text.primary : COLORS.text.secondary}>
            {displayText}
          </StyledText>
        </TextContainer>
        <ChevronIcon>
          <ChevronDown isOpen={isOpen} />
        </ChevronIcon>
      </SelectorButton>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <ModalOverlay
          activeOpacity={1}
          onPress={() => setIsOpen(false)}
        >
          <DropdownMenu>
            <ScrollView>
              {categories.map((category, index) => (
                <DropdownItem
                  key={category.id}
                  hasBorder={index > 0}
                  isSelected={selectedCategoryName === category.name}
                  isFirst={index === 0}
                  isLast={index === categories.length - 1}
                  onPress={() => handleSelect(category.name)}
                >
                  <TextContainer>
                    <StyledText 
                      fontSize={14} 
                      fontWeight={selectedCategoryName === category.name ? 600 : 400} 
                      color={selectedCategoryName === category.name ? COLORS.primary : COLORS.text.primary}
                    >
                      {category.name}
                    </StyledText>
                  </TextContainer>
                </DropdownItem>
              ))}
            </ScrollView>
          </DropdownMenu>
        </ModalOverlay>
      </Modal>
    </Container>
  );
};

export default CategorySelector;
