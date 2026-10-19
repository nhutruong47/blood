package com.nhutruong.blood.notification.application;

import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.notification.domain.NotificationChannel;
import com.nhutruong.blood.notification.domain.NotificationMessage;
import com.nhutruong.blood.notification.infrastructure.NotificationMessageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {
    private final NotificationMessageRepository notificationRepository;

    public NotificationService(NotificationMessageRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public List<NotificationMessage> emergencyAlert(List<User> recipients, Long bloodRequestId, String bloodGroup) {
        List<NotificationMessage> messages = recipients.stream().map(recipient -> {
            NotificationMessage message = new NotificationMessage();
            message.setRecipient(recipient);
            message.setChannel(NotificationChannel.REALTIME);
            message.setTitle("Emergency blood request");
            message.setBody("Urgent " + bloodGroup + " blood request needs donor response.");
            message.setReferenceType("BloodRequest");
            message.setReferenceId(String.valueOf(bloodRequestId));
            return message;
        }).toList();
        return notificationRepository.saveAll(messages);
    }

    @Transactional
    public void sendNotification(User recipient, String body) {
        NotificationMessage message = new NotificationMessage();
        message.setRecipient(recipient);
        message.setChannel(NotificationChannel.REALTIME);
        message.setTitle("Notification");
        message.setBody(body);
        notificationRepository.save(message);
    }

    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<NotificationMessage> getMyNotifications(User recipient, org.springframework.data.domain.Pageable pageable) {
        return notificationRepository.findByRecipientOrderByCreatedAtDesc(recipient, pageable);
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(User recipient) {
        return notificationRepository.countByRecipientAndStatus(recipient, com.nhutruong.blood.notification.domain.NotificationStatus.PENDING)
                + notificationRepository.countByRecipientAndStatus(recipient, com.nhutruong.blood.notification.domain.NotificationStatus.SENT);
    }

    @Transactional
    public NotificationMessage markAsRead(Long id, User recipient) {
        NotificationMessage message = notificationRepository.findById(id)
                .orElseThrow(() -> new com.nhutruong.blood.shared.exception.BusinessException(
                        com.nhutruong.blood.shared.exception.ErrorCode.NOT_FOUND, "Notification not found"));
        if (!message.getRecipient().getId().equals(recipient.getId())) {
            throw new com.nhutruong.blood.shared.exception.BusinessException(
                    com.nhutruong.blood.shared.exception.ErrorCode.FORBIDDEN, "Access denied to notification");
        }
        message.setStatus(com.nhutruong.blood.notification.domain.NotificationStatus.READ);
        return notificationRepository.save(message);
    }

    @Transactional
    public void markAllAsRead(User recipient) {
        List<NotificationMessage> list = notificationRepository.findByRecipientAndStatusIn(
                recipient, List.of(
                        com.nhutruong.blood.notification.domain.NotificationStatus.PENDING,
                        com.nhutruong.blood.notification.domain.NotificationStatus.SENT
                ));
        for (NotificationMessage msg : list) {
            msg.setStatus(com.nhutruong.blood.notification.domain.NotificationStatus.READ);
        }
        notificationRepository.saveAll(list);
    }
}
