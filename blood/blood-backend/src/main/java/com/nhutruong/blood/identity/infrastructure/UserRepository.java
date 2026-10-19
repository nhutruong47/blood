package com.nhutruong.blood.identity.infrastructure;

import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.identity.domain.Role;
import com.nhutruong.blood.shared.domain.BloodGroup;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findByRoleAndBloodGroup(Role role, BloodGroup bloodGroup);

    List<User> findByRoleAndBloodGroupIn(Role role, java.util.Collection<BloodGroup> bloodGroups);
}
