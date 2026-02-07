import React from 'react';
import { Text, TextProps, StyleSheet, Platform } from 'react-native';

interface StyledTextProps extends TextProps {
  fontSize: number;
  fontWeight?: number;
  color?: string;
}

// Pretendard 폰트 패밀리 매핑
const getFontFamily = (fontWeight?: number): string => {
  if (Platform.OS === 'android') {
    // Android에서 Pretendard 폰트 사용
    if (!fontWeight || fontWeight === 400) {
      return 'Pretendard-Regular';
    } else if (fontWeight === 500) {
      return 'Pretendard-Medium';
    } else if (fontWeight === 600) {
      return 'Pretendard-SemiBold';
    } else if (fontWeight === 700) {
      return 'Pretendard-Bold';
    } else if (fontWeight === 800 || fontWeight === 900) {
      return 'Pretendard-ExtraBold';
    } else {
      return 'Pretendard-Regular';
    }
  }
  // iOS는 시스템 폰트 사용 (필요시 Pretendard 추가 가능)
  return 'Pretendard';
};

export const StyledText: React.FC<StyledTextProps> = ({
  fontSize,
  fontWeight,
  color,
  style,
  children,
  ...props
}) => {
  // children을 안전하게 문자열로 변환
  let safeChildren: React.ReactNode = children;
  
  if (children === null || children === undefined) {
    // null이나 undefined는 렌더링하지 않음
    return null;
  }
  
  if (typeof children === 'number') {
    safeChildren = String(children);
  } else if (typeof children === 'string') {
    // 빈 문자열도 렌더링하지 않음
    if (children.trim() === '') {
      return null;
    }
    safeChildren = children;
  } else if (typeof children === 'boolean') {
    // boolean은 렌더링하지 않음
    return null;
  }

  return (
    <Text
      style={[
        {
          fontSize,
          fontFamily: getFontFamily(fontWeight),
          ...(fontWeight !== undefined && { fontWeight: fontWeight.toString() as any }),
          color: color || '#000000',
        },
        style,
      ]}
      {...props}
    >
      {safeChildren}
    </Text>
  );
};
