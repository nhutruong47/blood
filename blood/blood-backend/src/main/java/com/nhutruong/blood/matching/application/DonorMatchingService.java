package com.nhutruong.blood.matching.application;

import com.nhutruong.blood.bloodrequest.domain.BloodRequest;
import com.nhutruong.blood.donation.application.BloodCompatibilityService;
import com.nhutruong.blood.identity.domain.Role;
import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.identity.domain.UserProfile;
import com.nhutruong.blood.identity.infrastructure.UserProfileRepository;
import com.nhutruong.blood.identity.infrastructure.UserRepository;
import com.nhutruong.blood.matching.domain.DonorMatchRecommendation;
import com.nhutruong.blood.matching.infrastructure.DonorMatchRecommendationRepository;
import com.nhutruong.blood.shared.domain.BloodGroup;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
public class DonorMatchingService {
    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final DonorMatchRecommendationRepository recommendationRepository;
    private final BloodCompatibilityService bloodCompatibilityService;

    public DonorMatchingService(
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            DonorMatchRecommendationRepository recommendationRepository,
            BloodCompatibilityService bloodCompatibilityService
    ) {
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
        this.recommendationRepository = recommendationRepository;
        this.bloodCompatibilityService = bloodCompatibilityService;
    }

    @Transactional
    public List<DonorMatchRecommendation> recommend(BloodRequest bloodRequest, int limit) {
        List<BloodGroup> compatible = bloodCompatibilityService.getCompatibleDonorGroups(bloodRequest.getBloodGroup());
        if (compatible.isEmpty()) {
            compatible = List.of(bloodRequest.getBloodGroup());
        }

        List<User> candidates = userRepository.findByRoleAndBloodGroupIn(Role.DONOR, compatible);

        List<DonorMatchRecommendation> recommendations = candidates.stream()
                .map(donor -> recommendationFor(bloodRequest, donor))
                .filter(Optional::isPresent)
                .map(Optional::get)
                .sorted(Comparator.comparing(DonorMatchRecommendation::getPriorityScore).reversed())
                .limit(limit)
                .toList();

        return recommendationRepository.saveAll(recommendations);
    }

    private Optional<DonorMatchRecommendation> recommendationFor(BloodRequest bloodRequest, User donor) {
        Optional<UserProfile> profileOpt = userProfileRepository.findByUser(donor);

        int availabilityScore = 20;
        int healthScore = 20;
        Double distanceKm = null;
        String healthNote = "eligible to donate";

        if (profileOpt.isPresent()) {
            UserProfile profile = profileOpt.get();
            // Respect donor emergency opt-out
            if (!profile.isEmergencyAlertOptIn()) {
                return Optional.empty();
            }

            if (profile.getNextEligibleDate() != null && profile.getNextEligibleDate().isAfter(LocalDate.now())) {
                healthScore = 5;
                healthNote = "in deferral until " + profile.getNextEligibleDate();
            }

            if (bloodRequest.getLatitude() != null && bloodRequest.getLongitude() != null
                    && bloodRequest.getLatitude() != 0.0 && bloodRequest.getLongitude() != 0.0
                    && profile.getLatitude() != null && profile.getLongitude() != null
                    && profile.getLatitude() != 0.0 && profile.getLongitude() != 0.0) {
                distanceKm = calculateDistanceKm(
                        bloodRequest.getLatitude(), bloodRequest.getLongitude(),
                        profile.getLatitude(), profile.getLongitude()
                );
                if (distanceKm <= 10.0) {
                    availabilityScore = 30;
                } else if (distanceKm <= 25.0) {
                    availabilityScore = 20;
                } else if (distanceKm <= 50.0) {
                    availabilityScore = 10;
                } else {
                    availabilityScore = 5;
                }
            }
        }

        boolean exactGroup = donor.getBloodGroup() == bloodRequest.getBloodGroup();
        int bloodGroupScore = exactGroup ? 50 : 40;
        String groupNote = exactGroup
                ? "Exact blood group match (" + donor.getBloodGroup() + ")"
                : "Compatible donor group (" + donor.getBloodGroup() + ")";

        DonorMatchRecommendation recommendation = new DonorMatchRecommendation();
        recommendation.setBloodRequest(bloodRequest);
        recommendation.setDonor(donor);
        recommendation.setBloodGroupScore(bloodGroupScore);
        recommendation.setAvailabilityScore(availabilityScore);
        recommendation.setHealthScore(healthScore);
        recommendation.setDistanceKm(distanceKm);
        recommendation.setPriorityScore(bloodGroupScore + availabilityScore + healthScore);

        String distNote = distanceKm != null ? String.format(", %.1f km away", distanceKm) : "";
        recommendation.setReason(groupNote + "; " + healthNote + distNote);

        return Optional.of(recommendation);
    }

    private static double calculateDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371; // Earth radius in km
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return Math.round(R * c * 10.0) / 10.0;
    }
}
