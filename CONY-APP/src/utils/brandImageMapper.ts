// 브랜드 이름과 이미지 파일 매핑
// 주의: SVG 파일은 React Native에서 기본적으로 지원되지 않으므로
// 일단 SVG 파일은 제외하고 다른 형식의 이미지만 사용합니다.
const brandImageMap: Record<string, any> = {
  '스타벅스': require('@/assets/logos/starbucks.jpg'),
  '투썸플레이스': require('@/assets/logos/twosomeplace.png'),
  '이디야커피': require('@/assets/logos/ediya.jpeg'),
  '컴포즈커피': require('@/assets/logos/compose.jpg'),
  '공차': require('@/assets/logos/gongcha.jpg'),
  '배스킨라빈스': require('@/assets/logos/baskinrobbins.jpg'),
  '설빙': require('@/assets/logos/sulbing.png'),
  '요거트아이스크림의정석': require('@/assets/logos/yaojung.jpg'),
  '요거트월드': require('@/assets/logos/yogurt_word.jpeg'),
  'BHC': require('@/assets/logos/bhc.png'),
  'BBQ': require('@/assets/logos/bbq.jpg'),
  '교촌치킨': require('@/assets/logos/kyochon.png'),
  '푸라닭': require('@/assets/logos/puradak.webp'),
  '노랑통닭': require('@/assets/logos/norang.jpg'),
  'GS25': require('@/assets/logos/gs25.png'),
  'CU': require('@/assets/logos/cu.webp'),
  '세븐일레븐': require('@/assets/logos/seveneleven.png'),
  '이마트24': require('@/assets/logos/emart24.png'),
  '맥도날드': require('@/assets/logos/macdonarld.png'),
  'McDonald\'s': require('@/assets/logos/macdonarld.png'),
  'McDonalds': require('@/assets/logos/macdonarld.png'),
  '맥도': require('@/assets/logos/macdonarld.png'),
};

// SVG 파일인지 확인하는 함수
const isSvgFile = (imageSource: any): boolean => {
  if (!imageSource) return false;
  
  // require로 가져온 이미지의 경우, 번들러가 처리한 결과를 확인
  // SVG 파일은 일반적으로 숫자 ID로 변환되지만, 실제로는 파일 확장자로 판단
  // 더 정확한 방법은 파일 경로를 문자열로 저장하는 것
  return false; // 일단 false로 설정하고, 별도로 SVG 파일 목록 관리
};

// SVG 파일 목록
const SVG_BRANDS = ['컴포즈커피', '세븐일레븐', '맥도날드', 'McDonald\'s', 'McDonalds', '맥도'];

/**
 * 브랜드 이름이 SVG 파일인지 확인합니다.
 * @param brandName 브랜드 이름
 * @returns SVG 파일 여부
 */
export const isSvgBrand = (brandName: string | null | undefined): boolean => {
  if (!brandName) return false;
  const normalizedBrandName = brandName.trim();
  return SVG_BRANDS.some(svgBrand => 
    svgBrand === normalizedBrandName || 
    svgBrand.toLowerCase() === normalizedBrandName.toLowerCase()
  );
};

/**
 * 브랜드 이름으로 이미지 소스를 가져옵니다.
 * @param brandName 브랜드 이름
 * @returns 이미지 소스 또는 undefined
 */
export const getBrandImage = (brandName: string | null | undefined): any => {
  if (!brandName) return undefined;
  
  // 정확한 매칭 시도
  if (brandImageMap[brandName]) {
    return brandImageMap[brandName];
  }
  
  // 부분 매칭 시도 (브랜드 이름에 공백이나 특수문자가 있을 수 있음)
  const normalizedBrandName = brandName.trim();
  if (brandImageMap[normalizedBrandName]) {
    return brandImageMap[normalizedBrandName];
  }
  
  // 대소문자 무시 매칭
  const lowerBrandName = normalizedBrandName.toLowerCase();
  for (const [key, value] of Object.entries(brandImageMap)) {
    if (key.toLowerCase() === lowerBrandName) {
      return value;
    }
  }
  
  return undefined;
};

export default getBrandImage;
