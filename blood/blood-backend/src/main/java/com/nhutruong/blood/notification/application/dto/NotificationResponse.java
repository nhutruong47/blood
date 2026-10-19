package com.nhutruong.blood.notification.application.dto;

import com.nhutruong.blood.notification.domain.NotificationChannel;
import com.nhutruong.blood.notification.domain.NotificationMessage;
import com.nhutruong.blood.notification.domain.NotificationStatus;

import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        String title,
        String body,
        NotificationChannel channel,
        NotificationStatus status,
        String referenceType,
        String referenceId,
        LocalDateTime createdAt,
        boolean read
) {
    public static NotificationResponse from(NotificationMessage msg) {
        return new NotificationResponse(
                msg.getId(),
                msg.getTitle(),
                msg.getBody(),
                msg.getChannel(),
                msg.getStatus(),
                msg.getReferenceType(),
                msg.getReferenceId(),
                msg.getCreatedAt(),
                msg.getStatus() == NotificationStatus.READ
        );
    }
}
