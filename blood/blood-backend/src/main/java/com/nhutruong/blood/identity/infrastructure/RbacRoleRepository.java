package com.nhutruong.blood.identity.infrastructure;

import com.nhutruong.blood.identity.domain.RbacRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface RbacRoleRepository extends JpaRepository<RbacRole, Long> {

    Optional<RbacRole> findByCode(String code);

    boolean existsByCode(String code);

    /**
     * Loads a role with its permission grants in one query. Callers that read
     * {@link RbacRole#getPermissions()} outside a transaction must use this instead of
     * {@link #findByCode(String)}, which leaves the collection lazy.
     */
    @Query("select distinct r from RbacRole r left join fetch r.permissions where r.code = :code")
    Optional<RbacRole> findByCodeWithPermissions(@Param("code") String code);

    /**
     * Number of populated {@code role_permissions} rows. A JPQL query so Hibernate flushes pending
     * join-table inserts first; a raw JDBC count would race the flush.
     */
    @Query("select count(p) from RbacRole r join r.permissions p")
    long countPermissionGrants();
}
