package com.nhutruong.blood.shared.security;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/**
 * Validates security-critical configuration at startup so the application fails fast and closed
 * instead of silently running with a weak or missing secret.
 */
@Slf4j
@Component
public class SecurityPropertiesValidator {

    /** 256 bits is the minimum key length HMAC-SHA256 accepts. */
    static final int MIN_SECRET_BYTES = 32;

    private final String jwtSecret;
    private final Environment environment;
    private final boolean allowWeakSecret;

    public SecurityPropertiesValidator(
            @Value("${app.jwt-secret:}") String jwtSecret,
            @Value("${app.security.allow-weak-jwt-secret:false}") boolean allowWeakSecret,
            Environment environment
    ) {
        this.jwtSecret = jwtSecret;
        this.environment = environment;
        this.allowWeakSecret = allowWeakSecret;
    }

    @PostConstruct
    void validate() {
        boolean blank = jwtSecret == null || jwtSecret.isBlank();

        // A missing signing key is never tolerable: without it no JWT can be validated, so every
        // request would either fail or (worse) be accepted by a fallback key.
        if (blank) {
            throw new IllegalStateException(
                    "app.jwt-secret is not set. Provide JWT_SECRET in the environment before starting.");
        }

        int secretBytes = jwtSecret.getBytes(StandardCharsets.UTF_8).length;

        if (secretBytes < MIN_SECRET_BYTES) {
            String message = "app.jwt-secret must be at least " + MIN_SECRET_BYTES
                    + " bytes (256 bits) to sign HS256 tokens; configured value has " + secretBytes
                    + " bytes. Set JWT_SECRET in the environment.";
            if (isProduction() && !allowWeakSecret) {
                throw new IllegalStateException(message);
            }
            log.warn("{} Startup is only tolerated outside production profiles: {}",
                    message, Arrays.toString(environment.getActiveProfiles()));
        }

        if (isProduction() && isKnownInsecureDefault(jwtSecret)) {
            throw new IllegalStateException(
                    "app.jwt-secret is set to a documented example value. Generate a unique secret "
                            + "before running in production.");
        }

        log.info("Security configuration validated (profiles: {})",
                Arrays.toString(environment.getActiveProfiles()));
    }

    private boolean isProduction() {
        return Arrays.stream(environment.getActiveProfiles())
                .anyMatch(profile -> profile.equalsIgnoreCase("prod")
                        || profile.equalsIgnoreCase("production"));
    }

    private boolean isKnownInsecureDefault(String value) {
        if (value == null) {
            return false;
        }
        return value.contains("change-in-production")
                || value.contains("change-me")
                || value.contains("your-super-secret")
                // The committed secret in application-local.properties.
                || value.contains("local-development-only");
    }
}
