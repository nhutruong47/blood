package com.nhutruong.blood.identity.domain;

import com.nhutruong.blood.shared.domain.BaseAuditEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

/**
 * A long-lived credential exchanged at {@code /api/refresh} for a new access token.
 *
 * <p>A user may hold several rows over time; rotation marks the consumed row with
 * {@link #revokedAt} instead of deleting it so that replaying a rotated token can be detected.
 */
@Entity
@Table(
        name = "refresh_tokens",
        indexes = @Index(name = "idx_refresh_token_user", columnList = "user_id")
)
@Getter
@Setter
public class RefreshToken extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", referencedColumnName = "id", nullable = false)
    private User user;

    @Column(nullable = false, unique = true)
    private String token;

    @Column(nullable = false)
    private Instant expiryDate;

    /** Set when this token has been rotated away or explicitly revoked. */
    @Column(name = "revoked_at")
    private Instant revokedAt;

    public boolean isRevoked() {
        return revokedAt != null;
    }

    public boolean isExpired() {
        return expiryDate != null && expiryDate.isBefore(Instant.now());
    }
}
