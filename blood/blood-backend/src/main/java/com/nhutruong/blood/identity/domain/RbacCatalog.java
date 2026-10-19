package com.nhutruong.blood.identity.domain;

import java.util.Arrays;
import java.util.Collections;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Java-side authority for the RBAC seed data: every permission code and the default permission
 * grant for each legacy {@link Role} constant.
 *
 * <p>{@code V2__Rbac.sql} carries the equivalent seed statements for a real database. The two are
 * kept in step because the integration-test harness runs with Flyway disabled and an empty schema,
 * so tests build the same rows through {@link RbacSeeder} from this catalog.
 * {@code RbacCatalogTests} fails if a {@link Role} constant is missing a grant, so adding a role to
 * the enum cannot silently leave the seed incomplete.
 */
public final class RbacCatalog {

    // Permission codes, grouped by the resource they guard.
    public static final String USER_READ = "user:read";
    public static final String USER_MANAGE = "user:manage";
    public static final String ORGANIZATION_READ = "organization:read";
    public static final String ORGANIZATION_MANAGE = "organization:manage";
    public static final String ORGANIZATION_VERIFY = "organization:verify";
    public static final String INVENTORY_READ = "inventory:read";
    public static final String INVENTORY_MANAGE = "inventory:manage";
    public static final String INVENTORY_RESERVE = "inventory:reserve";
    public static final String REQUEST_CREATE = "request:create";
    public static final String REQUEST_READ = "request:read";
    public static final String REQUEST_MANAGE = "request:manage";
    public static final String REQUEST_APPROVE = "request:approve";
    public static final String DONATION_REGISTER = "donation:register";
    public static final String DONATION_READ = "donation:read";
    public static final String DONATION_MANAGE = "donation:manage";
    public static final String SHIPMENT_READ = "shipment:read";
    public static final String SHIPMENT_MANAGE = "shipment:manage";
    public static final String NOTIFICATION_READ = "notification:read";
    public static final String AUDIT_READ = "audit:read";
    public static final String RBAC_READ = "rbac:read";
    public static final String RBAC_MANAGE = "rbac:manage";

    /** A permission definition: stable {@code code}, human {@code name}, explanatory text. */
    public record PermissionSpec(String code, String name, String description) {
    }

    private static final List<PermissionSpec> PERMISSIONS = List.of(
            spec(USER_READ, "Read user accounts", "View user accounts and their status"),
            spec(USER_MANAGE, "Manage user accounts", "Lock, unlock and edit user accounts"),
            spec(ORGANIZATION_READ, "Read organizations", "View organization records"),
            spec(ORGANIZATION_MANAGE, "Manage organizations", "Create and edit organizations"),
            spec(ORGANIZATION_VERIFY, "Verify organizations", "Verify, reject or suspend organizations"),
            spec(INVENTORY_READ, "Read blood inventory", "View blood units and their status"),
            spec(INVENTORY_MANAGE, "Manage blood inventory", "Collect, test, release and destroy blood units"),
            spec(INVENTORY_RESERVE, "Reserve blood units", "Reserve or release blood units for a request"),
            spec(REQUEST_CREATE, "Create blood requests", "Submit a new blood request"),
            spec(REQUEST_READ, "Read blood requests", "View blood requests"),
            spec(REQUEST_MANAGE, "Manage blood requests", "Update the triage and fulfilment state of a request"),
            spec(REQUEST_APPROVE, "Approve blood requests", "Approve or reject blood requests"),
            spec(DONATION_REGISTER, "Register donations", "Register for a donation appointment or campaign"),
            spec(DONATION_READ, "Read donations", "View donation registrations and schedules"),
            spec(DONATION_MANAGE, "Manage donations", "Record examinations and progress donation state"),
            spec(SHIPMENT_READ, "Read shipments", "View shipments and their checkpoints"),
            spec(SHIPMENT_MANAGE, "Manage shipments", "Dispatch, track and close shipments"),
            spec(NOTIFICATION_READ, "Read notifications", "View own notifications"),
            spec(AUDIT_READ, "Read the audit trail", "View recorded audit events"),
            spec(RBAC_READ, "Read roles and permissions", "View roles, permissions and role grants"),
            spec(RBAC_MANAGE, "Manage roles and permissions", "Grant and revoke roles and role permissions")
    );

    private static final Map<String, PermissionSpec> BY_CODE = indexByCode(PERMISSIONS);

    private static final Map<Role, String> ROLE_NAMES = roleNames();

    private RbacCatalog() {
    }

    /** Every permission definition, in declaration order. */
    public static List<PermissionSpec> permissions() {
        return PERMISSIONS;
    }

    public static PermissionSpec permission(String code) {
        return BY_CODE.get(code);
    }

    /** Every permission code, in declaration order. */
    public static Set<String> allPermissionCodes() {
        return Collections.unmodifiableSet(new LinkedHashSet<>(BY_CODE.keySet()));
    }

    /** Display name for a role code; falls back to the code itself for unknown roles. */
    public static String roleName(String roleCode) {
        if (roleCode == null) {
            return null;
        }
        try {
            return ROLE_NAMES.getOrDefault(Role.valueOf(roleCode), roleCode);
        } catch (IllegalArgumentException unknownRole) {
            return roleCode;
        }
    }

    /**
     * Default role -> permission codes, covering every {@link Role} constant. The two admin tiers
     * are derived from {@link #allPermissionCodes()} so a newly added permission reaches them
     * without editing this method.
     */
    public static Map<Role, Set<String>> rolePermissions() {
        Map<Role, Set<String>> grants = new EnumMap<>(Role.class);

        grants.put(Role.DONOR, setOf(
                DONATION_REGISTER, DONATION_READ, REQUEST_READ, NOTIFICATION_READ));
        grants.put(Role.RECIPIENT, setOf(
                REQUEST_CREATE, REQUEST_READ, DONATION_READ, NOTIFICATION_READ));
        grants.put(Role.HOSPITAL, setOf(
                USER_READ, ORGANIZATION_READ, INVENTORY_READ, INVENTORY_RESERVE, REQUEST_CREATE,
                REQUEST_READ, REQUEST_MANAGE, DONATION_READ, SHIPMENT_READ, NOTIFICATION_READ));
        grants.put(Role.MEDICALCENTER, setOf(
                USER_READ, ORGANIZATION_READ, ORGANIZATION_MANAGE, INVENTORY_READ,
                INVENTORY_MANAGE, INVENTORY_RESERVE, REQUEST_CREATE, REQUEST_READ, REQUEST_MANAGE,
                DONATION_READ, SHIPMENT_READ, NOTIFICATION_READ));
        grants.put(Role.STAFF, setOf(
                INVENTORY_READ, INVENTORY_MANAGE, INVENTORY_RESERVE, REQUEST_READ, REQUEST_APPROVE,
                DONATION_READ, DONATION_MANAGE, SHIPMENT_READ, SHIPMENT_MANAGE,
                NOTIFICATION_READ));
        grants.put(Role.MEDICAL_STAFF, setOf(
                INVENTORY_READ, REQUEST_READ, DONATION_READ, DONATION_MANAGE, NOTIFICATION_READ));
        grants.put(Role.LAB_STAFF, setOf(
                INVENTORY_READ, INVENTORY_MANAGE, DONATION_READ, NOTIFICATION_READ));
        grants.put(Role.COURIER, setOf(SHIPMENT_READ, SHIPMENT_MANAGE, NOTIFICATION_READ));
        grants.put(Role.VOLUNTEER, setOf(DONATION_READ, REQUEST_READ, NOTIFICATION_READ));

        // Admin keeps everything except the power to mint the highest privilege level.
        Set<String> adminGrants = new LinkedHashSet<>(allPermissionCodes());
        adminGrants.remove(RBAC_MANAGE);
        grants.put(Role.ADMIN, Collections.unmodifiableSet(adminGrants));
        grants.put(Role.SUPER_ADMIN, allPermissionCodes());
        return grants;
    }

    /** Permissions granted to a role code, or empty when the code is not a known role. */
    public static Set<String> permissionsFor(String roleCode) {
        if (roleCode == null) {
            return Set.of();
        }
        try {
            return rolePermissions().getOrDefault(Role.valueOf(roleCode), Set.of());
        } catch (IllegalArgumentException unknownRole) {
            return Set.of();
        }
    }

    /** Every role code the catalog seeds, taken from the {@link Role} enum. */
    public static List<String> roleCodes() {
        return Arrays.stream(Role.values()).map(Enum::name).toList();
    }

    private static Map<Role, String> roleNames() {
        Map<Role, String> names = new EnumMap<>(Role.class);
        names.put(Role.DONOR, "Donor");
        names.put(Role.RECIPIENT, "Recipient");
        names.put(Role.HOSPITAL, "Hospital");
        names.put(Role.MEDICALCENTER, "Medical Center");
        names.put(Role.STAFF, "Staff");
        names.put(Role.MEDICAL_STAFF, "Medical Staff");
        names.put(Role.LAB_STAFF, "Laboratory Staff");
        names.put(Role.COURIER, "Courier");
        names.put(Role.VOLUNTEER, "Volunteer");
        names.put(Role.ADMIN, "Administrator");
        names.put(Role.SUPER_ADMIN, "Super Administrator");
        return Collections.unmodifiableMap(names);
    }

    private static PermissionSpec spec(String code, String name, String description) {
        return new PermissionSpec(code, name, description);
    }

    private static Map<String, PermissionSpec> indexByCode(List<PermissionSpec> specs) {
        Map<String, PermissionSpec> index = new LinkedHashMap<>();
        for (PermissionSpec spec : specs) {
            index.put(spec.code(), spec);
        }
        return Collections.unmodifiableMap(index);
    }

    private static Set<String> setOf(String... codes) {
        return Collections.unmodifiableSet(new LinkedHashSet<>(List.of(codes)));
    }
}
