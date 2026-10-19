package com.nhutruong.blood.identity.application;

import com.nhutruong.blood.identity.domain.RbacCatalog;
import com.nhutruong.blood.identity.domain.Role;
import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.identity.infrastructure.UserRoleRepository;
import com.nhutruong.blood.shared.exception.BusinessException;
import com.nhutruong.blood.shared.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

/**
 * Resolves a user's effective permissions.
 *
 * <p>This is deliberately additive: authorization still runs through the {@link Role} enum and
 * {@code @PreAuthorize}. The service composes the enum-derived grant with any persisted
 * {@code user_roles} grant so callers can see the full set without changing how access is enforced.
 * A failure to read the persisted grants degrades to the enum grant rather than denying the user
 * access they demonstrably have.
 */
@Service
@RequiredArgsConstructor
public class EffectivePermissionService {

    private final UserRoleRepository userRoleRepository;

    /** Permission codes derived from the user's legacy enum role. */
    public Set<String> enumPermissions(User user) {
        if (user == null || user.getRole() == null) {
            return Set.of();
        }
        return RbacCatalog.permissionsFor(user.getRole().name());
    }

    /** Permission codes granted through persisted {@code user_roles} rows. */
    @Transactional(readOnly = true)
    public Set<String> persistedPermissions(Long userId) {
        if (userId == null) {
            return Set.of();
        }
        return new LinkedHashSet<>(userRoleRepository.findPermissionCodesByUserId(userId));
    }

    /** Union of the enum grant and the persisted grant, alphabetically sorted. */
    @Transactional(readOnly = true)
    public List<String> effectivePermissions(User user) {
        if (user == null) {
            return List.of();
        }
        Set<String> combined = new TreeSet<>(enumPermissions(user));
        combined.addAll(persistedPermissions(user.getId()));
        return List.copyOf(combined);
    }

    /** Persisted role codes held by a user, excluding the legacy enum role. */
    @Transactional(readOnly = true)
    public List<String> persistedRoles(Long userId) {
        if (userId == null) {
            return List.of();
        }
        return userRoleRepository.findByUserId(userId).stream()
                .map(userRole -> userRole.getRole().getCode())
                .distinct()
                .sorted()
                .toList();
    }

    /** Role codes effective for a user: the enum role plus persisted grants, sorted and distinct. */
    @Transactional(readOnly = true)
    public List<String> effectiveRoles(User user) {
        if (user == null) {
            return List.of();
        }
        Set<String> roles = new TreeSet<>(persistedRoles(user.getId()));
        if (user.getRole() != null) {
            roles.add(user.getRole().name());
        }
        return List.copyOf(roles);
    }

    /** Spring Security authorities as they are presented on the current authentication. */
    public List<String> authorities(User user) {
        if (user == null) {
            return List.of();
        }
        return user.getAuthorities().stream()
                .map(authority -> authority.getAuthority())
                .sorted()
                .toList();
    }

    public boolean hasPermission(Long userId, String permissionCode) {
        if (userId == null || permissionCode == null) {
            return false;
        }
        return persistedPermissions(userId).contains(permissionCode);
    }

    /** Grantee-facing read: every authorization facet for one user. */
    @Transactional(readOnly = true)
    public EffectiveAccess resolve(User user) {
        if (user == null) {
            throw new BusinessException(ErrorCode.UNAUTHENTICATED);
        }
        return new EffectiveAccess(
                user.getId(),
                effectiveRoles(user),
                effectivePermissions(user),
                Collections.unmodifiableList(authorities(user))
        );
    }

    /** Immutable snapshot of a user's effective access. */
    public record EffectiveAccess(
            Long userId,
            List<String> roles,
            List<String> permissions,
            List<String> authorities
    ) {
    }
}
