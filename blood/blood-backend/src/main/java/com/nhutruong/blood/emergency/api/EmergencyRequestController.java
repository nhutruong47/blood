package com.nhutruong.blood.emergency.api;

import com.nhutruong.blood.emergency.application.EmergencyRequestService;
import com.nhutruong.blood.emergency.application.dto.CreateEmergencyRequest;
import com.nhutruong.blood.emergency.application.dto.EmergencyRequestResponse;
import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.shared.api.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/emergency-requests")
public class EmergencyRequestController {
    private final EmergencyRequestService emergencyRequestService;

    public EmergencyRequestController(EmergencyRequestService emergencyRequestService) {
        this.emergencyRequestService = emergencyRequestService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('HOSPITAL', 'MEDICALCENTER')")
    public ApiResponse<EmergencyRequestResponse> create(
            @Valid @RequestBody CreateEmergencyRequest request,
            @AuthenticationPrincipal User hospital
    ) {
        return ApiResponse.success("Emergency request accepted", emergencyRequestService.create(request, hospital));
    }
}
