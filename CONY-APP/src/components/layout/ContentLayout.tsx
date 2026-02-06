import React, { ReactNode } from 'react';
import { Dimensions } from 'react-native';
import styled from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from '../common/header/Header';
import Footer from '../common/footer/Footer';
import { COLORS } from '../../constants/colors';


const Container = styled(SafeAreaView)`
  flex: 1;
  width: 100%;
  background-color: '#f5f5f5';
  position: relative;
`;

const HeaderSection = styled.View`
  width: 100%;
  background-color: ${COLORS.white};
`;

const ContentSection = styled.ScrollView.attrs({
  contentContainerStyle: {
    paddingTop: '5%',
    paddingBottom: '5%',
  },
})`
  flex: 1;
`;


interface ContentLayoutProps {
  children: ReactNode;
  headerType?: 'default' | 'back';
  headerTitle?: ReactNode;
  onBack?: () => void;
  onNotificationClick?: () => void;
  onProfileClick?: () => void;
  stickyHeaderIndices?: number[];
}

const ContentLayout = ({
  children,
  headerType = 'default',
  headerTitle,
  onBack,
  onNotificationClick,
  onProfileClick,
  stickyHeaderIndices,
}: ContentLayoutProps) => {
  return (
    <Container>
      <HeaderSection>
        <Header
          type={headerType}
          title={headerTitle}
          onBack={onBack}
          onNotificationClick={onNotificationClick}
          onProfileClick={onProfileClick}
        />
      </HeaderSection>
      <ContentSection 
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={stickyHeaderIndices}
      >
        {children}
      </ContentSection>
      <Footer />
    </Container>
  );
};

export default ContentLayout;
