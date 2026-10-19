package com.nhutruong.blood.notification.infrastructure;

import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.notification.domain.NotificationMessage;
import com.nhutruong.blood.notification.domain.NotificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface NotificationMessageRepository extends JpaRepository<NotificationMessage, Long> {
    Page<NotificationMessage> findByRecipientOrderByCreatedAtDesc(User recipient, Pageable pageable);

    List<NotificationMessage> findByRecipientOrderByCreatedAtDesc(User recipient);

    long countByRecipientAndStatus(User recipient, NotificationStatus status);

    List<NotificationMessage> findByRecipientAndStatusIn(User recipient, Collection<NotificationStatus> statuses);
}
