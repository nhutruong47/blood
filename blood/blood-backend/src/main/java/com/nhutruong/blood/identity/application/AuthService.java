package com.nhutruong.blood.identity.application;

import com.nhutruong.blood.identity.application.dto.LoginRequest;
import com.nhutruong.blood.identity.application.dto.RegisterRequest;
import com.nhutruong.blood.identity.domain.Role;
import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.identity.domain.UserStatus;
import com.nhutruong.blood.identity.infrastructure.UserRepository;
import com.nhutruong.blood.shared.exception.BusinessException;
import com.nhutruong.blood.shared.exception.ErrorCode;
import com.nhutruong.blood.shared.security.JwtTokenProvider;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final UserProfileService userProfileService;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public AuthService(
            UserRepository userRepository,
            UserProfileService userProfileService,
            AuthenticationManager authenticationManager,
            JwtTokenProvider jwtTokenProvider
    ) {
        this.userRepository = userRepository;
        this.userProfileService = userProfileService;
        this.authenticationManager = authenticationManager;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Transactional
    public User registerDonor(RegisterRequest request) {
        if (!request.password().equals(request.confirmPassword())) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "Password confirmation does not match");
        }

        if (userRepository.existsByEmail(request.email())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Email is already registered");
        }

        User user = new User();
        user.setEmail(request.email().trim().toLowerCase());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setBloodGroup(request.bloodGroup());
        user.setRole(Role.DONOR);
        user.setStatus(UserStatus.ACTIVE);

        User saved = userRepository.save(user);
        userProfileService.createDefaultProfile(saved);
        return saved;
    }

    /**
     * Verifies the credentials and returns the authenticated user together with a freshly signed
     * access token. Callers must not read the identity out of {@link SecurityContextHolder}: the
     * login endpoint is public and the context is not a reliable carrier of the result.
     */
    @Transactional(readOnly = true)
    public AuthenticatedLogin login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email().trim().toLowerCase(), request.password())
        );

        User user = (User) authentication.getPrincipal();
        return new AuthenticatedLogin(jwtTokenProvider.generateToken(authentication), user);
    }

    /** Access token plus the principal it was issued for. */
    public record AuthenticatedLogin(String accessToken, User user) {
    }

    public String redirectFor(Role role) {
        return switch (role) {
            case ADMIN -> "/dashboardAdmin";
            case SUPER_ADMIN -> "/dashboardAdmin";
            case STAFF -> "/dashboardStaff";
            case MEDICAL_STAFF -> "/dashboardStaff";
            case LAB_STAFF -> "/dashboardStaff";
            case HOSPITAL -> "/dashboardHospital";
            case MEDICALCENTER -> "/dashboardMedicalcenter";
            case COURIER -> "/dashboardCourier";
            case VOLUNTEER -> "/dashboardVolunteer";
            case DONOR -> "/home";
            case RECIPIENT -> "/request-blood";
        };
    }

    @Transactional(readOnly = true)
    public void requestPasswordReset(String email) {
        String normalizedEmail = email.trim().toLowerCase();
        userRepository.findByEmail(normalizedEmail).ifPresent(user -> {
            // Email delivery can be plugged in here without changing the public API contract.
        });
    }
}
