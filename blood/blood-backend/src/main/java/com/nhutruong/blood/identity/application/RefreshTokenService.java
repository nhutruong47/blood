package com.nhutruong.blood.identity.application;

import com.nhutruong.blood.identity.domain.RefreshToken;
import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.identity.domain.UserStatus;
import com.nhutruong.blood.identity.infrastructure.RefreshTokenRepository;
import com.nhutruong.blood.identity.infrastructure.UserRepository;
import com.nhutruong.blood.shared.exception.BusinessException;
import com.nhutruong.blood.shared.exception.ErrorCode;
import com.nhutruong.blood.shared.security.JwtTokenProvider;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Slf4j
@Service
public class RefreshTokenService {

    @Value("${app.jwt-refresh-expiration-milliseconds:2592000000}")
    private Long refreshTokenDurationMs;

    private final RefreshTokenRepository refreshTokenRepository;
    private final UserRepository userRepository;
    private final JwtTokenProvider jwtTokenProvider;
    private final RefreshTokenRevoker refreshTokenRevoker;

    public RefreshTokenService(
            RefreshTokenRepository refreshTokenRepository,
            UserRepository userRepository,
            JwtTokenProvider jwtTokenProvider,
            RefreshTokenRevoker refreshTokenRevoker
    ) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.userRepository = userRepository;
        this.jwtTokenProvider = jwtTokenProvider;
        this.refreshTokenRevoker = refreshTokenRevoker;
    }

    /** Result of a successful refresh: the caller receives a fresh access token pair. */
    public record RotatedSession(String accessToken, String refreshToken, User user) {
    }

    @Transactional
    public RefreshToken createRefreshToken(Long userId) {
        User user = userRepository.findById(userId).orElseThrow(
                () -> new BusinessException(ErrorCode.VALIDATION_ERROR, "User not found")
        );
        return issueToken(user);
    }

    /**
     * Exchanges a refresh token for a new access token and a rotated refresh token.
     *
     * <p>Rotation invalidates the presented token. If an already-rotated token is presented again
     * the whole family is deleted, because a replay means the token leaked to a third party.
     */
    @Transactional
    public RotatedSession rotate(String presentedToken) {
        // The refresh endpoint is public; drop any cached principal from the security context.
        SecurityContextHolder.clearContext();

        RefreshToken stored = refreshTokenRepository.findByToken(presentedToken)
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHENTICATED,
                        "Refresh token is not in database!"));

        if (stored.isRevoked()) {
            log.warn("Refresh token replay detected for user {}; revoking all sessions",
                    stored.getUser() == null ? null : stored.getUser().getId());
            // Must run in its own committed transaction: this method is about to throw, which would
            // otherwise roll the revocation back and leave the leaked token usable.
            refreshTokenRevoker.revokeAllFor(stored.getUser());
            throw new BusinessException(ErrorCode.UNAUTHENTICATED,
                    "Refresh token has already been used. All sessions have been revoked.");
        }

        verifyExpiration(stored);

        User user = stored.getUser();
        stored.setRevokedAt(Instant.now());
        refreshTokenRepository.save(stored);

        RefreshToken replacement = issueToken(user);
        String accessToken = jwtTokenProvider.generateToken(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities())
        );

        log.info("Rotated refresh token for user {}", user.getId());
        return new RotatedSession(accessToken, replacement.getToken(), user);
    }

    @Transactional
    public RefreshToken verifyExpiration(RefreshToken token) {
        if (token.isExpired()) {
            refreshTokenRepository.delete(token);
            throw new BusinessException(ErrorCode.UNAUTHENTICATED,
                    "Refresh token expired. Please sign in again.");
        }
        if (token.getUser() == null || token.getUser().getStatus() != UserStatus.ACTIVE) {
            refreshTokenRepository.delete(token);
            throw new BusinessException(ErrorCode.UNAUTHENTICATED, "User account is not active.");
        }
        return token;
    }

    @Transactional
    public int deleteByUserId(Long userId) {
        if (userId == null) {
            return 0;
        }
        return userRepository.findById(userId)
                .map(refreshTokenRepository::deleteByUser)
                .orElse(0);
    }

    private RefreshToken issueToken(User user) {
        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setUser(user);
        refreshToken.setExpiryDate(Instant.now().plusMillis(refreshTokenDurationMs));
        refreshToken.setToken(UUID.randomUUID().toString());
        return refreshTokenRepository.save(refreshToken);
    }
}
