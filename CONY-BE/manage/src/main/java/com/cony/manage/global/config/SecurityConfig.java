package com.cony.manage.global.config;

import com.cony.manage.domain.user.service.CustomOAuth2UserService;
import com.cony.manage.global.auth.handler.OAuth2LoginFailureHandler;
import com.cony.manage.global.auth.handler.OAuth2LoginSuccessHandler;
import com.cony.manage.global.auth.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Lazy;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {
        @Lazy
        private final CustomOAuth2UserService customOAuth2UserService;
        @Lazy
        private final OAuth2LoginSuccessHandler oAuth2LoginSuccessHandler;
        @Lazy
        private final OAuth2LoginFailureHandler oAuth2LoginFailureHandler;
        @Lazy
        private final JwtAuthenticationFilter jwtAuthenticationFilter; // jwt 사용시 추가

        @Bean
        public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
                return http
                                .csrf(AbstractHttpConfigurer::disable)
                                .formLogin(AbstractHttpConfigurer::disable) // Form Login 비활성화
                                .httpBasic(AbstractHttpConfigurer::disable) // Http Basic 비활성화
                                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                                .sessionManagement(session -> session
                                                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                                .authorizeHttpRequests(auth -> auth
                                                // 1. Health & Swagger (Public)
                                                .requestMatchers("/health-check", "/error").permitAll()
                                                .requestMatchers("/swagger-ui/**", "/v3/api-docs/**",
                                                                "/swagger-ui.html", "/swagger-resources/**",
                                                                "/webjars/**")
                                                .permitAll()

                                                // 2. Auth (Public)
                                                .requestMatchers("/api/v1/auth/**", "/v1/auth/**", "/api/auth/**", "/login/oauth2/**").permitAll()
                                                .requestMatchers("/actuator/**").permitAll() // Prometheus 등 모니터링을 위한 Actuator 접근 허용

                                                // 3. Internal APIs (Protected by InternalApiInterceptor)
                                                .requestMatchers(
                                                                "/v1/gifticons/auto-sale/**",
                                                                "/v1/gifticons/batch",
                                                                "/v1/gifticons/*/auto-sale/processed",
                                                                "/v1/gifticons/*/status",
                                                                "/v1/gifticons/*/transfer")
                                                .permitAll()

                                                // 4. All other requests require Authentication
                                                .anyRequest().authenticated())
                                .oauth2Login(oauth2 -> oauth2
                                                .authorizationEndpoint(endpoint -> endpoint
                                                                .baseUri("/oauth2/authorization"))
                                                .userInfoEndpoint(userInfo -> userInfo
                                                                .userService(customOAuth2UserService))
                                                .successHandler(oAuth2LoginSuccessHandler)
                                                .failureHandler(oAuth2LoginFailureHandler))
                                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class) // jwt
                                                                                                                      // 필터
                                                                                                                      // 추가
                                .build();
        }

        @Bean
        public CorsConfigurationSource corsConfigurationSource() {
                CorsConfiguration config = new CorsConfiguration();

                config.setAllowedOriginPatterns(List.of(
                                "http://localhost:3000", // Next.js (프론트엔드 서버)
                                "http://i14c106.p.ssafy.io", // 실제 도메인
                                "http://localhost:8080" // 백엔드 직접 호출 테스트
                ));
                config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
                config.setAllowedHeaders(List.of("*"));
                config.setAllowCredentials(true);

                UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
                source.registerCorsConfiguration("/**", config);
                return source;
        }

        @Bean
        public PasswordEncoder passwordEncoder() {
                return new BCryptPasswordEncoder();
        }
}
