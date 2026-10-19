package com.nhutruong.blood.identity.api;

import com.nhutruong.blood.audit.application.AuditService;
import com.nhutruong.blood.audit.domain.AuditAction;
import com.nhutruong.blood.identity.application.AuthService;
import com.nhutruong.blood.identity.application.RefreshTokenService;
import com.nhutruong.blood.identity.application.dto.CurrentUserResponse;
import com.nhutruong.blood.identity.application.dto.ForgotPasswordRequest;
import com.nhutruong.blood.identity.application.dto.LoginRequest;
import com.nhutruong.blood.identity.application.dto.LoginResponse;
import com.nhutruong.blood.identity.application.dto.RegisterRequest;
import com.nhutruong.blood.identity.application.dto.TokenRefreshRequest;
import com.nhutruong.blood.identity.domain.RefreshToken;
import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.shared.api.ApiResponse;
import com.nhutruong.blood.shared.exception.BusinessException;
import com.nhutruong.blood.shared.exception.ErrorCode;
import com.nhutruong.blood.shared.security.JwtTokenProvider;
import com.nhutruong.blood.shared.security.TokenDenyList;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api")
public class AuthController {
    private final AuthService authService;
    private final RefreshTokenService refreshTokenService;
    private final JwtTokenProvider jwtTokenProvider;
    private final TokenDenyList tokenDenyList;
    private final AuditService auditService;

    public AuthController(
            AuthService authService,
            RefreshTokenService refreshTokenService,
            JwtTokenProvider jwtTokenProvider,
            TokenDenyList tokenDenyList,
            AuditService auditService
    ) {
        this.authService = authService;
        this.refreshTokenService = refreshTokenService;
        this.jwtTokenProvider = jwtTokenProvider;
        this.tokenDenyList = tokenDenyList;
        this.auditService = auditService;
    }

    @PostMapping("/register")
    public ApiResponse<CurrentUserResponse> register(@Valid @RequestBody RegisterRequest request) {
        User user = authService.registerDonor(request);
        auditService.record(user, AuditAction.CREATE, "User", user.getId(), "Donor registered");
        return ApiResponse.success("Registration successful", CurrentUserResponse.from(user));
    }

    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        AuthService.AuthenticatedLogin authenticated = authService.login(request);
        User user = authenticated.user();
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(user.getId());
        auditService.record(user, AuditAction.LOGIN, "User", user.getId(), "User signed in");

        LoginResponse response = new LoginResponse(
                authenticated.accessToken(),
                refreshToken.getToken(),
                CurrentUserResponse.from(user),
                authService.redirectFor(user.getRole())
        );
        return ApiResponse.success("Login successful", response);
    }

    @PostMapping("/forgot-password")
    public ApiResponse<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        authService.requestPasswordReset(request.email());
        return ApiResponse.success("If that email exists, a reset link has been sent.", null);
    }

    /**
     * Rotates the refresh token: the presented token is consumed and a new one is issued. Replaying
     * a rotated token is treated as reuse and revokes the whole family.
     */
    @PostMapping("/refresh")
    public ApiResponse<LoginResponse> refreshtoken(@Valid @RequestBody TokenRefreshRequest request) {
        RefreshTokenService.RotatedSession session = refreshTokenService.rotate(request.refreshToken());
        LoginResponse response = new LoginResponse(
                session.accessToken(),
                session.refreshToken(),
                CurrentUserResponse.from(session.user()),
                authService.redirectFor(session.user().getRole())
        );
        return ApiResponse.success("Token refreshed successfully", response);
    }

    @GetMapping("/me")
    public ApiResponse<CurrentUserResponse> me(@AuthenticationPrincipal User user) {
        if (user == null) {
            throw new BusinessException(ErrorCode.UNAUTHENTICATED);
        }
        return ApiResponse.success(CurrentUserResponse.from(user));
    }

    /**
     * Revokes the refresh token family and denies the presenting access token until its natural
     * expiry. Authentication is stateless, so there is no server-side session to invalidate.
     */
    @PostMapping("/logout")
    public ApiResponse<Void> logout(
            @AuthenticationPrincipal User user,
            @RequestHeader(name = "Authorization", required = false) String authorizationHeader
    ) {
        if (user != null) {
            try {
                refreshTokenService.deleteByUserId(user.getId());
            } catch (Exception exception) {
                log.warn("Could not delete refresh token during logout: {}", exception.getMessage());
            }
            auditService.record(user, AuditAction.LOGOUT, "User", user.getId(), "User signed out");
        }

        String accessToken = extractBearerToken(authorizationHeader);
        if (accessToken != null) {
            try {
                tokenDenyList.revoke(
                        jwtTokenProvider.getTokenId(accessToken),
                        jwtTokenProvider.getExpiration(accessToken)
                );
            } catch (Exception exception) {
                log.warn("Could not revoke access token during logout: {}", exception.getMessage());
            }
        }

        return ApiResponse.success("Logged out successfully", null);
    }

    private String extractBearerToken(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            return null;
        }
        return authorizationHeader.substring(7);
    }
}
