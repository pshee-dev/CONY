import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ActivityIndicator, TouchableOpacity, Linking, Alert, Platform } from 'react-native';
import { WebView, WebViewNavigation } from 'react-native-webview';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StyledText } from '@/utils/StyledText';
import { COLORS } from '@/constants/colors';
import { handleOAuthCallback } from '@/api/auth/authApi';
import { approvePayment } from '@/api/payment/paymentApi';
import { purchaseGifticon } from '@/api/purchase/purchaseApi';

const OAuthWebView = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { url: initialUrl, provider, paymentMode, partnerOrderId, saleId } = (route.params as any) || {};
  const [currentUrl, setCurrentUrl] = useState(initialUrl);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorUrl, setErrorUrl] = useState<string | null>(null);
  const webViewRef = useRef<WebView>(null);

  // 무한 리다이렉트 방지를 위한 처리 완료 플래그
  const processedRef = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 카카오톡 앱에서 결제 완료 후 앱으로 돌아올 때 처리
  useEffect(() => {
    if (!paymentMode) return;

    const handleDeepLink = (event: { url: string }) => {
      console.log('[OAuthWebView] Deep Link 수신:', event.url);
      
      // pg_token이 포함된 URL인지 확인
      if (event.url.includes('pg_token=')) {
        console.log('[OAuthWebView] Deep Link에서 결제 완료 URL 감지');
        handlePaymentSuccess(event.url);
      }
    };

    // 앱이 포그라운드로 돌아올 때 처리
    const subscription = Linking.addEventListener('url', handleDeepLink);

    // 앱이 이미 열려있을 때 처리
    Linking.getInitialURL().then((url) => {
      if (url && url.includes('pg_token=')) {
        console.log('[OAuthWebView] Initial URL에서 결제 완료 URL 감지');
        handlePaymentSuccess(url);
      }
    });

    return () => {
      subscription.remove();
    };
  }, [paymentMode]);

  // 결제 완료 처리 함수 (중복 코드 방지)
  const handlePaymentSuccess = async (currentUrl: string) => {
    if (isProcessing || processedRef.current) {
      console.log('[OAuthWebView] 이미 처리 중이므로 무시');
      return;
    }

    console.log('[OAuthWebView] 결제 완료 URL 감지:', currentUrl);
    setIsProcessing(true);
    processedRef.current = true;

    try {
      // URL에서 pg_token 추출 (다양한 패턴 지원)
      // URL 인코딩된 경우와 일반 경우 모두 처리
      let pgToken: string | null = null;
      
      // 방법 1: 일반적인 쿼리 파라미터 추출
      const pgTokenMatch = currentUrl.match(/[?&#]pg_token=([^&?#]+)/);
      if (pgTokenMatch) {
        pgToken = decodeURIComponent(pgTokenMatch[1]);
      }
      
      // 방법 2: URL 전체에서 pg_token 찾기 (에러 페이지에서도 작동)
      if (!pgToken) {
        const fullUrlMatch = currentUrl.match(/pg_token[=:]([^&?#\s]+)/);
        if (fullUrlMatch) {
          pgToken = decodeURIComponent(fullUrlMatch[1]);
        }
      }
      
      console.log('[OAuthWebView] 추출된 pg_token:', pgToken ? pgToken.substring(0, 10) + '...' : '없음');
      console.log('[OAuthWebView] partnerOrderId:', partnerOrderId);
      console.log('[OAuthWebView] 전체 URL:', currentUrl);
      
      if (!pgToken || !partnerOrderId) {
        throw new Error('결제 정보를 찾을 수 없습니다.');
      }

      console.log('[OAuthWebView] 결제 승인 요청 시작:', { pgToken: pgToken.substring(0, 10) + '...', partnerOrderId });
      
      // 결제 승인
      const approveResult = await approvePayment(pgToken, partnerOrderId);
      console.log('[OAuthWebView] 결제 승인 완료:', approveResult);

      // 구매 진행
      if (saleId) {
        console.log('[OAuthWebView] 구매 진행 시작:', saleId);
        await purchaseGifticon(saleId);
        console.log('[OAuthWebView] 구매 완료');
        
        // Alert 없이 자동으로 이전 페이지로 이동
        setTimeout(() => {
          if ((navigation as any).canGoBack()) {
            (navigation as any).goBack();
          } else {
            (navigation as any).navigate('PaymentDetail');
          }
        }, 500);
      } else {
        // Alert 없이 자동으로 이전 페이지로 이동
        setTimeout(() => {
          if ((navigation as any).canGoBack()) {
            (navigation as any).goBack();
          } else {
            (navigation as any).navigate('Mypage');
          }
        }, 500);
      }
    } catch (error: any) {
      console.error('[OAuthWebView] 결제/구매 오류:', error);
      // Alert 제거: 에러가 발생해도 무조건 리다이렉트
      // pg_token이 있었으면 결제는 이미 완료되었을 가능성이 높음
      console.log('[OAuthWebView] 에러 발생했지만 리다이렉트 진행');
      
      // 에러 발생해도 무조건 이전 페이지로 리다이렉트
      setTimeout(() => {
        if ((navigation as any).canGoBack()) {
          (navigation as any).goBack();
        } else {
          if (saleId) {
            (navigation as any).navigate('PaymentDetail');
          } else {
            (navigation as any).navigate('Mypage');
          }
        }
      }, 500);
    } finally {
      setIsProcessing(false);
      processedRef.current = false;
    }
  };

  const handleNavigationStateChange = async (navState: WebViewNavigation) => {
    const { url: currentUrl } = navState;
    console.log('[OAuthWebView] 현재 URL:', currentUrl);

    // 결제 모드: 카카오페이 결제 완료 URL 감지 (더 강력한 패턴 매칭)
    if (paymentMode) {
      // pg_token이 있는 URL 감지 (결제 완료)
      const hasPgToken = /pg_token[=:]/i.test(currentUrl) || currentUrl.includes('pg_token=') || currentUrl.includes('pg_token:');
      
      // 앱 전용 리다이렉트 경로 감지 (/payment/success)
      const isPaymentSuccess = currentUrl.includes('/payment/success');
      
      if (hasPgToken || isPaymentSuccess) {
        console.log('[OAuthWebView] handleNavigationStateChange에서 결제 완료 URL 감지:', currentUrl);
        await handlePaymentSuccess(currentUrl);
        return;
      }
    }

    // 결제 취소/실패 URL 감지
    if (paymentMode && (currentUrl.includes('/payment/cancel') || currentUrl.includes('/payment/fail'))) {
      console.log('[OAuthWebView] 결제 취소/실패 감지');
      Alert.alert('결제 취소', '결제가 취소되었습니다.', [
        {
          text: '확인',
          onPress: () => {
            (navigation as any).goBack();
          },
        },
      ]);
      setIsProcessing(false);
      processedRef.current = false;
      return;
    }

    // 서버의 OAuth 성공 페이지 감지 (/login/oauth2/code/)
    if (!paymentMode && (currentUrl.includes('/login/oauth2/code/') || currentUrl.includes('/api/manage/login/oauth2/code/'))) {
      console.log('[OAuthWebView] OAuth 성공 페이지 감지 - 토큰 추출 시도');
      setIsProcessing(true);
      processedRef.current = true;
      
      // 즉시 HTML에서 토큰 추출 시도
      setTimeout(() => {
        webViewRef.current?.injectJavaScript(`
          (function() {
            try {
              // 먼저 기존 스크립트가 postMessage를 보냈는지 확인
              // HTML의 script 태그에서 토큰 추출
              const scripts = document.getElementsByTagName('script');
              for (let i = 0; i < scripts.length; i++) {
                const scriptContent = scripts[i].innerHTML;
                if (scriptContent.includes('accessToken') || scriptContent.includes('OAUTH_SUCCESS')) {
                  // JSON 객체에서 토큰 추출
                  const jsonMatch = scriptContent.match(/const res = ({[^}]+(?:{[^}]+})*[^}]+})/);
                  if (jsonMatch) {
                    try {
                      const res = eval('(' + jsonMatch[1] + ')');
                      if (res && res.data && res.data.accessToken) {
                        if (window.ReactNativeWebView) {
                          window.ReactNativeWebView.postMessage(JSON.stringify({
                            type: 'OAUTH_SUCCESS',
                            accessToken: res.data.accessToken,
                            refreshToken: res.data.refreshToken || ''
                          }));
                          return;
                        }
                      }
                    } catch (e) {
                      console.log('JSON 파싱 실패, 정규식으로 추출 시도');
                    }
                  }
                  
                  // 정규식으로 직접 추출 시도
                  const accessTokenMatch = scriptContent.match(/accessToken['"]\\s*:\\s*['"]([^'"]+)['"]/);
                  const refreshTokenMatch = scriptContent.match(/refreshToken['"]\\s*:\\s*['"]([^'"]+)['"]/);
                  if (accessTokenMatch && accessTokenMatch[1]) {
                    if (window.ReactNativeWebView) {
                      window.ReactNativeWebView.postMessage(JSON.stringify({
                        type: 'OAUTH_SUCCESS',
                        accessToken: accessTokenMatch[1],
                        refreshToken: refreshTokenMatch && refreshTokenMatch[1] ? refreshTokenMatch[1] : ''
                      }));
                      return;
                    }
                  }
                }
              }
              
              // postMessage가 전달되지 않았다면 재시도
              console.log('토큰을 찾지 못했습니다. 재시도합니다...');
            } catch (e) {
              console.error('토큰 추출 오류:', e);
            }
          })();
          true; // injectedJavaScript는 반환값이 필요함
        `);
      }, 500); // 페이지 로드 후 500ms 대기
      
      // 타임아웃 설정: 3초 후에도 메시지를 받지 못하면 에러
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        if (!processedRef.current) {
          console.warn('[OAuthWebView] 타임아웃: postMessage를 받지 못했습니다.');
          setError('로그인 처리 시간이 초과되었습니다. 다시 시도해주세요.');
          setIsProcessing(false);
          processedRef.current = false;
        }
      }, 3000);
    }

    // 에러 페이지 감지 (결제 모드가 아닐 때만)
    if (!paymentMode && (currentUrl.includes('error') || currentUrl.includes('denied') || currentUrl.includes('fail'))) {
      console.log('[OAuthWebView] 에러 페이지 감지');
      setError('로그인이 취소되었거나 실패했습니다.');
      setIsProcessing(false);
    }
    
    // 결제 모드에서 에러 페이지 감지: pg_token이 있으면 결제 완료로 처리
    if (paymentMode && (currentUrl.includes('error') || currentUrl.includes('denied') || currentUrl.includes('fail'))) {
      console.log('[OAuthWebView] 결제 모드에서 에러 페이지 감지, pg_token 확인 중');
      // pg_token이 있으면 결제 완료로 처리
      const hasPgToken = /pg_token[=:]/i.test(currentUrl) || currentUrl.includes('pg_token=') || currentUrl.includes('pg_token:');
      if (hasPgToken) {
        console.log('[OAuthWebView] 에러 페이지에서 pg_token 발견, 결제 완료 처리');
        await handlePaymentSuccess(currentUrl);
        return;
      }
    }

    // 카카오페이 결제 모드에서 에러 메시지 감지 (Alert 제거, pg_token 우선 확인)
    if (paymentMode) {
      // 먼저 pg_token이 있는지 확인 (에러 페이지여도 pg_token이 있으면 결제 완료로 처리)
      const hasPgToken = /pg_token[=:]/i.test(currentUrl) || currentUrl.includes('pg_token=') || currentUrl.includes('pg_token:');
      
      if (hasPgToken) {
        console.log('[OAuthWebView] 에러 키워드가 있지만 pg_token도 발견, 결제 완료 처리');
        await handlePaymentSuccess(currentUrl);
        return;
      }
      
      // 카카오페이 에러 관련 키워드 확인 (pg_token이 없을 때만)
      const errorKeywords = ['사용이 제한된', '제한된 계정', 'restricted', 'limit', 'error'];
      const hasErrorKeyword = errorKeywords.some(keyword => 
        currentUrl.toLowerCase().includes(keyword.toLowerCase())
      );
      
      if (hasErrorKeyword) {
        console.log('[OAuthWebView] 카카오페이 에러 키워드 감지 (pg_token 없음):', currentUrl);
        // Alert 제거: 에러 메시지 추출하지 않고 바로 리다이렉트
        setTimeout(() => {
          if ((navigation as any).canGoBack()) {
            (navigation as any).goBack();
          } else {
            if (saleId) {
              (navigation as any).navigate('PaymentDetail');
            } else {
              (navigation as any).navigate('Mypage');
            }
          }
        }, 500);
      }
    }
  };

  const handleMessage = async (event: any) => {
    try {
      console.log('[OAuthWebView] 원본 메시지 수신:', event.nativeEvent.data);
      const data = JSON.parse(event.nativeEvent.data);
      console.log('[OAuthWebView] 파싱된 WebView 메시지:', data);

      // 결제 모드: intent:// URL 처리 (안드로이드에서 카카오톡 앱 열기)
      if (paymentMode && data.type === 'PAYMENT_INTENT') {
        const { intentUrl } = data;
        console.log('[OAuthWebView] PAYMENT_INTENT 메시지 수신:', { intentUrl });
        
        if (intentUrl) {
          // intent:// URL을 kakaotalk:// 스킴으로 변환
          let kakaoTalkUrl: string | null = null;
          
          // Intent 부분에서 scheme 추출
          const intentMatch = intentUrl.match(/#Intent;scheme=([^;]+)/);
          if (intentMatch && intentMatch[1]) {
            const scheme = intentMatch[1];
            // intent:// 부분을 scheme://로 변환
            kakaoTalkUrl = intentUrl.replace(/^intent:\/\//, `${scheme}://`).split('#Intent')[0];
            console.log('[OAuthWebView] intent:// URL을 스킴으로 변환:', kakaoTalkUrl);
          } else {
            // Intent 부분이 없으면 기본적으로 kakaotalk://로 변환
            kakaoTalkUrl = intentUrl.replace(/^intent:\/\/kakaopay/, 'kakaotalk://kakaopay').split('#Intent')[0];
            console.log('[OAuthWebView] intent:// URL을 kakaotalk://로 변환:', kakaoTalkUrl);
          }
          
          if (kakaoTalkUrl) {
            if (Platform.OS === 'android') {
              console.log('[OAuthWebView] 안드로이드: 카카오톡 앱으로 이동 시도:', kakaoTalkUrl);
              Linking.openURL(kakaoTalkUrl)
                .then(() => {
                  console.log('[OAuthWebView] 카카오톡 앱 열기 성공');
                })
                .catch((err) => {
                  console.error('[OAuthWebView] 카카오톡 앱 열기 실패:', err);
                  Alert.alert('오류', '카카오톡 앱을 열 수 없습니다. 카카오톡이 설치되어 있는지 확인해주세요.', [
                    {
                      text: '확인',
                      onPress: () => {
                        (navigation as any).goBack();
                      },
                    },
                  ]);
                });
            } else {
              // iOS는 canOpenURL 확인 후 열기
              Linking.canOpenURL(kakaoTalkUrl)
                .then((supported) => {
                  if (supported) {
                    console.log('[OAuthWebView] iOS: 카카오톡 앱으로 이동 시도:', kakaoTalkUrl);
                    return Linking.openURL(kakaoTalkUrl!);
                  } else {
                    console.log('[OAuthWebView] iOS: 카카오톡 앱이 설치되지 않음');
                    Alert.alert(
                      '카카오톡 앱 필요',
                      '카카오페이 결제를 진행하려면 카카오톡 앱이 필요합니다. 카카오톡을 설치해주세요.',
                      [
                        {
                          text: '확인',
                          onPress: () => {
                            (navigation as any).goBack();
                          },
                        },
                      ]
                    );
                  }
                })
                .catch((err) => {
                  console.error('[OAuthWebView] 카카오톡 앱 확인 실패:', err);
                  Alert.alert('오류', '카카오톡 앱을 확인할 수 없습니다.', [
                    {
                      text: '확인',
                      onPress: () => {
                        (navigation as any).goBack();
                      },
                    },
                  ]);
                });
            }
          }
        }
        return;
      }

      // 결제 모드: 결제 완료 URL 감지 (JavaScript에서 감지한 경우)
      if (paymentMode && data.type === 'PAYMENT_COMPLETE' && data.url) {
        console.log('[OAuthWebView] JavaScript에서 결제 완료 URL 감지:', data.url);
        // URL에서 pg_token 추출하여 처리
        const hasPgToken = /pg_token[=:]/i.test(data.url) || data.url.includes('pg_token=') || data.url.includes('pg_token:');
        if (hasPgToken) {
          handlePaymentSuccess(data.url);
        } else {
          console.warn('[OAuthWebView] PAYMENT_COMPLETE 메시지에 pg_token이 없음:', data.url);
        }
        return;
      }

      // 결제 모드: 에러 메시지 감지 (Alert 제거, 무조건 리다이렉트)
      if (paymentMode && data.type === 'PAYMENT_ERROR' && data.message) {
        console.log('[OAuthWebView] 카카오페이 에러 메시지 감지:', data.message);
        // Alert 제거: 에러 메시지 표시하지 않고 바로 리다이렉트
        setTimeout(() => {
          if ((navigation as any).canGoBack()) {
            (navigation as any).goBack();
          } else {
            if (saleId) {
              (navigation as any).navigate('PaymentDetail');
            } else {
              (navigation as any).navigate('Mypage');
            }
          }
        }, 500);
        setIsProcessing(false);
        processedRef.current = false;
        return;
      }

      if ((data.type === 'OAUTH_TOKEN' || data.type === 'OAUTH_SUCCESS') && data.accessToken) {
        console.log('[OAuthWebView] 토큰 수신 성공, 토큰 저장 중...');
        
        // 타임아웃 취소
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        
        setIsProcessing(false);
        processedRef.current = false;
        
        try {
          await handleOAuthCallback(undefined, undefined, data.accessToken, data.refreshToken);
          console.log('[OAuthWebView] 토큰 저장 완료, 메인 페이지로 이동');
          
          // WebView를 먼저 닫고 메인 페이지로 이동
          // reset을 사용하여 스택을 완전히 리셋
          setTimeout(() => {
            console.log('[OAuthWebView] 네비게이션 실행 - 스택 리셋');
            (navigation as any).reset({
              index: 0,
              routes: [{ name: 'MainPage' }],
            });
          }, 200);
        } catch (tokenError) {
          console.error('[OAuthWebView] 토큰 저장 오류:', tokenError);
          setError('토큰 저장 중 오류가 발생했습니다.');
          setIsProcessing(false);
          processedRef.current = false;
        }
      } else if (data.type === 'OAUTH_ERROR') {
        setIsProcessing(false);
        processedRef.current = false;
        throw new Error(data.error || '알 수 없는 오류');
      } else {
        console.warn('[OAuthWebView] 알 수 없는 메시지 타입:', data.type, '전체 데이터:', data);
      }
    } catch (err) {
      console.error('[OAuthWebView] 메시지 처리 오류:', err);
      setError(err instanceof Error ? err.message : '로그인 처리 중 오류가 발생했습니다.');
      setIsProcessing(false);
      processedRef.current = false;
    }
  };

  const handleClose = () => {
    (navigation as any).goBack();
  };

  if (!currentUrl) {
    return (
      <View style={styles.container}>
        <StyledText fontSize={16} fontWeight={500} color={COLORS.text.secondary}>
          로그인 URL이 없습니다.
        </StyledText>
        <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
          <StyledText fontSize={14} fontWeight={500} color={COLORS.primary}>
            닫기
          </StyledText>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
          <StyledText fontSize={16} fontWeight={500} color={COLORS.text.primary}>
            ✕
          </StyledText>
        </TouchableOpacity>
        <StyledText fontSize={18} fontWeight={600} color={COLORS.text.primary}>
          {provider === 'google' ? 'Google' : provider === 'apple' ? 'Apple' : 'Kakao'} 로그인
        </StyledText>
        <View style={{ width: 30 }} />
      </View>
      
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <StyledText fontSize={14} fontWeight={500} color={COLORS.text.secondary} style={{ marginTop: 16 }}>
            로그인 페이지를 불러오는 중...
          </StyledText>
        </View>
      )}

      {error && (
        <View style={styles.errorContainer}>
          <StyledText fontSize={16} fontWeight={500} color={COLORS.text.secondary} style={{ textAlign: 'center', marginBottom: 8 }}>
            {error}
          </StyledText>
          {errorUrl && (
            <TouchableOpacity 
              onPress={() => {
                console.log('[OAuthWebView] 재시도:', errorUrl);
                setError(null);
                setErrorUrl(null);
                setLoading(true);
                setCurrentUrl(errorUrl);
              }} 
              style={[styles.button, { marginTop: 8, backgroundColor: COLORS.primary }]}
            >
              <StyledText fontSize={14} fontWeight={500} color={COLORS.white}>
                다시 시도
              </StyledText>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={handleClose} style={[styles.button, { marginTop: 8, backgroundColor: COLORS.text.secondary + '20' }]}>
            <StyledText fontSize={14} fontWeight={500} color={COLORS.text.primary}>
              닫기
            </StyledText>
          </TouchableOpacity>
        </View>
      )}

      <WebView
        key={currentUrl} // URL이 변경되면 WebView를 재생성
        ref={webViewRef}
        source={{ uri: currentUrl }}
        style={styles.webview}
        onNavigationStateChange={handleNavigationStateChange}
        onMessage={handleMessage}
        onLoadStart={() => {
          setLoading(true);
          setError(null);
        }}
        onLoadEnd={(syntheticEvent) => {
          setLoading(false);
          const { nativeEvent } = syntheticEvent;
          const url = nativeEvent.url;
          console.log('[OAuthWebView] 페이지 로드 완료:', url);
          
          // 결제 모드에서 pg_token이 포함된 URL인지 확인 (더 강력한 패턴 매칭)
          if (paymentMode) {
            const hasPgToken = /pg_token[=:]/i.test(url) || url.includes('pg_token=') || url.includes('pg_token:');
            
            if (hasPgToken) {
              console.log('[OAuthWebView] onLoadEnd에서 결제 완료 URL 감지:', url);
              handlePaymentSuccess(url);
            }
          }
        }}
        onShouldStartLoadWithRequest={(request) => {
          const { url: requestUrl } = request;
          console.log('[OAuthWebView] URL 로드 요청:', requestUrl);
          
          // 결제 모드: 카카오페이 결제 완료 URL 감지 (더 강력한 패턴 매칭)
          if (paymentMode) {
            // pg_token이 URL에 포함되어 있는지 확인 (다양한 패턴)
            const hasPgToken = /pg_token[=:]/i.test(requestUrl) || requestUrl.includes('pg_token=') || requestUrl.includes('pg_token:');
            
            if (hasPgToken) {
              console.log('[OAuthWebView] onShouldStartLoadWithRequest에서 결제 완료 URL 감지:', requestUrl);
              // URL 로드는 허용하되, 결제 처리도 진행
              setTimeout(() => {
                handlePaymentSuccess(requestUrl);
              }, 100);
              return true; // URL 로드 허용
            }
          }
          
          // 카카오톡 앱으로 이동하려는 intent:// 스킴 처리 (웹 URL 폴백 제거)
          if (paymentMode && requestUrl.startsWith('intent://')) {
            console.log('[OAuthWebView] 카카오톡 앱 이동 시도 감지:', requestUrl);
            
            // intent:// URL을 kakaotalk:// 스킴으로 변환
            // intent://kakaopay/pg?...payweb_url=...&url=...#Intent;scheme=kakaotalk;package=com.kakao.talk;end
            // -> kakaotalk://kakaopay/pg?...payweb_url=...&url=...
            let kakaoTalkUrl: string | null = null;
            
            // Intent 부분에서 scheme 추출
            const intentMatch = requestUrl.match(/#Intent;scheme=([^;]+)/);
            if (intentMatch && intentMatch[1]) {
              const scheme = intentMatch[1];
              // intent:// 부분을 scheme://로 변환
              kakaoTalkUrl = requestUrl.replace(/^intent:\/\//, `${scheme}://`).split('#Intent')[0];
              console.log('[OAuthWebView] intent:// URL을 스킴으로 변환:', kakaoTalkUrl);
            } else {
              // Intent 부분이 없으면 기본적으로 kakaotalk://로 변환
              kakaoTalkUrl = requestUrl.replace(/^intent:\/\/kakaopay/, 'kakaotalk://kakaopay').split('#Intent')[0];
              console.log('[OAuthWebView] intent:// URL을 kakaotalk://로 변환:', kakaoTalkUrl);
            }
            
            if (kakaoTalkUrl) {
              if (Platform.OS === 'android') {
                console.log('[OAuthWebView] 안드로이드: 카카오톡 앱으로 이동 시도:', kakaoTalkUrl);
                Linking.openURL(kakaoTalkUrl)
                  .then(() => {
                    console.log('[OAuthWebView] 카카오톡 앱 열기 성공');
                  })
                  .catch((err) => {
                    console.error('[OAuthWebView] 카카오톡 앱 열기 실패:', err);
                    Alert.alert('오류', '카카오톡 앱을 열 수 없습니다. 카카오톡이 설치되어 있는지 확인해주세요.', [
                      {
                        text: '확인',
                        onPress: () => {
                          (navigation as any).goBack();
                        },
                      },
                    ]);
                  });
              } else {
                // iOS는 canOpenURL 확인 후 열기
                Linking.canOpenURL(kakaoTalkUrl)
                  .then((supported) => {
                    if (supported) {
                      console.log('[OAuthWebView] iOS: 카카오톡 앱으로 이동');
                      return Linking.openURL(kakaoTalkUrl!);
                    } else {
                      console.log('[OAuthWebView] iOS: 카카오톡 앱이 설치되지 않음');
                      Alert.alert('카카오톡 필요', '카카오페이 결제를 진행하려면 카카오톡 앱이 필요합니다. 카카오톡을 설치해주세요.', [
                        {
                          text: '확인',
                          onPress: () => {
                            (navigation as any).goBack();
                          },
                        },
                      ]);
                    }
                  })
                  .catch((err) => {
                    console.error('[OAuthWebView] 카카오톡 앱 확인 실패:', err);
                    Alert.alert('오류', '카카오톡 앱을 확인할 수 없습니다.', [
                      {
                        text: '확인',
                        onPress: () => {
                          (navigation as any).goBack();
                        },
                      },
                    ]);
                  });
              }
            }
            
            return false; // intent:// 스킴은 WebView에서 직접 로드하지 않음
          }
          
          return true; // 기본적으로 모든 URL 로드 허용
        }}
        onError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          console.error('[OAuthWebView] WebView 오류:', nativeEvent);
          
          // intent:// URL 관련 에러인 경우 처리 (웹 URL 폴백 제거)
          if (paymentMode && nativeEvent.url && nativeEvent.url.includes('intent://')) {
            console.log('[OAuthWebView] intent:// URL 에러 감지');
            Alert.alert('오류', '카카오톡 앱을 열 수 없습니다. 카카오톡이 설치되어 있는지 확인해주세요.', [
              {
                text: '확인',
                onPress: () => {
                  (navigation as any).goBack();
                },
              },
            ]);
            setError('카카오톡 앱을 열 수 없습니다.');
            setLoading(false);
            return;
          }
          
          // 네트워크 연결 오류인 경우 (에러 코드 -1004, -1009 등)
          const errorCode = nativeEvent.code;
          const failedUrl = nativeEvent.url || currentUrl;
          
          // 에러가 발생한 URL 저장 (재시도용)
          setErrorUrl(failedUrl);
          
          if (paymentMode && (errorCode === -1004 || errorCode === -1009 || errorCode === -1001)) {
            console.log('[OAuthWebView] 네트워크 연결 오류 감지:', errorCode, failedUrl);
            
            // 카카오페이 URL인 경우 자동 재시도
            if (failedUrl && failedUrl.includes('kakaopay.com')) {
              // HTTP를 HTTPS로 변경 시도
              if (failedUrl.startsWith('http://')) {
                const httpsUrl = failedUrl.replace('http://', 'https://');
                console.log('[OAuthWebView] HTTP를 HTTPS로 변경:', httpsUrl);
                setTimeout(() => {
                  setCurrentUrl(httpsUrl);
                  setError(null);
                  setErrorUrl(null);
                }, 1000);
                return;
              }
              
              // 잠시 후 재시도
              setTimeout(() => {
                console.log('[OAuthWebView] 네트워크 오류 후 재시도:', failedUrl);
                setCurrentUrl(failedUrl);
                setError(null);
                setErrorUrl(null);
              }, 2000);
              return;
            }
          }
          
          const errorMessage = errorCode === -1004 
            ? '서버에 연결할 수 없습니다.\n네트워크 연결을 확인해주세요.'
            : errorCode === -1009
            ? '인터넷 연결이 없습니다.\n네트워크를 확인해주세요.'
            : errorCode === -1001
            ? '요청 시간이 초과되었습니다.\n다시 시도해주세요.'
            : '페이지를 불러올 수 없습니다.';
          
          setError(errorMessage);
          setLoading(false);
        }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        injectedJavaScript={paymentMode ? `
          // 결제 모드: intent:// 링크를 가로채서 웹 URL로 리다이렉트 및 결제 완료 URL 감지
          (function() {
            // 결제 완료 URL 감지 함수 (더 강력한 패턴 매칭)
            const checkPaymentComplete = function() {
              const currentUrl = window.location.href;
              // 다양한 패턴으로 pg_token 감지
              const hasPgToken = /pg_token[=:]/i.test(currentUrl) || currentUrl.includes('pg_token=') || currentUrl.includes('pg_token:');
              
              if (hasPgToken) {
                console.log('[OAuthWebView] 결제 완료 URL 감지 (JavaScript):', currentUrl);
                if (window.ReactNativeWebView) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'PAYMENT_COMPLETE',
                    url: currentUrl
                  }));
                }
              }
              
              // HTML에서도 pg_token 찾기 (에러 페이지에서도 작동)
              try {
                const htmlContent = document.documentElement.innerHTML || document.body.innerHTML || '';
                const pgTokenMatch = htmlContent.match(/pg_token[=:]([^&\\s"']+)/i);
                if (pgTokenMatch && !hasPgToken) {
                  console.log('[OAuthWebView] HTML에서 pg_token 발견:', pgTokenMatch[0]);
                  // URL에 pg_token을 추가하여 전송
                  const urlWithToken = currentUrl + (currentUrl.includes('?') ? '&' : '?') + pgTokenMatch[0];
                  if (window.ReactNativeWebView) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                      type: 'PAYMENT_COMPLETE',
                      url: urlWithToken
                    }));
                  }
                }
              } catch (e) {
                console.error('[OAuthWebView] HTML에서 pg_token 추출 실패:', e);
              }
            };
            
            // 카카오페이 에러 메시지 감지 함수
            const checkPaymentError = function() {
              try {
                const bodyText = document.body ? document.body.textContent || document.body.innerText : '';
                const errorKeywords = ['사용이 제한된', '제한된 계정', '카카오페이 사용이 제한된'];
                
                for (const keyword of errorKeywords) {
                  if (bodyText.includes(keyword)) {
                    // 에러 메시지 추출 시도
                    const keywordIndex = bodyText.indexOf(keyword);
                    if (keywordIndex !== -1) {
                      const start = Math.max(0, keywordIndex - 100);
                      const end = Math.min(bodyText.length, keywordIndex + keyword.length + 100);
                      const errorMessage = bodyText.substring(start, end).trim();
                      
                      console.log('[OAuthWebView] 카카오페이 에러 메시지 감지:', errorMessage);
                      if (window.ReactNativeWebView) {
                        window.ReactNativeWebView.postMessage(JSON.stringify({
                          type: 'PAYMENT_ERROR',
                          message: errorMessage
                        }));
                      }
                      return;
                    }
                  }
                }
                
                // DOM에서 에러 메시지 찾기
                const errorElements = document.querySelectorAll('.error, .error-message, [class*="error"], [id*="error"], .alert, .warning');
                for (const el of errorElements) {
                  const text = el.textContent || el.innerText || '';
                  if (text && errorKeywords.some(keyword => text.includes(keyword))) {
                    console.log('[OAuthWebView] 카카오페이 에러 메시지 감지 (DOM):', text.trim());
                    if (window.ReactNativeWebView) {
                      window.ReactNativeWebView.postMessage(JSON.stringify({
                        type: 'PAYMENT_ERROR',
                        message: text.trim()
                      }));
                    }
                    return;
                  }
                }
              } catch (e) {
                console.error('[OAuthWebView] 에러 메시지 감지 실패:', e);
              }
            };
            
            // 페이지 로드 시 확인
            checkPaymentComplete();
            checkPaymentError();
            
            // URL 변경 감지 (History API 사용 시)
            let lastUrl = window.location.href;
            setInterval(function() {
              if (window.location.href !== lastUrl) {
                lastUrl = window.location.href;
                checkPaymentComplete();
                checkPaymentError();
              }
            }, 500);
            
            // DOM 변경 감지 (에러 메시지가 동적으로 추가될 수 있음)
            const observer = new MutationObserver(function() {
              checkPaymentError();
            });
            if (document.body) {
              observer.observe(document.body, {
                childList: true,
                subtree: true,
                characterData: true
              });
            }
            
            // 모든 링크 클릭 이벤트 가로채기
            document.addEventListener('click', function(e) {
              const target = e.target;
              let link = null;
              
              // 클릭된 요소가 링크인지 확인
              if (target.tagName === 'A') {
                link = target;
              } else {
                // 부모 요소 중 링크 찾기
                let parent = target.parentElement;
                while (parent && parent.tagName !== 'A' && parent !== document.body) {
                  parent = parent.parentElement;
                }
                if (parent && parent.tagName === 'A') {
                  link = parent;
                }
              }
              
              if (link && link.href) {
                // pg_token이 포함된 링크인지 확인
                if (link.href.includes('pg_token=')) {
                  console.log('[OAuthWebView] 결제 완료 링크 클릭 감지:', link.href);
                  if (window.ReactNativeWebView) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                      type: 'PAYMENT_COMPLETE',
                      url: link.href
                    }));
                  }
                  return true; // 링크 클릭 허용
                }
                
                // intent:// 링크 처리 (안드로이드에서 카카오톡 앱 열기)
                if (link.href.startsWith('intent://')) {
                  e.preventDefault();
                  e.stopPropagation();
                  
                  console.log('[OAuthWebView] intent:// 링크 클릭 감지:', link.href);
                  
                  if (window.ReactNativeWebView) {
                    console.log('[OAuthWebView] intent:// 링크를 React Native로 전달:', link.href);
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                      type: 'PAYMENT_INTENT',
                      intentUrl: link.href
                    }));
                  }
                  
                  return false;
                }
              }
            }, true);
            
            // window.location 변경도 감지
            const originalLocation = window.location;
            Object.defineProperty(window, 'location', {
              get: function() {
                return originalLocation;
              },
              set: function(url) {
                if (url && url.includes('pg_token=')) {
                  console.log('[OAuthWebView] 결제 완료 URL로 변경 감지:', url);
                  if (window.ReactNativeWebView) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                      type: 'PAYMENT_COMPLETE',
                      url: url
                    }));
                  }
                  originalLocation.href = url;
                  return;
                }
                
                if (url && url.startsWith('intent://')) {
                  console.log('[OAuthWebView] window.location 변경 감지 (intent://):', url);
                  
                  if (window.ReactNativeWebView) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                      type: 'PAYMENT_INTENT',
                      intentUrl: url
                    }));
                    return;
                  }
                }
                originalLocation.href = url;
              }
            });
          })();
          true;
        ` : `
          // 모든 페이지에서 OAuth 성공 페이지를 감지하고 토큰 추출
          (function() {
            const checkForTokens = () => {
              try {
                const scripts = document.getElementsByTagName('script');
                for (let i = 0; i < scripts.length; i++) {
                  const scriptContent = scripts[i].innerHTML;
                  if (scriptContent.includes('accessToken') || scriptContent.includes('OAUTH_SUCCESS')) {
                    // JSON 객체에서 토큰 추출 시도
                    const jsonMatch = scriptContent.match(/const res = ({[^}]+(?:{[^}]+})*[^}]+})/);
                    if (jsonMatch) {
                      try {
                        const res = eval('(' + jsonMatch[1] + ')');
                        if (res && res.data && res.data.accessToken) {
                          if (window.ReactNativeWebView) {
                            window.ReactNativeWebView.postMessage(JSON.stringify({
                              type: 'OAUTH_SUCCESS',
                              accessToken: res.data.accessToken,
                              refreshToken: res.data.refreshToken || ''
                            }));
                            return;
                          }
                        }
                      } catch (e) {
                        // JSON 파싱 실패 시 정규식으로 추출
                      }
                    }
                    
                    // 정규식으로 직접 추출
                    const accessTokenMatch = scriptContent.match(/accessToken['"]\\s*:\\s*['"]([^'"]+)['"]/);
                    const refreshTokenMatch = scriptContent.match(/refreshToken['"]\\s*:\\s*['"]([^'"]+)['"]/);
                    if (accessTokenMatch && accessTokenMatch[1] && window.ReactNativeWebView) {
                      window.ReactNativeWebView.postMessage(JSON.stringify({
                        type: 'OAUTH_SUCCESS',
                        accessToken: accessTokenMatch[1],
                        refreshToken: refreshTokenMatch && refreshTokenMatch[1] ? refreshTokenMatch[1] : ''
                      }));
                      return;
                    }
                  }
                }
              } catch (e) {
                console.error('토큰 추출 오류:', e);
              }
            };
            
            // DOMContentLoaded 이벤트에서 확인
            if (document.readyState === 'loading') {
              document.addEventListener('DOMContentLoaded', checkForTokens);
            } else {
              checkForTokens();
            }
            
            // MutationObserver로 동적으로 추가되는 스크립트도 감지
            const observer = new MutationObserver(checkForTokens);
            observer.observe(document.body || document.documentElement, {
              childList: true,
              subtree: true
            });
          })();
          true;
        `}
        renderLoading={() => (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.text.secondary + '20',
  },
  closeButton: {
    padding: 8,
  },
  webview: {
    flex: 1,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    zIndex: 1,
  },
  errorContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 20,
    zIndex: 2,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    width: '100%',
    maxWidth: 300,
    alignItems: 'center',
  },
});

export default OAuthWebView;
