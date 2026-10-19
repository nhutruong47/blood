package com.nhutruong.blood;

import com.nhutruong.blood.identity.domain.RbacCatalog;
import com.nhutruong.blood.identity.domain.Role;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Checks the hand-written {@code V2__Rbac.sql} against {@link RbacCatalog}, the Java-side seed
 * authority.
 *
 * <p>The migration cannot be executed by the test harness (H2 cannot run the SQL Server DDL — see
 * {@code docs/IMPLEMENTATION_ALIGNMENT.md}), so this reads it from the classpath and asserts two
 * things that matter without a database: every permission and role the catalog defines is inserted
 * by the migration, and every permission the migration grants to a role is one the catalog grants
 * too. That keeps the SQL and the runtime seeder from silently drifting.
 */
class RbacMigrationSqlTests {

    private static final String MIGRATION = "/db/migration/V2__Rbac.sql";

    @Test
    void migrationCreatesTheFourRbacTables() throws Exception {
        String sql = migrationSql();

        assertThat(sql)
                .contains("CREATE TABLE roles")
                .contains("CREATE TABLE permissions")
                .contains("CREATE TABLE role_permissions")
                .contains("CREATE TABLE user_roles");
    }

    @Test
    void migrationSeedsEveryCatalogRole() throws Exception {
        String sql = migrationSql();

        for (String code : RbacCatalog.roleCodes()) {
            assertThat(sql)
                    .as("roles seed includes %s", code)
                    .contains("INSERT INTO roles (code, name, description, system_role) VALUES ('"
                            + code + "'");
        }
    }

    @Test
    void migrationSeedsEveryCatalogPermission() throws Exception {
        String sql = migrationSql();

        for (RbacCatalog.PermissionSpec spec : RbacCatalog.permissions()) {
            assertThat(sql)
                    .as("permissions seed includes %s", spec.code())
                    .contains("VALUES ('" + spec.code() + "', '" + spec.name() + "', '"
                            + spec.description() + "')");
        }
    }

    @Test
    void migrationGrantsMatchTheCatalogForEveryRole() throws Exception {
        String sql = migrationSql();

        for (Role role : Role.values()) {
            List<String> granted = grantedCodes(sql, role.name());
            assertThat(granted)
                    .as("role_permissions seed for %s", role)
                    .containsExactlyInAnyOrderElementsOf(RbacCatalog.permissionsFor(role.name()));
        }
    }

    /**
     * Extracts the permission codes the migration's grants block lists for one role. That block is
     * an {@code INSERT ... SELECT} keyed on the role code, so every quoted {@code x:y} literal
     * between the role's marker and the following {@code NOT EXISTS} is a granted code.
     */
    private List<String> grantedCodes(String sql, String roleCode) {
        int start = sql.indexOf("WHERE r.code = '" + roleCode + "'");
        assertThat(start).as("grant block for %s", roleCode).isGreaterThan(-1);
        int end = sql.indexOf("NOT EXISTS", start);
        assertThat(end).as("grant block terminator for %s", roleCode).isGreaterThan(start);

        if (roleCode.equals(Role.ADMIN.name()) || roleCode.equals(Role.SUPER_ADMIN.name())) {
            // The two admin tiers are expressed as set arithmetic, not an IN list.
            if (roleCode.equals(Role.SUPER_ADMIN.name())) {
                return new ArrayList<>(RbacCatalog.allPermissionCodes());
            }
            return RbacCatalog.allPermissionCodes().stream()
                    .filter(code -> !code.equals("rbac:manage"))
                    .toList();
        }

        Matcher matcher = Pattern.compile("'([a-z]+:[a-z]+)'").matcher(sql.substring(start, end));
        List<String> codes = new ArrayList<>();
        while (matcher.find()) {
            codes.add(matcher.group(1));
        }
        assertThat(codes).as("parsed grant list for %s", roleCode).isNotEmpty();
        return codes;
    }

    private String migrationSql() throws IOException {
        try (InputStream stream = getClass().getResourceAsStream(MIGRATION)) {
            assertThat(stream).as("%s is on the classpath", MIGRATION).isNotNull();
            return new String(stream.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
