package com.nhutruong.blood;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;

/**
 * Shared base for integration tests that need a clean database.
 *
 * <p>The test profile shares one in-memory H2 instance across every test class, so rows written by
 * one class are visible to the next. Deleting tables in a hand-maintained FK-safe order has proven
 * fragile: every new {@code @ManyToOne} to {@code users} breaks whichever class forgot it. Instead
 * this resets every table the schema exposes, with referential integrity suspended for the
 * duration, so the cleanup cannot drift as the model grows.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class AbstractIntegrationTest {

    /**
     * H2 is case sensitive here because the test datasource sets {@code DATABASE_TO_UPPER=false}.
     * Standard identifiers must therefore be upper case while application tables stay lower case.
     */
    private static final String LIST_TABLES_SQL =
            "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES "
                    + "WHERE TABLE_SCHEMA = 'PUBLIC' AND TABLE_TYPE = 'BASE TABLE'";

    @Autowired
    protected JdbcTemplate jdbcTemplate;

    @BeforeEach
    void resetDatabase() {
        List<String> tables = jdbcTemplate.queryForList(LIST_TABLES_SQL, String.class);
        // Suspending referential integrity lets the tables be truncated in any order, so cleanup
        // never depends on a hand-maintained FK ordering.
        jdbcTemplate.execute("SET REFERENTIAL_INTEGRITY FALSE");
        try {
            for (String table : tables) {
                jdbcTemplate.execute("TRUNCATE TABLE \"" + table + "\"");
            }
        } finally {
            jdbcTemplate.execute("SET REFERENTIAL_INTEGRITY TRUE");
        }
    }
}
