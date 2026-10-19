package com.nhutruong.blood.identity.application;

import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.identity.infrastructure.RefreshTokenRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Revokes every stored refresh token for a user in its own committed transaction.
 *
 * <p>This lives in a separate bean on purpose. Reuse detection happens inside the refresh
 * transaction that then throws so the caller sees 401; a plain delete there would be rolled back
 * with the exception and the attacker's rotated token would keep working. A
 * {@link Propagation#REQUIRES_NEW} boundary guarantees the revocation survives the throw.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class RefreshTokenRevoker {

    private final RefreshTokenRepository refreshTokenRepository;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public int revokeAllFor(User user) {
        if (user == null) {
            return 0;
        }
        int deleted = refreshTokenRepository.deleteByUser(user);
        log.warn("Revoked {} refresh token(s) for user {}", deleted, user.getId());
        return deleted;
    }
}
