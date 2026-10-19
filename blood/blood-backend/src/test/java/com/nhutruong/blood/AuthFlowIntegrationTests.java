package com.nhutruong.blood;

import com.jayway.jsonpath.JsonPath;
import com.nhutruong.blood.audit.infrastructure.AuditEventRepository;
import com.nhutruong.blood.identity.infrastructure.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Phase 1 acceptance criteria from docs/PRODUCTION_LAUNCH_ROADMAP.md:
 * register/login, refresh rotation with replay detection, logout revocation, and the
 * authenticated-vs-forbidden status contract (401 for unauthenticated, 403 for forbidden).
 */
class AuthFlowIntegrationTests extends AbstractIntegrationTest {

    private static final String VALID_PASSWORD = "Str0ngPassw0rd!";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AuditEventRepository auditEventRepository;


    @Test
    void registerLoginAndReadCurrentUser() throws Exception {
        register("donor.flow@example.com");

        String loginResponse = login("donor.flow@example.com");
        String accessToken = JsonPath.read(loginResponse, "$.data.accessToken");

        assertThat(JsonPath.<String>read(loginResponse, "$.data.refreshToken")).isNotBlank();

        mockMvc.perform(get("/api/me").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("donor.flow@example.com"))
                .andExpect(jsonPath("$.data.role").value("DONOR"));
    }

    @Test
    void loginPersistsAnAuditEventForTheActor() throws Exception {
        register("audited@example.com");
        login("audited@example.com");

        List<com.nhutruong.blood.audit.domain.AuditEvent> events = auditEventRepository.findAll();
        assertThat(events)
                .anySatisfy(event -> {
                    assertThat(event.getAction().name()).isEqualTo("LOGIN");
                    assertThat(event.getActorId()).isNotNull();
                });
    }

    @Test
    void refreshRotatesTheTokenAndRejectsReplay() throws Exception {
        register("rotate@example.com");

        String firstRefresh = JsonPath.read(login("rotate@example.com"), "$.data.refreshToken");

        String rotated = mockMvc.perform(post("/api/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"%s\"}".formatted(firstRefresh)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        String secondRefresh = JsonPath.read(rotated, "$.data.refreshToken");
        assertThat(secondRefresh).isNotEqualTo(firstRefresh);

        // Replaying the consumed token must be refused and must revoke the whole family.
        mockMvc.perform(post("/api/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"%s\"}".formatted(firstRefresh)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));

        mockMvc.perform(post("/api/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"%s\"}".formatted(secondRefresh)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutRevokesRefreshTokenAndAccessToken() throws Exception {
        register("logout@example.com");
        String loginResponse = login("logout@example.com");
        String accessToken = JsonPath.read(loginResponse, "$.data.accessToken");
        String refreshToken = JsonPath.read(loginResponse, "$.data.refreshToken");

        mockMvc.perform(post("/api/logout").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"%s\"}".formatted(refreshToken)))
                .andExpect(status().isUnauthorized());

        // The same access token must no longer authenticate until its natural expiry.
        mockMvc.perform(get("/api/me").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void unauthenticatedRequestsGet401AndForbiddenRequestsGet403() throws Exception {
        mockMvc.perform(get("/api/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.data.code").value("UNAUTHENTICATED"));

        // A donor holds a valid token but lacks the MEDICALCENTER role this endpoint requires.
        register("forbidden@example.com");
        String donorToken = JsonPath.read(login("forbidden@example.com"), "$.data.accessToken");

        mockMvc.perform(post("/api/medicalcenter/locations")
                        .header("Authorization", "Bearer " + donorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Unauthorized Center",
                                  "address": "1 Nowhere Street"
                                }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.data.code").value("FORBIDDEN"));
    }

    @Test
    void aForgedSignatureIsRejected() throws Exception {
        register("forged@example.com");
        String accessToken = JsonPath.read(login("forged@example.com"), "$.data.accessToken");

        String forged = accessToken.substring(0, accessToken.lastIndexOf('.') + 1)
                + "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

        mockMvc.perform(get("/api/me").header("Authorization", "Bearer " + forged))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void concurrentRegistrationOfTheSameEmailPersistsOneUser() throws Exception {
        int attempts = 8;
        java.util.concurrent.ExecutorService executor = java.util.concurrent.Executors.newFixedThreadPool(attempts);
        java.util.concurrent.CountDownLatch startGate = new java.util.concurrent.CountDownLatch(1);
        List<java.util.concurrent.Future<Integer>> futures = new java.util.ArrayList<>();

        for (int index = 0; index < attempts; index++) {
            futures.add(executor.submit(() -> {
                startGate.await();
                return mockMvc.perform(post("/api/register")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(registerBody("race@example.com")))
                        .andReturn()
                        .getResponse()
                        .getStatus();
            }));
        }

        startGate.countDown();
        List<Integer> statuses = new java.util.ArrayList<>();
        for (java.util.concurrent.Future<Integer> future : futures) {
            statuses.add(future.get());
        }
        executor.shutdown();

        long created = statuses.stream().filter(status -> status == 200).count();
        assertThat(created).isEqualTo(1);
        assertThat(userRepository.findAll())
                .filteredOn(user -> "race@example.com".equals(user.getEmail()))
                .hasSize(1);
    }

    private void register(String email) throws Exception {
        mockMvc.perform(post("/api/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody(email)))
                .andExpect(status().isOk());
    }

    private String registerBody(String email) {
        return """
                {
                  "email": "%s",
                  "password": "%s",
                  "confirmPassword": "%s",
                  "firstName": "Test",
                  "lastName": "Donor",
                  "bloodGroup": "O_POSITIVE"
                }
                """.formatted(email, VALID_PASSWORD, VALID_PASSWORD);
    }

    private String login(String email) throws Exception {
        return mockMvc.perform(post("/api/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(email, VALID_PASSWORD)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
    }
}
