package com.cony.manage.domain.user.service;

import com.cony.manage.domain.notification.repository.NotificationRepository;
import com.cony.manage.domain.user.entity.User;
import com.cony.manage.domain.user.repository.UserRepository;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingException;
import com.google.firebase.messaging.Message;
import com.google.firebase.messaging.Notification;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@Async
@Service
@RequiredArgsConstructor
public class FcmNotificationService {

    private final FirebaseMessaging firebaseMessaging;
    private final UserRepository userRepository;
    private final NotificationRepository notificationRepository;

    /**
     * 특정 사용자에게 알림 전송
     */
    @Transactional
    public void sendNotificationToUser(Long userId, String title, String body) {
        sendNotificationToUser(userId, title, body, null);
    }

    @Transactional
    public void sendNotificationToUser(Long userId, String title, String body, String type) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

        // 알림 히스토리 저장
        com.cony.manage.domain.notification.entity.Notification notification = com.cony.manage.domain.notification.entity.Notification
                .builder()
                .user(user)
                .title(title)
                .body(body)
                .notificationType(type)
                .build();
        notificationRepository.save(notification);

        if (user.getFcmToken() == null || user.getFcmToken().isEmpty()) {
            log.warn("사용자 {}의 FCM 토큰이 없습니다.", userId);
            return;
        }

        try {
            sendNotification(user.getFcmToken(), title, body);
        } catch (Exception e) {
            log.error("FCM 전송 실패 (DB에는 저장됨): {}", e.getMessage());
            // 푸시 전송 실패해도 히스토리에는 남도록 예외를 삼킴
        }
    }

    /**
     * 여러 사용자에게 알림 전송
     */
    @Transactional
    public void sendNotificationToUsers(List<Long> userIds, String title, String body) {
        List<User> users = userRepository.findAllById(userIds);

        for (User user : users) {
            // 알림 히스토리 저장
            com.cony.manage.domain.notification.entity.Notification notification = com.cony.manage.domain.notification.entity.Notification
                    .builder()
                    .user(user)
                    .title(title)
                    .body(body)
                    .build();
            notificationRepository.save(notification);

            if (user.getFcmToken() != null && !user.getFcmToken().isEmpty()) {
                try {
                    sendNotification(user.getFcmToken(), title, body);
                } catch (Exception e) {
                    log.error("FCM 전송 실패 (DB에는 저장됨) - User {}: {}", user.getId(), e.getMessage());
                }
            }
        }
    }

    /**
     * FCM 토큰으로 직접 알림 전송
     */
    public void sendNotification(String fcmToken, String title, String body) {
        try {
            Message message = Message.builder()
                    .setToken(fcmToken)
                    .setNotification(Notification.builder()
                            .setTitle(title)
                            .setBody(body)
                            .build())
                    .build();

            String response = firebaseMessaging.send(message);
            log.info("FCM 알림 전송 성공: {}", response);
        } catch (FirebaseMessagingException e) {
            log.error("FCM 알림 전송 실패: {}", e.getMessage(), e);
            throw new RuntimeException("알림 전송에 실패했습니다: " + e.getMessage(), e);
        }
    }

    /**
     * 지오펜스 알림 전송 (매장 근처 접근 시)
     */
    public void sendGeofenceNotification(Long userId, String storeName, int count) {
        String title = "근처 매장 쿠폰 알림";
        String body = String.format("%s 근처에 사용 가능한 쿠폰이 %d개 있습니다!", storeName, count);
        sendNotificationToUser(userId, title, body, "GEOFENCE");
    }

    /**
     * 기프티콘 만료 알림 전송
     */
    public void sendGifticonExpiryNotification(Long userId, String summary) {
        String title = "기프티콘 만료 예정 알림";
        sendNotificationToUser(userId, title, summary, "EXPIRY");
    }

    /**
     * 자동판매 등록 알림 전송
     */
    public void sendAutoSaleNotification(Long userId, String gifticonName) {
        String title = "자동판매 등록 알림";
        String body = String.format("회원님의 [%s] 기프티콘이 자동 판매 등록되었습니다.", gifticonName);
        sendNotificationToUser(userId, title, body, "AUTO_SALE");
    }
}
