package com.nhutruong.blood;

import com.nhutruong.blood.identity.domain.Role;
import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.identity.domain.UserProfile;
import com.nhutruong.blood.identity.domain.UserStatus;
import com.nhutruong.blood.identity.infrastructure.UserProfileRepository;
import com.nhutruong.blood.identity.infrastructure.UserRepository;
import com.nhutruong.blood.shared.domain.BloodGroup;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static org.assertj.core.api.Assertions.assertThat;

class VietnameseTextRoundTripTests extends AbstractIntegrationTest {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserProfileRepository userProfileRepository;

    @Test
    void preservesVietnameseNameAndAddressThroughEntityPersistence() {
        User user = new User();
        user.setEmail("unicode-round-trip@example.test");
        user.setPassword("test-password-hash");
        user.setFirstName("Nguyễn");
        user.setLastName("Văn Ơn");
        user.setBloodGroup(BloodGroup.O_POSITIVE);
        user.setRole(Role.DONOR);
        user.setStatus(UserStatus.ACTIVE);
        User savedUser = userRepository.saveAndFlush(user);

        UserProfile profile = new UserProfile();
        profile.setUser(savedUser);
        profile.setAddress("Bệnh viện Chợ Rẫy");
        UserProfile savedProfile = userProfileRepository.saveAndFlush(profile);

        User reloadedUser = userRepository.findById(savedUser.getId()).orElseThrow();
        UserProfile reloadedProfile = userProfileRepository.findById(savedProfile.getId()).orElseThrow();

        assertThat(reloadedUser.getFirstName()).isEqualTo("Nguyễn");
        assertThat(reloadedUser.getLastName()).isEqualTo("Văn Ơn");
        assertThat(reloadedProfile.getAddress()).isEqualTo("Bệnh viện Chợ Rẫy");
    }
}
