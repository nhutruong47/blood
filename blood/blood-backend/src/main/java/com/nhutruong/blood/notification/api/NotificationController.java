package com.nhutruong.blood.notification.api;

import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.notification.application.NotificationService;
import com.nhutruong.blood.notification.application.dto.NotificationResponse;
import com.nhutruong.blood.shared.api.ApiResponse;
import com.nhutruong.blood.shared.api.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@PreAuthorize("isAuthenticated()")
public class NotificationController {
    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ApiResponse<PageResponse<NotificationResponse>> getMyNotifications(
            @AuthenticationPrincipal User user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<NotificationResponse> response = notificationService.getMyNotifications(user, pageable)
                .map(NotificationResponse::from);
        return ApiResponse.success(PageResponse.of(
                response.getContent(), response.getNumber(), response.getSize(), response.getTotalElements()
        ));
    }

    @GetMapping("/unread-count")
    public ApiResponse<Map<String, Long>> getUnreadCount(@AuthenticationPrincipal User user) {
        return ApiResponse.success(Map.of("unreadCount", notificationService.getUnreadCount(user)));
    }

    @PostMapping("/{id}/read")
    public ApiResponse<NotificationResponse> markAsRead(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        return ApiResponse.success("Marked as read", NotificationResponse.from(notificationService.markAsRead(id, user)));
    }

    @PostMapping("/read-all")
    public ApiResponse<Void> markAllAsRead(@AuthenticationPrincipal User user) {
        notificationService.markAllAsRead(user);
        return ApiResponse.success("All notifications marked as read", null);
    }
}
