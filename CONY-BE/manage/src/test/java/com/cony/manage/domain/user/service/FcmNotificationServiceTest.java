package com.cony.manage.domain.user.service;

import com.cony.manage.domain.notification.entity.Notification;
import com.cony.manage.domain.notification.repository.NotificationRepository;
import com.cony.manage.domain.user.entity.User;
import com.cony.manage.domain.user.repository.UserRepository;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.Message;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.times;

@ExtendWith(MockitoExtension.class)
class FcmNotificationServiceTest {

    @InjectMocks
    private FcmNotificationService fcmNotificationService;

    @Mock
    private FirebaseMessaging firebaseMessaging;

    @Mock
    private UserRepository userRepository;

    @Mock
    private NotificationRepository notificationRepository;

    @Test
    @DisplayName("알림 전송 시 DB 저장 및 FCM 발송이 수행되어야 한다")
    void sendNotificationToUser_ShouldSaveAndSend() throws Exception {
        // given
        Long userId = 1L;
        String title = "Test Title";
        String body = "Test Body";
        String fcmToken = "test_fcm_token";

        User user = User.builder()
                .name("Test User")
                .email("test@example.com")
                .build();
        user.updateFcmToken(fcmToken);
        org.springframework.test.util.ReflectionTestUtils.setField(user, "id", userId);

        given(userRepository.findById(userId)).willReturn(Optional.of(user));

        // when
        fcmNotificationService.sendNotificationToUser(userId, title, body);

        // then
        // 1. NotificationRepository.save 호출 검증
        verify(notificationRepository, times(1)).save(any(Notification.class));

        // 2. FirebaseMessaging.send 호출 검증
        verify(firebaseMessaging, times(1)).send(any(Message.class));
    }
}
