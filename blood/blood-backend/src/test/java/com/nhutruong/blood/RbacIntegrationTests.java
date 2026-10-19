package com.nhutruong.blood;

import com.jayway.jsonpath.JsonPath;
import com.nhutruong.blood.identity.application.EffectivePermissionService;
import com.nhutruong.blood.identity.application.RbacSeeder;
import com.nhutruong.blood.identity.domain.Permission;
import com.nhutruong.blood.identity.domain.RbacCatalog;
import com.nhutruong.blood.identity.domain.RbacRole;
import com.nhutruong.blood.identity.domain.Role;
import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.identity.domain.UserRole;
import com.nhutruong.blood.identity.domain.UserStatus;
import com.nhutruong.blood.identity.infrastructure.PermissionRepository;
import com.nhutruong.blood.identity.infrastructure.RbacRoleRepository;
import com.nhutruong.blood.identity.infrastructure.UserRepository;
import com.nhutruong.blood.identity.infrastructure.UserRoleRepository;
import com.nhutruong.blood.shared.domain.BloodGroup;
import com.nhutruong.blood.shared.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Verifies the RBAC data model introduced by {@code V2__Rbac.sql}: the built-in roles and
 * permissions are present and granted, a user's effective permissions resolve, the read endpoint
 * works for an authenticated caller, and it rejects unauthenticated ones.
 *
 * <p>The test harness runs with Flyway disabled, so {@code RbacSeeder} — seeded from the same
 * {@link RbacCatalog} the migration seeds from — is re-run per test to establish the rows. That
 * each seed row is also written by the migration is checked by {@link RbacMigrationSqlTests}.
 *
 * <p>Class-level {@code @Transactional} keeps the lazy {@code role.permissions} collection readable
 * after the seeder commits; Spring rolls the transaction back, so no rows leak into the shared H2.
 */
@Transactional
class RbacIntegrationTests extends AbstractIntegrationTest {

    private static final String VALID_PASSWORD = "Str0ngPassw0rd!";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private RbacSeeder rbacSeeder;

    @Autowired
    private RbacRoleRepository roleRepository;

    @Autowired
    private PermissionRepository permissionRepository;

    @Autowired
    private UserRoleRepository userRoleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EffectivePermissionService permissionService;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @Test
    void rolesAndPermissionsAreSeeded() {
        // The shared in-memory database starts empty, so re-establish the seed this test reads.
        rbacSeeder.seed();

        assertThat(rbacSeeder.getStartupRuns().get())
                .as("RbacSeeder must be wired as an ApplicationRunner")
                .isGreaterThan(0);

        assertThat(roleRepository.findAll())
                .extracting(RbacRole::getCode)
                .containsExactlyInAnyOrderElementsOf(RbacCatalog.roleCodes());

        assertThat(permissionRepository.findByCodeIn(RbacCatalog.allPermissionCodes()))
                .extracting(Permission::getCode)
                .containsExactlyInAnyOrderElementsOf(RbacCatalog.allPermissionCodes());
    }

    @Test
    void seededRolesCarryTheirCatalogPermissions() {
        rbacSeeder.seed();

        RbacRole superAdmin = roleRepository.findByCodeWithPermissions(Role.SUPER_ADMIN.name())
                .orElseThrow();
        assertThat(superAdmin.getPermissions())
                .extracting(Permission::getCode)
                .containsExactlyInAnyOrderElementsOf(RbacCatalog.allPermissionCodes());

        RbacRole donor = roleRepository.findByCodeWithPermissions(Role.DONOR.name()).orElseThrow();
        assertThat(donor.getPermissions())
                .extracting(Permission::getCode)
                .containsExactlyInAnyOrderElementsOf(RbacCatalog.permissionsFor(Role.DONOR.name()));

        RbacRole admin = roleRepository.findByCodeWithPermissions(Role.ADMIN.name()).orElseThrow();
        assertThat(admin.getPermissions())
                .extracting(Permission::getCode)
                .containsAll(RbacCatalog.allPermissionCodes().stream()
                        .filter(code -> !code.equals("rbac:manage"))
                        .toList())
                .doesNotContain("rbac:manage");

        assertThat(superAdmin.isSystemRole()).isTrue();
        assertThat(permissionRepository.count()).isEqualTo(RbacCatalog.permissions().size());
    }

    @Test
    void seedingIsIdempotent() {
        rbacSeeder.seed();
        long permissionsBefore = permissionRepository.count();
        long rolesBefore = roleRepository.count();
        long grantsBefore = countRolePermissionGrants();

        rbacSeeder.seed();

        assertThat(permissionRepository.count()).isEqualTo(permissionsBefore);
        assertThat(roleRepository.count()).isEqualTo(rolesBefore);
        assertThat(countRolePermissionGrants()).isEqualTo(grantsBefore);
    }

    @Test
    void aUsersEffectivePermissionsResolveFromEnumAndPersistedRoles() {
        rbacSeeder.seed();
        User donor = saveUser("rbac.donor@example.com", Role.DONOR);
        User staff = saveUser("rbac.staff@example.com", Role.STAFF);

        // Same account as a staff member is granted the ADMIN role as well: a persisted grant that
        // widens, never narrows, the enum role's permissions.
        RbacRole adminRole = roleRepository.findByCode(Role.ADMIN.name()).orElseThrow();
        userRoleRepository.save(new UserRole(staff, adminRole, "test"));

        List<String> donorPermissions = permissionService.effectivePermissions(donor);
        assertThat(donorPermissions)
                .containsExactlyInAnyOrderElementsOf(RbacCatalog.permissionsFor(Role.DONOR.name()));

        assertThat(permissionService.persistedPermissions(staff.getId()))
                .containsExactlyInAnyOrderElementsOf(RbacCatalog.permissionsFor(Role.ADMIN.name()));

        List<String> staffPermissions = permissionService.effectivePermissions(staff);
        assertThat(staffPermissions)
                .containsAll(RbacCatalog.permissionsFor(Role.STAFF.name()))
                .containsAll(RbacCatalog.permissionsFor(Role.ADMIN.name()));

        assertThat(permissionService.effectiveRoles(staff)).containsExactly("ADMIN", "STAFF");
        assertThat(permissionService.effectiveRoles(donor)).containsExactly("DONOR");
        assertThat(permissionService.hasPermission(staff.getId(), "rbac:read")).isTrue();
        assertThat(permissionService.hasPermission(donor.getId(), "rbac:read")).isFalse();
    }

    @Test
    void readOwnPermissionsEndpointReturnsTheCallersGrants() throws Exception {
        rbacSeeder.seed();
        User staff = saveUser("rbac.me@example.com", Role.STAFF);
        String token = tokenFor(staff);

        String body = mockMvc.perform(get("/api/rbac/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.roles").isArray())
                .andExpect(jsonPath("$.data.permissions").isArray())
                .andReturn()
                .getResponse()
                .getContentAsString();

        assertThat(JsonPath.<List<String>>read(body, "$.data.roles")).containsExactly("STAFF");
        assertThat(JsonPath.<List<String>>read(body, "$.data.authorities"))
                .containsExactly("ROLE_STAFF");
        assertThat(JsonPath.<List<String>>read(body, "$.data.permissions"))
                .containsExactlyInAnyOrderElementsOf(RbacCatalog.permissionsFor(Role.STAFF.name()));
        assertThat(JsonPath.<Integer>read(body, "$.data.userId")).isEqualTo(staff.getId().intValue());
    }

    @Test
    void readOwnPermissionsEndpointRejectsUnauthenticatedCallers() throws Exception {
        mockMvc.perform(get("/api/rbac/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.data.code").value("UNAUTHENTICATED"));
    }

    @Test
    void existingEnumBasedAuthorizationIsUnchanged() throws Exception {
        // The persisted RBAC model did not replace the enum: a donor still authenticates, /api/me
        // still reports the enum role, and a donor token is still forbidden from a
        // @PreAuthorize("hasRole('MEDICALCENTER')") endpoint.
        mockMvc.perform(post("/api/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "rbac.regression@example.com",
                                  "password": "%s",
                                  "confirmPassword": "%s",
                                  "firstName": "Regression",
                                  "lastName": "Donor",
                                  "bloodGroup": "O_POSITIVE"
                                }
                                """.formatted(VALID_PASSWORD, VALID_PASSWORD)))
                .andExpect(status().isOk());

        String login = mockMvc.perform(post("/api/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "rbac.regression@example.com",
                                  "password": "%s"
                                }
                                """.formatted(VALID_PASSWORD)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        String token = JsonPath.read(login, "$.data.accessToken");
        mockMvc.perform(get("/api/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("DONOR"))
                .andExpect(jsonPath("$.data.email").value("rbac.regression@example.com"));

        mockMvc.perform(post("/api/medicalcenter/locations")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Should Not Be Created",
                                  "address": "1 Nowhere Street"
                                }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.data.code").value("FORBIDDEN"));
    }

    private long countRolePermissionGrants() {
        return roleRepository.countPermissionGrants();
    }

    private User saveUser(String email, Role role) {
        User user = new User();
        user.setEmail(email);
        user.setPassword("not-used-in-this-test");
        user.setFirstName("Rbac");
        user.setLastName(role.name());
        user.setBloodGroup(BloodGroup.O_POSITIVE);
        user.setRole(role);
        user.setStatus(UserStatus.ACTIVE);
        return userRepository.save(user);
    }

    private String tokenFor(User user) {
        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());
        return jwtTokenProvider.generateToken(authentication);
    }
}
