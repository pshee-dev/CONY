import React from 'react';
import styled from 'styled-components/native';
import { COLORS } from '@/constants/colors';
import { StyledText } from '@/utils/StyledText';

const Container = styled.View`
  width: 90%;
  flex-direction: row;
  gap: 6px;
  justify-content: space-between;
`;

const Card = styled.View`
  flex: 1;
  background-color: ${COLORS.white};
  border-radius: 6px;
  overflow: hidden;
  shadow-color: #000;
  shadow-offset: 0px 1px;
  shadow-opacity: 0.08;
  shadow-radius: 2px;
  elevation: 2;
`;

const Header = styled.View`
  background-color: ${COLORS.primary};
  padding-vertical: 6px;
  padding-horizontal: 8px;
  border-top-left-radius: 6px;
  border-top-right-radius: 6px;
  align-items: center;
  justify-content: center;
`;

const Content = styled.View`
  padding-vertical: 8px;
  padding-horizontal: 8px;
  align-items: center;
  justify-content: center;
  min-height: 45px;
`;

interface CouponStatTableProps {
  myCouponCount: number;
  sharedCouponCount: number;
  soldCouponCount: number;
}

const CouponStatTable = ({ myCouponCount, sharedCouponCount, soldCouponCount }: CouponStatTableProps) => {
  const cards = [
    { title: '나의 콘', count: myCouponCount },
    { title: '공유 중', count: sharedCouponCount },
    { title: '판매 중', count: soldCouponCount },
  ];

  return (
    <Container>
      {cards.map((card, index) => (
        <Card key={index}>
          <Header>
            <StyledText fontSize={12} fontWeight={900} color={COLORS.white}>
              {card.title}
            </StyledText>
          </Header>
          <Content>
            <StyledText fontSize={15} fontWeight={800} color={COLORS.primary}>
              {card.count}개
            </StyledText>
          </Content>
        </Card>
      ))}
    </Container>
  );
};

export default CouponStatTable;
