package com.nhutruong.blood.shared.web;

import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.shared.security.ClientIpResolver;
import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.annotation.Order;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Slf4j
@Component
@Order(2)
public class AuditContextFilter implements Filter {

    private final ClientIpResolver clientIpResolver;

    public AuditContextFilter(ClientIpResolver clientIpResolver) {
        this.clientIpResolver = clientIpResolver;
    }

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest httpRequest = (HttpServletRequest) request;
        try {
            String ip = clientIpResolver.resolve(httpRequest);
            String deviceId = resolveDeviceId(httpRequest);
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication != null && authentication.getPrincipal() instanceof User user) {
                AuditContext.set(user, ip, deviceId);
            } else {
                AuditContext.set(null, ip, deviceId);
            }
            chain.doFilter(request, response);
        } finally {
            AuditContext.clear();
        }
    }

    /**
     * Records an explicit client device header when present, otherwise falls back to a truncated
     * user agent so audit entries are still attributable to a device class.
     */
    private String resolveDeviceId(HttpServletRequest request) {
        String deviceId = request.getHeader("X-Device-ID");
        if (deviceId != null && !deviceId.isBlank()) {
            return deviceId.trim();
        }
        String userAgent = request.getHeader("User-Agent");
        if (userAgent == null || userAgent.isBlank()) {
            return null;
        }
        return userAgent.length() <= 200 ? userAgent : userAgent.substring(0, 200);
    }
}
