package com.nhutruong.blood.donation.api;

import com.nhutruong.blood.donation.application.DonationService;
import com.nhutruong.blood.donation.application.EligibilityService;
import com.nhutruong.blood.donation.application.dto.AppointmentResponse;
import com.nhutruong.blood.donation.application.dto.CreateAppointmentRequest;
import com.nhutruong.blood.donation.application.dto.DonationRegistrationResponse;
import com.nhutruong.blood.donation.application.dto.EligibilityCheckRequest;
import com.nhutruong.blood.donation.application.dto.EligibilityCheckResponse;
import com.nhutruong.blood.donation.application.dto.RegisterDonationRequest;
import com.nhutruong.blood.donation.domain.DonationRegistration;
import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.shared.api.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/donate")
public class DonationController {
    private final DonationService donationService;
    private final EligibilityService eligibilityService;

    public DonationController(DonationService donationService, EligibilityService eligibilityService) {
        this.donationService = donationService;
        this.eligibilityService = eligibilityService;
    }

    @PostMapping("/eligibility-check")
    public ApiResponse<EligibilityCheckResponse> checkEligibility(
            @Valid @RequestBody EligibilityCheckRequest request
    ) {
        return ApiResponse.success("Eligibility checked", eligibilityService.check(request));
    }

    @PostMapping("/appointments")
    @PreAuthorize("hasRole('DONOR')")
    public ApiResponse<AppointmentResponse> createAppointment(
            @Valid @RequestBody CreateAppointmentRequest request,
            @AuthenticationPrincipal User donor
    ) {
        return ApiResponse.success("Appointment booked",
                AppointmentResponse.from(donationService.createAppointment(request, donor)));
    }

    @GetMapping("/my-appointments")
    @PreAuthorize("hasRole('DONOR')")
    public ApiResponse<java.util.List<AppointmentResponse>> getMyAppointments(@AuthenticationPrincipal User donor) {
        return ApiResponse.success(donationService.getMyAppointments(donor));
    }

    @GetMapping("/queue")
    @PreAuthorize("hasAnyRole('STAFF', 'MEDICALCENTER', 'ADMIN', 'MEDICAL_STAFF')")
    public ApiResponse<java.util.List<AppointmentResponse>> getTodayQueue(
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) java.time.LocalDate date,
            @RequestParam(required = false) String medicalCenterName
    ) {
        return ApiResponse.success(donationService.getQueue(date, medicalCenterName));
    }

    @PostMapping("/registrations/{id}/check-in")
    @PreAuthorize("hasAnyRole('STAFF', 'MEDICALCENTER', 'ADMIN', 'MEDICAL_STAFF')")
    public ApiResponse<AppointmentResponse> checkIn(
            @PathVariable Long id,
            @AuthenticationPrincipal User staff
    ) {
        return ApiResponse.success("Donor checked in successfully", donationService.checkIn(id, staff));
    }

    @PostMapping("/register")
    @PreAuthorize("hasRole('DONOR')")
    public ApiResponse<DonationRegistrationResponse> registerDonation(
            @Valid @RequestBody RegisterDonationRequest request,
            @AuthenticationPrincipal User donor
    ) {
        DonationRegistration registration = donationService.registerDonation(request, donor);
        return ApiResponse.success(
                "Donation registration submitted",
                DonationRegistrationResponse.from(registration)
        );
    }
}
