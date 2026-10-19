package com.nhutruong.blood.shared.config;

import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.Refill;
import com.nhutruong.blood.shared.security.ClientIpResolver;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
@Order(1)
public class RateLimitingFilter extends OncePerRequestFilter {

    // General endpoints: 100 requests per minute
    private static final int GENERAL_TOKENS = 100;
    private static final Duration GENERAL_REFILL_TIME = Duration.ofMinutes(1);

    // Auth endpoints: 5 attempts per minute (stricter for brute force protection)
    private static final int AUTH_TOKENS = 5;
    private static final Duration AUTH_REFILL_TIME = Duration.ofMinutes(1);

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final Map<String, Bucket> authBuckets = new ConcurrentHashMap<>();
    private final ClientIpResolver clientIpResolver;
    private final boolean enabled;

    public RateLimitingFilter(
            ClientIpResolver clientIpResolver,
            @Value("${rate.limit.enabled:true}") boolean enabled
    ) {
        this.clientIpResolver = clientIpResolver;
        this.enabled = enabled;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        // Reports and probes must never be throttled by caller IP.
        String path = request.getRequestURI();
        return !enabled || path.startsWith("/actuator/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String path = request.getRequestURI();
        String clientIp = clientIpResolver.resolve(request);

        Bucket bucket = isAuthEndpoint(path)
                ? authBuckets.computeIfAbsent(clientIp, this::createAuthBucket)
                : buckets.computeIfAbsent(clientIp, this::createGeneralBucket);

        if (!bucket.tryConsume(1)) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType("application/json");
            response.setHeader("Retry-After", "60");
            response.getWriter().write(
                    "{\"success\":false,\"message\":\"Too many requests. Please try again later.\",\"data\":{\"code\":\"RATE_LIMIT_EXCEEDED\",\"retryAfter\":60}}"
            );
            return;
        }

        filterChain.doFilter(request, response);
    }

    private boolean isAuthEndpoint(String path) {
        return path.equals("/api/login")
                || path.equals("/api/register")
                || path.equals("/api/refresh")
                || path.startsWith("/api/auth/")
                || path.startsWith("/api/v1/auth/");
    }

    private Bucket createGeneralBucket(String key) {
        Bandwidth limit = Bandwidth.classic(GENERAL_TOKENS, Refill.greedy(GENERAL_TOKENS, GENERAL_REFILL_TIME));
        return Bucket.builder().addLimit(limit).build();
    }

    private Bucket createAuthBucket(String key) {
        Bandwidth limit = Bandwidth.classic(AUTH_TOKENS, Refill.greedy(AUTH_TOKENS, AUTH_REFILL_TIME));
        return Bucket.builder().addLimit(limit).build();
    }
}
