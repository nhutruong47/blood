package com.nhutruong.blood.shared.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;

/**
 * Resolves the client IP address for rate limiting and audit records.
 *
 * <p>Forwarding headers ({@code X-Forwarded-For}, {@code X-Real-IP}) are only honoured when the
 * direct peer is a configured trusted proxy. Otherwise any caller could spoof its own address and
 * bypass per-IP limits, so untrusted peers are resolved to their socket address.
 */
@Component
public class ClientIpResolver {

    private final List<String> trustedProxies;

    public ClientIpResolver(
            @Value("${app.security.trusted-proxies:127.0.0.1,::1,0:0:0:0:0:0:0:1}") String trustedProxies
    ) {
        this.trustedProxies = Arrays.stream(trustedProxies.split(","))
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .toList();
    }

    public String resolve(HttpServletRequest request) {
        String remoteAddress = request.getRemoteAddr();
        if (!isTrustedProxy(remoteAddress)) {
            return remoteAddress;
        }

        // X-Forwarded-For is an append list: proxies add on the right, so the right-most entry that
        // is not itself a trusted proxy is the closest address we can attribute the caller to.
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            List<String> hops = Arrays.stream(forwardedFor.split(","))
                    .map(String::trim)
                    .filter(value -> !value.isEmpty())
                    .toList();
            for (int index = hops.size() - 1; index >= 0; index--) {
                String hop = hops.get(index);
                if (!isTrustedProxy(hop)) {
                    return hop;
                }
            }
            return hops.isEmpty() ? remoteAddress : hops.get(0);
        }

        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }

        return remoteAddress;
    }

    private boolean isTrustedProxy(String address) {
        if (address == null || address.isBlank()) {
            return false;
        }
        return trustedProxies.stream().anyMatch(trusted -> matches(address, trusted));
    }

    private boolean matches(String address, String trusted) {
        if (!trusted.contains("/")) {
            return trusted.equalsIgnoreCase(address);
        }

        try {
            int prefixLength = Integer.parseInt(trusted.substring(trusted.indexOf('/') + 1));
            byte[] candidate = java.net.InetAddress.getByName(address).getAddress();
            byte[] network = java.net.InetAddress.getByName(trusted.substring(0, trusted.indexOf('/'))).getAddress();
            if (candidate.length != network.length || prefixLength < 0 || prefixLength > candidate.length * 8) {
                return false;
            }
            int fullBytes = prefixLength / 8;
            for (int index = 0; index < fullBytes; index++) {
                if (candidate[index] != network[index]) {
                    return false;
                }
            }
            int remainingBits = prefixLength % 8;
            if (remainingBits == 0) {
                return true;
            }
            int mask = 0xFF << (8 - remainingBits);
            return (candidate[fullBytes] & mask) == (network[fullBytes] & mask);
        } catch (Exception exception) {
            return false;
        }
    }
}
