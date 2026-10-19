package com.nhutruong.blood.identity.infrastructure;

import com.nhutruong.blood.identity.domain.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface UserRoleRepository extends JpaRepository<UserRole, Long> {

    List<UserRole> findByUserId(Long userId);

    boolean existsByUserIdAndRoleId(Long userId, Long roleId);

    /**
     * All permission codes granted to a user through persisted roles, across every role the user
     * holds. Distinct because two roles may grant the same permission.
     */
    @Query("""
            select distinct p.code
            from UserRole ur
            join ur.role r
            join r.permissions p
            where ur.user.id = :userId
            """)
    List<String> findPermissionCodesByUserId(@Param("userId") Long userId);
}
