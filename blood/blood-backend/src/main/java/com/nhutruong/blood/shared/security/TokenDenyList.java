package com.nhutruong.blood.shared.security;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory deny list for access tokens that were explicitly revoked before their natural expiry
 * (currently logout).
 *
 * <p>Access tokens are stateless, so a token stays cryptographically valid until {@code exp}. This
 * list closes that window for the common revoke case. It is process-local: a multi-instance
 * deployment needs a shared store (Redis) behind this same interface.
 */
@Component
public class TokenDenyList {

    private static final int PURGE_THRESHOLD = 512;

    private final Map<String, Instant> revokedTokens = new ConcurrentHashMap<>();

    public void revoke(String tokenId, Instant expiresAt) {
        if (tokenId == null || tokenId.isBlank()) {
            return;
        }
        if (revokedTokens.size() > PURGE_THRESHOLD) {
            purgeExpired();
        }
        revokedTokens.put(tokenId, expiresAt == null ? Instant.now() : expiresAt);
    }

    public boolean isRevoked(String tokenId) {
        if (tokenId == null || tokenId.isBlank()) {
            return false;
        }
        Instant expiresAt = revokedTokens.get(tokenId);
        if (expiresAt == null) {
            return false;
        }
        if (expiresAt.isBefore(Instant.now())) {
            revokedTokens.remove(tokenId);
            return false;
        }
        return true;
    }

    private void purgeExpired() {
        Instant now = Instant.now();
        revokedTokens.entrySet().removeIf(entry -> entry.getValue().isBefore(now));
    }
}
