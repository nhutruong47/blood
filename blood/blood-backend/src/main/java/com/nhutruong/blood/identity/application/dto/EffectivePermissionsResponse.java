package com.nhutruong.blood.identity.application.dto;

import java.util.List;

/**
 * Effective access for one user, resolved from both authorization sources: the legacy
 * {@link com.nhutruong.blood.identity.domain.Role} enum and any persisted role grants.
 */
public record EffectivePermissionsResponse(
        Long userId,
        List<String> roles,
        List<String> permissions,
        List<String> authorities
) {
}
