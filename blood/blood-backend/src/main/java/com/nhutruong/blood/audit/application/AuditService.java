package com.nhutruong.blood.audit.application;

import com.nhutruong.blood.audit.domain.AuditAction;
import com.nhutruong.blood.audit.domain.AuditEvent;
import com.nhutruong.blood.audit.infrastructure.AuditEventRepository;
import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.shared.web.AuditContext;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Writes the append-only audit trail.
 *
 * <p>Every event is enriched with the request context captured by {@code AuditContextFilter}
 * (actor, role, source IP, device) so an entry stays attributable even when the caller did not pass
 * an explicit actor.
 */
@Slf4j
@Service
public class AuditService {
    private static final String SYSTEM_ACTOR = "SYSTEM";

    private final AuditEventRepository auditEventRepository;

    public AuditService(AuditEventRepository auditEventRepository) {
        this.auditEventRepository = auditEventRepository;
    }

    @Transactional
    public AuditEvent log(Long userId, String actorRole, AuditAction action,
                          String entityType, String entityId, String reason) {
        AuditEvent event = new AuditEvent();
        event.setActorId(userId);
        event.setActorRole(actorRole == null ? SYSTEM_ACTOR : actorRole);
        event.setAction(action);
        event.setEntityType(entityType);
        event.setEntityId(entityId);
        event.setReason(reason);
        event.setIpAddress(AuditContext.currentIpAddress());
        event.setDeviceId(AuditContext.currentDeviceId());
        return auditEventRepository.save(event);
    }

    @Transactional
    public AuditEvent record(User actor, AuditAction action, String entityType, Object entityId, String reason) {
        User effectiveActor = actor != null ? actor : currentUser();
        return log(
                effectiveActor != null ? effectiveActor.getId() : currentActorIdFromContext(),
                effectiveActor != null && effectiveActor.getRole() != null
                        ? effectiveActor.getRole().name()
                        : AuditContext.currentRole(),
                action,
                entityType,
                String.valueOf(entityId),
                reason
        );
    }

    private User currentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof User user) {
            return user;
        }
        return null;
    }

    private Long currentActorIdFromContext() {
        String actorId = AuditContext.currentUserId();
        if (actorId == null || actorId.isBlank()) {
            return null;
        }
        try {
            return Long.valueOf(actorId);
        } catch (NumberFormatException exception) {
            return null;
        }
    }
}
