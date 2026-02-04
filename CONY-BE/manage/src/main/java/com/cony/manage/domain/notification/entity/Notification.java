package com.cony.manage.domain.notification.entity;

import com.cony.manage.domain.user.entity.User;
import com.cony.manage.global.entity.BaseTimeEntity;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.ColumnDefault;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "NOTIFICATION")
public class Notification extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "notification_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private String body;

    @ColumnDefault("false")
    @Column(nullable = false)
    private boolean isRead;

    private String notificationType; // 선택사항: GEOFENCE, EXPIRY 등 구분용

    @Builder
    public Notification(User user, String title, String body, String notificationType) {
        this.user = user;
        this.title = title;
        this.body = body;
        this.notificationType = notificationType;
        this.isRead = false;
    }

    public void read() {
        this.isRead = true;
    }
}
