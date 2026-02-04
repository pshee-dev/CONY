import React from 'react';
import { TouchableOpacity } from 'react-native';
import styled from 'styled-components/native';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';

const Container = styled.View`
  width: 90%;
  background-color: ${COLORS.white};
  padding: 16px;
  margin: 10px;
  padding-top: 20px;
  padding-bottom: 20px;
`;

const TitleSection = styled.View`
  margin-bottom: 12px;
`;

const SearchListContainer = styled.View`
  gap: 8px;
`;

const SearchItem = styled.TouchableOpacity`
  padding-vertical: 10px;
  padding-horizontal: 4px;
`;

const EmptyText = styled.View`
  padding-vertical: 8px;
`;

interface RecentSearchProps {
  visible: boolean;
  searches?: string[];
  onSearchClick?: (searchTerm: string) => void;
  onClose?: () => void;
}

const RecentSearch = ({
  visible,
  searches = [],
  onSearchClick,
  onClose,
}: RecentSearchProps) => {
  if (!visible) {
    return null;
  }

  return (
    <Container>
      <TitleSection>
        <StyledText fontSize={14} fontWeight={600} color={COLORS.text.primary}>
          최근 검색어
        </StyledText>
      </TitleSection>
      <SearchListContainer>
        {searches.length === 0 ? (
          <EmptyText>
            <StyledText fontSize={13} fontWeight={400} color={COLORS.text.secondary}>
              최근 검색어가 없습니다.
            </StyledText>
          </EmptyText>
        ) : (
          searches.map((search, index) => (
            <SearchItem
              key={index}
              onPress={() => {
                onSearchClick?.(search);
                onClose?.();
              }}
            >
              <StyledText fontSize={13} fontWeight={400} color={COLORS.text.primary}>
                {search}
              </StyledText>
            </SearchItem>
          ))
        )}
      </SearchListContainer>
    </Container>
  );
};

export default RecentSearch;
