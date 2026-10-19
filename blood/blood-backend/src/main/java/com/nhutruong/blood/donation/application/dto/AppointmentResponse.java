package com.nhutruong.blood.donation.application.dto;

import com.nhutruong.blood.donation.domain.DonationRegistration;

import java.time.LocalDateTime;

public record AppointmentResponse(
        Long id,
        String donorName,
        String bloodGroup,
        LocalDateTime appointmentDate,
        String locationName,
        String status,
        String medicalCenterName
) {
    public static AppointmentResponse from(DonationRegistration registration) {
        String donorName = registration.getDonor() == null
                ? null
                : registration.getDonor().getFirstName() + " " + registration.getDonor().getLastName();
        LocalDateTime dateTime = registration.getSchedule() != null && registration.getSchedule().getDonationTime() != null
                ? registration.getSchedule().getDonationTime()
                : (registration.getDonationDate() != null ? registration.getDonationDate().atStartOfDay() : null);
        return new AppointmentResponse(
                registration.getId(),
                donorName,
                registration.getBloodGroup() != null ? registration.getBloodGroup().name() : null,
                dateTime,
                registration.getMedicalCenterName(),
                registration.getStatus() != null ? registration.getStatus().name() : null,
                registration.getMedicalCenterName()
        );
    }
}
