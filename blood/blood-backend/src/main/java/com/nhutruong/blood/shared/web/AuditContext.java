package com.nhutruong.blood.shared.web;

import com.nhutruong.blood.identity.domain.User;
import org.slf4j.MDC;

/**
 * Per-request audit metadata (actor, role, source IP, caller device) carried on the MDC so it is
 * available to services that write audit events without threading a request object through every
 * call. Also lands in the log pattern via the same keys.
 */
public final class AuditContext {
    public static final String USER_ID = "auditUserId";
    public static final String USER_ROLE = "auditUserRole";
    public static final String IP_ADDRESS = "auditIp";
    public static final String DEVICE_ID = "auditDeviceId";

    private AuditContext() {
    }

    public static void set(User user, String ip) {
        set(user, ip, null);
    }

    public static void set(User user, String ip, String deviceId) {
        if (user != null) {
            MDC.put(USER_ID, String.valueOf(user.getId()));
            if (user.getRole() != null) {
                MDC.put(USER_ROLE, user.getRole().name());
            }
        }
        if (ip != null) {
            MDC.put(IP_ADDRESS, ip);
        }
        if (deviceId != null) {
            MDC.put(DEVICE_ID, deviceId);
        }
    }

    public static String currentUserId() {
        return MDC.get(USER_ID);
    }

    public static String currentRole() {
        return MDC.get(USER_ROLE);
    }

    public static String currentIpAddress() {
        return MDC.get(IP_ADDRESS);
    }

    public static String currentDeviceId() {
        return MDC.get(DEVICE_ID);
    }

    public static void clear() {
        MDC.remove(USER_ID);
        MDC.remove(USER_ROLE);
        MDC.remove(IP_ADDRESS);
        MDC.remove(DEVICE_ID);
    }
}
