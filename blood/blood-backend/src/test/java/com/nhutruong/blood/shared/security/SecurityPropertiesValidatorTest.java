package com.nhutruong.blood.shared.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Guards the production startup contract from docs/PRODUCTION_LAUNCH_ROADMAP.md S-7: the app must
 * fail closed when the JWT secret is missing, too short, or a documented example value.
 */
class SecurityPropertiesValidatorTest {

    private static final String STRONG_SECRET =
            "5f3a9c1e7b2d4086af1357ce90d4b26e18c7a5f39d0e4b6178ac2d3f9e5b1086";

    private MockEnvironment production() {
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles("prod");
        return environment;
    }

    private MockEnvironment development() {
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles("local");
        return environment;
    }

    @Test
    void rejectsMissingSecretInProduction() {
        SecurityPropertiesValidator validator = new SecurityPropertiesValidator("", false, production());
        assertThatThrownBy(validator::validate)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("app.jwt-secret is not set");
    }

    @Test
    void rejectsMissingSecretInAnyProfile() {
        // A blank secret is not merely weak, it is unusable: no JWT could ever be validated. The
        // check must therefore not be gated on the production profile.
        SecurityPropertiesValidator validator = new SecurityPropertiesValidator("", false, development());
        assertThatThrownBy(validator::validate)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("app.jwt-secret is not set");
    }

    @Test
    void rejectsWhitespaceOnlySecret() {
        SecurityPropertiesValidator validator = new SecurityPropertiesValidator("   ", false, development());
        assertThatThrownBy(validator::validate)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("app.jwt-secret is not set");
    }

    @Test
    void rejectsLocalDevelopmentSecretInProduction() {
        // The committed value in application-local.properties must not be usable in production.
        SecurityPropertiesValidator validator = new SecurityPropertiesValidator(
                "local-development-only-secret-key-32b+", false, production());
        assertThatThrownBy(validator::validate)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("documented example value");
    }

    @Test
    void rejectsShortSecretInProduction() {
        SecurityPropertiesValidator validator = new SecurityPropertiesValidator("too-short", false, production());
        assertThatThrownBy(validator::validate)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("app.jwt-secret must be at least");
    }

    @Test
    void rejectsDocumentedExampleSecretInProduction() {
        String example = "your-super-secret-key-that-is-at-least-32-characters-long-change-in-production";
        SecurityPropertiesValidator validator = new SecurityPropertiesValidator(example, false, production());
        assertThatThrownBy(validator::validate)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("documented example value");
    }

    @Test
    void acceptsStrongSecretInProduction() {
        SecurityPropertiesValidator validator = new SecurityPropertiesValidator(STRONG_SECRET, false, production());
        assertThatCode(validator::validate).doesNotThrowAnyException();
    }

    @Test
    void toleratesWeakSecretOutsideProduction() {
        SecurityPropertiesValidator validator = new SecurityPropertiesValidator("too-short", false, development());
        assertThatCode(validator::validate).doesNotThrowAnyException();
    }

    @Test
    void rejectIsLoggedButNotFatalOutsideProductionForExampleSecret() {
        String example = "your-super-secret-key-that-is-at-least-32-characters-long-change-in-production";
        SecurityPropertiesValidator validator = new SecurityPropertiesValidator(example, false, development());
        assertThatCode(validator::validate).doesNotThrowAnyException();
    }

    @Test
    void explicitEscapeHatchAllowsWeakSecretInProduction() {
        SecurityPropertiesValidator validator = new SecurityPropertiesValidator("too-short", true, production());
        assertThatCode(validator::validate).doesNotThrowAnyException();
    }
}
