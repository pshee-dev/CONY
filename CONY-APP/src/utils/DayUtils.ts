const calculateDaysUntilExpiration = (expirationDate: string): number => {
  if (!expirationDate) {
    return 0;
  }
  
  const today = new Date();
  today.setHours(0, 0, 0, 0); // 시간을 00:00:00으로 설정하여 날짜만 비교
  
  const expiration = new Date(expirationDate);
  expiration.setHours(0, 0, 0, 0); // 시간을 00:00:00으로 설정하여 날짜만 비교
  
  // 유효하지 않은 날짜 체크
  if (isNaN(expiration.getTime())) {
    return 0;
  }
  
  const diffTime = expiration.getTime() - today.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)); // Math.floor로 변경하여 오늘까지는 0으로 계산
  
  // NaN 체크
  if (isNaN(diffDays)) {
    return 0;
  }
  
  return diffDays;
};

export { calculateDaysUntilExpiration };
