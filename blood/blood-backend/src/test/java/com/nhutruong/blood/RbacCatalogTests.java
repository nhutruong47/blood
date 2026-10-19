package com.nhutruong.blood;

import com.nhutruong.blood.identity.domain.RbacCatalog;
import com.nhutruong.blood.identity.domain.Role;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Guards {@link RbacCatalog}: every {@link Role} constant must have a grant, and every referenced
 * permission must be defined.
 *
 * <p>The catalog is the Java-side authority that keeps {@code V2__Rbac.sql} and the runtime
 * {@code RbacSeeder} in step, so a role added to the enum without a matching grant fails here
 * rather than silently authorising nothing.
 */
class RbacCatalogTests {

    @Test
    void everyRoleConstantHasAPermissionGrant() {
        var grants = RbacCatalog.rolePermissions();

        assertThat(grants.keySet()).containsExactlyInAnyOrderElementsOf(Set.of(Role.values()));
        assertThat(grants).hasSize(Role.values().length);
    }

    @Test
    void everyGrantedCodeIsADefinedPermission() {
        Set<String> defined = RbacCatalog.allPermissionCodes();

        RbacCatalog.rolePermissions().forEach((role, codes) ->
                assertThat(defined)
                        .as("role %s grants only defined permissions", role)
                        .containsAll(codes));
    }

    @Test
    void eachPermissionSpecIsIndexedByItsCode() {
        RbacCatalog.permissions().forEach(spec ->
                assertThat(RbacCatalog.permission(spec.code())).isEqualTo(spec));
    }

    @Test
    void superAdminHoldsEveryPermissionAndAdminHoldsAllButRbacManage() {
        var grants = RbacCatalog.rolePermissions();
        var all = RbacCatalog.allPermissionCodes();

        assertThat(grants.get(Role.SUPER_ADMIN)).containsExactlyInAnyOrderElementsOf(all);
        assertThat(grants.get(Role.ADMIN))
                .containsAll(all.stream().filter(code -> !code.equals(RbacCatalog.RBAC_MANAGE)).toList())
                .doesNotContain(RbacCatalog.RBAC_MANAGE);
    }

    @Test
    void donorHasReadOnlyDonationAccess() {
        var donor = RbacCatalog.permissionsFor(Role.DONOR.name());

        assertThat(donor).contains(RbacCatalog.DONATION_REGISTER, RbacCatalog.DONATION_READ);
        assertThat(donor).noneMatch(code -> code.endsWith(":manage") || code.endsWith(":approve"));
    }

    @Test
    void unknownOrNullRoleCodeResolvesToNoPermissions() {
        assertThat(RbacCatalog.permissionsFor("NOT_A_ROLE")).isEmpty();
        assertThat(RbacCatalog.permissionsFor(null)).isEmpty();
    }

    @Test
    void roleCodesMatchTheEnumExactly() {
        assertThat(RbacCatalog.roleCodes())
                .containsExactlyInAnyOrderElementsOf(
                        java.util.Arrays.stream(Role.values()).map(Enum::name).toList());
        // Display names exist for every code the enum defines.
        RbacCatalog.roleCodes().forEach(code ->
                assertThat(RbacCatalog.roleName(code)).isNotBlank());
    }
}
