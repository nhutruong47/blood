package com.nhutruong.blood.identity.api;

import com.nhutruong.blood.identity.application.EffectivePermissionService;
import com.nhutruong.blood.identity.application.dto.EffectivePermissionsResponse;
import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.shared.api.ApiResponse;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Read-only view of the caller's effective role and permission grants.
 *
 * <p>Authentication-only by design: it exposes nothing beyond the caller's own access. This is
 * additive to the enum-based authorization — no existing {@code @PreAuthorize} check changes.
 */
@RestController
@RequestMapping("/api/rbac")
public class RbacController {

    private final EffectivePermissionService permissionService;

    public RbacController(EffectivePermissionService permissionService) {
        this.permissionService = permissionService;
    }

    @GetMapping("/me")
    public ApiResponse<EffectivePermissionsResponse> myPermissions(@AuthenticationPrincipal User user) {
        EffectivePermissionService.EffectiveAccess access = permissionService.resolve(user);
        return ApiResponse.success(new EffectivePermissionsResponse(
                access.userId(),
                access.roles(),
                access.permissions(),
                access.authorities()
        ));
    }
}
