package com.nhutruong.blood.identity.application;

import com.nhutruong.blood.identity.domain.Permission;
import com.nhutruong.blood.identity.domain.RbacCatalog;
import com.nhutruong.blood.identity.domain.RbacRole;
import com.nhutruong.blood.identity.domain.Role;
import com.nhutruong.blood.identity.infrastructure.PermissionRepository;
import com.nhutruong.blood.identity.infrastructure.RbacRoleRepository;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Brings the {@code roles}, {@code permissions} and {@code role_permissions} tables in line with
 * {@link RbacCatalog}.
 *
 * <p>Runs once at startup so a database created by Flyway or by the test harness ends up with the
 * built-in roles either way. Every step is a lookup-then-upsert, so running it repeatedly (or on a
 * database already seeded by {@code V2__Rbac.sql}) is a no-op. It never touches {@code user_roles}:
 * narrowing a role's permission set removes the role-permission link, never a user's grant.
 *
 * <p>{@link #run} carries {@code @Transactional} as well as {@link #seed} so that the lazy
 * permission collections are read inside a session when Spring calls the runner directly — a
 * self-invocation of {@code seed()} would not open one.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class RbacSeeder implements ApplicationRunner {

    private final RbacRoleRepository roleRepository;
    private final PermissionRepository permissionRepository;

    /**
     * How many times this bean's startup hook has fired. Exposed so a test can prove the
     * {@link ApplicationRunner} wiring executed, since the rows it writes are truncated between
     * tests by the shared-H2 harness.
     */
    @Getter
    private final AtomicInteger startupRuns = new AtomicInteger();

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seed();
        startupRuns.incrementAndGet();
    }

    /** Idempotent upsert of permissions, roles and role-permission grants. */
    @Transactional
    public void seed() {
        Map<String, Permission> permissions = upsertPermissions();
        for (Role role : Role.values()) {
            upsertRole(role.name(), permissions);
        }
        log.info("RBAC seed synchronised: {} permissions, {} roles",
                permissions.size(), Role.values().length);
    }

    private Map<String, Permission> upsertPermissions() {
        Map<String, Permission> resolved = new LinkedHashMap<>();
        for (RbacCatalog.PermissionSpec spec : RbacCatalog.permissions()) {
            Permission permission = permissionRepository.findByCode(spec.code())
                    .orElseGet(() -> permissionRepository.save(
                            new Permission(spec.code(), spec.name(), spec.description())));
            resolved.put(spec.code(), permission);
        }
        return resolved;
    }

    private void upsertRole(String code, Map<String, Permission> permissions) {
        RbacRole role = roleRepository.findByCodeWithPermissions(code)
                .orElseGet(() -> roleRepository.save(new RbacRole(
                        code,
                        RbacCatalog.roleName(code),
                        "Built-in role derived from the identity Role enum",
                        true)));

        Set<String> granted = RbacCatalog.permissionsFor(code);
        // Detach grants the catalog no longer lists, then attach the current set.
        role.getPermissions().removeIf(permission -> !granted.contains(permission.getCode()));
        for (String permissionCode : granted) {
            Permission permission = permissions.get(permissionCode);
            if (permission == null) {
                throw new IllegalStateException(
                        "Role " + code + " is granted unknown permission " + permissionCode);
            }
            role.getPermissions().add(permission);
        }
        roleRepository.save(role);
    }
}
