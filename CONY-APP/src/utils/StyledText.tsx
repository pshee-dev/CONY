import React from 'react';
import { Text, TextProps, StyleSheet } from 'react-native';

interface StyledTextProps extends TextProps {
  fontSize: number;
  fontWeight?: number;
  color?: string;
}

export const StyledText: React.FC<StyledTextProps> = ({
  fontSize,
  fontWeight,
  color,
  style,
  children,
  ...props
}) => {
  // children을 안전하게 문자열로 변환
  const safeChildren = children === null || children === undefined 
    ? '' 
    : typeof children === 'number' 
    ? String(children) 
    : children;

  return (
    <Text
      style={[
        {
          fontSize,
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
