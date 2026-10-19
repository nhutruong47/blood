package com.nhutruong.blood;

import com.jayway.jsonpath.JsonPath;
import com.nhutruong.blood.identity.domain.Role;
import com.nhutruong.blood.identity.domain.User;
import com.nhutruong.blood.identity.domain.UserStatus;
import com.nhutruong.blood.identity.infrastructure.UserRepository;
import com.nhutruong.blood.inventory.domain.BloodComponentType;
import com.nhutruong.blood.inventory.domain.BloodUnit;
import com.nhutruong.blood.inventory.domain.BloodUnitStatus;
import com.nhutruong.blood.inventory.domain.LabTestResult;
import com.nhutruong.blood.inventory.infrastructure.BloodUnitRepository;
import com.nhutruong.blood.shared.domain.BloodGroup;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class EnterpriseWorkflowSmokeTests extends AbstractIntegrationTest {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BloodUnitRepository bloodUnitRepository;

    @Autowired
    private com.nhutruong.blood.donation.infrastructure.DonationLocationRepository donationLocationRepository;

    @Autowired
    private com.nhutruong.blood.donation.infrastructure.DonationScheduleRepository donationScheduleRepository;

    @Autowired
    private com.nhutruong.blood.identity.infrastructure.UserProfileRepository userProfileRepository;

    @Autowired
    private com.nhutruong.blood.notification.application.NotificationService notificationService;


    @Test
    void createsAndVerifiesOrganization() throws Exception {
        String body = """
                {
                  "code": "bvcr",
                  "name": "Cho Ray Hospital",
                  "type": "HOSPITAL",
                  "licenseNumber": "MOH-001",
                  "phone": "028000000",
                  "email": "hospital@example.com",
                  "address": "201B Nguyen Chi Thanh, Ho Chi Minh City",
                  "latitude": 10.7553,
                  "longitude": 106.6672
                }
                """;

        User admin = saveUser("admin@example.com", Role.ADMIN, BloodGroup.O_POSITIVE);
        String token = tokenFor(admin);
        
        String response = mockMvc.perform(post("/api/organizations")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.code").value("BVCR"))
                .andExpect(jsonPath("$.data.status").value("PENDING_VERIFICATION"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        Integer id = JsonPath.read(response, "$.data.id");
        mockMvc.perform(post("/api/organizations/{id}/verify", id)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("VERIFIED"));
    }

    @Test
    void releasesBloodUnitAfterPassedLabTestAndExposesStock() throws Exception {
        String createBody = """
                {
                  "bagCode": "bag-001",
                  "bloodGroup": "O_NEGATIVE",
                  "componentType": "RBC",
                  "volumeMl": 350,
                  "collectionDate": "%s",
                  "expiryDate": "%s",
                  "storageLocation": "HCMC-COLD-01"
                }
                """.formatted(LocalDate.now(), LocalDate.now().plusDays(30));

        User staff = saveUser("staff@example.com", Role.STAFF, BloodGroup.O_POSITIVE);
        String token = tokenFor(staff);

        String response = mockMvc.perform(post("/api/inventory/units")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content(createBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("QUARANTINED"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        Integer unitId = JsonPath.read(response, "$.data.id");
        mockMvc.perform(post("/api/inventory/units/{id}/lab-tests", unitId)
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content("""
                                {
                                  "result": "PASSED",
                                  "testType": "INFECTIOUS_DISEASE_SCREENING",
                                  "notes": "All markers negative"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("AVAILABLE"))
                .andExpect(jsonPath("$.data.labTestResult").value("PASSED"));

        mockMvc.perform(get("/api/inventory/stock")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()", greaterThanOrEqualTo(1)));
    }

    @Test
    void emergencyRequestReservesInventoryWhenStockIsAvailable() throws Exception {
        User hospital = saveUser("hospital@example.com", Role.HOSPITAL, BloodGroup.O_NEGATIVE);
        BloodUnit unit = new BloodUnit();
        unit.setBagCode("BAG-RESERVE-001");
        unit.setBloodGroup(BloodGroup.O_NEGATIVE);
        unit.setComponentType(BloodComponentType.RBC);
        unit.setVolumeMl(350);
        unit.setCollectionDate(LocalDate.now());
        unit.setExpiryDate(LocalDate.now().plusDays(14));
        unit.setStorageLocation("HCMC-COLD-01");
        unit.setStatus(BloodUnitStatus.AVAILABLE);
        unit.setLabTestResult(LabTestResult.PASSED);
        bloodUnitRepository.save(unit);

        String token = tokenFor(hospital);
        mockMvc.perform(post("/api/emergency-requests")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content("""
                                {
                                  "bloodGroup": "O_NEGATIVE",
                                  "componentType": "RBC",
                                  "quantityUnits": 1,
                                  "recipientInfo": "ER patient #A1",
                                  "latitude": 10.7553,
                                  "longitude": 106.6672
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("RESERVED"))
                .andExpect(jsonPath("$.data.reservedUnits").value(1));
    }

    @Test
    void emergencyRequestStartsDonorMatchingWhenInventoryIsShort() throws Exception {
        User hospital = saveUser("hospital2@example.com", Role.HOSPITAL, BloodGroup.O_POSITIVE);
        saveUser("donor@example.com", Role.DONOR, BloodGroup.O_POSITIVE);

        String token = tokenFor(hospital);
        mockMvc.perform(post("/api/emergency-requests")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content("""
                                {
                                  "bloodGroup": "O_POSITIVE",
                                  "componentType": "RBC",
                                  "quantityUnits": 2,
                                  "recipientInfo": "ER patient #B1",
                                  "latitude": 10.7553,
                                  "longitude": 106.6672
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("MATCHING_DONOR"))
                .andExpect(jsonPath("$.data.recommendedDonors").value(1))
                .andExpect(jsonPath("$.data.notificationsQueued").value(1));
    }

    @Test
    void rejectsOrganizationAndRemovesItFromPendingQueue() throws Exception {
        User admin = saveUser("admin-reject@example.com", Role.ADMIN, BloodGroup.O_POSITIVE);
        String token = tokenFor(admin);

        String created = mockMvc.perform(post("/api/organizations")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content("""
                                {
                                  "code": "reject-me",
                                  "name": "Unlicensed Clinic",
                                  "type": "HOSPITAL",
                                  "licenseNumber": "MOH-999"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(created, "$.data.id");

        // The approval queue reads this filtered view, so the organization must appear before the
        // decision and disappear after it.
        mockMvc.perform(get("/api/organizations").param("status", "PENDING_VERIFICATION")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.id == %d)]".formatted(id)).exists());

        mockMvc.perform(post("/api/organizations/{id}/reject", id)
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content("""
                                {"reason": "License number could not be validated"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("REJECTED"));

        mockMvc.perform(get("/api/organizations").param("status", "PENDING_VERIFICATION")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.id == %d)]".formatted(id)).doesNotExist());
    }

    @Test
    void rejectRequiresAReason() throws Exception {
        User admin = saveUser("admin-reason@example.com", Role.ADMIN, BloodGroup.O_POSITIVE);
        String token = tokenFor(admin);

        String created = mockMvc.perform(post("/api/organizations")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content("""
                                {"code": "needs-reason", "name": "Clinic", "type": "HOSPITAL"}
                                """))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(created, "$.data.id");

        mockMvc.perform(post("/api/organizations/{id}/reject", id)
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content("""
                                {"reason": ""}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void rejectIsForbiddenForNonAdmin() throws Exception {
        User donor = saveUser("donor-reject@example.com", Role.DONOR, BloodGroup.O_POSITIVE);
        String token = tokenFor(donor);

        mockMvc.perform(post("/api/organizations/{id}/reject", 1)
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content("""
                                {"reason": "not my call"}
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void hospitalCanCreateAndQueryOwnBloodRequests() throws Exception {
        User hospital = saveUser("hosp-req@example.com", Role.HOSPITAL, BloodGroup.B_POSITIVE);
        String token = tokenFor(hospital);

        String createBody = """
                {
                  "bloodGroup": "B_POSITIVE",
                  "urgency": "URGENT",
                  "recipientInfo": "Surgery Patient Ward 3",
                  "componentType": "WHOLE_BLOOD",
                  "quantityUnits": 3,
                  "latitude": 10.75,
                  "longitude": 106.66
                }
                """;

        mockMvc.perform(post("/api/hospital/request")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content(createBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("SUBMITTED"))
                .andExpect(jsonPath("$.data.bloodGroup").value("B_POSITIVE"))
                .andExpect(jsonPath("$.data.quantityUnits").value(3));

        mockMvc.perform(get("/api/hospital/my-requests")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content.length()").value(1))
                .andExpect(jsonPath("$.data.content[0].recipientInfo").value("Surgery Patient Ward 3"));
    }

    @Test
    void donorCanQueryMyAppointmentsAndStaffCanCheckIn() throws Exception {
        User donor = saveUser("donor-apt@example.com", Role.DONOR, BloodGroup.A_POSITIVE);
        User staff = saveUser("staff-checkin@example.com", Role.STAFF, BloodGroup.O_POSITIVE);
        String donorToken = tokenFor(donor);
        String staffToken = tokenFor(staff);

        var location = new com.nhutruong.blood.donation.domain.DonationLocation();
        location.setName("Cho Ray Blood Donation Center");
        location.setSlug("cho-ray-center");
        location.setAddress("201B Nguyen Chi Thanh");
        location.setLatitude(10.7553);
        location.setLongitude(106.6672);
        location.setCreatedBy(staff);
        location = donationLocationRepository.save(location);

        var schedule = new com.nhutruong.blood.donation.domain.DonationSchedule();
        schedule.setLocation(location);
        schedule.setDonationTime(java.time.LocalDateTime.now().plusDays(2).withHour(9).withMinute(0));
        schedule.setCapacity(50);
        schedule = donationScheduleRepository.save(schedule);

        String bookBody = """
                {
                  "scheduleId": %d,
                  "donorNotes": "First time donor"
                }
                """.formatted(schedule.getId());

        mockMvc.perform(post("/api/donate/appointments")
                        .header("Authorization", "Bearer " + donorToken)
                        .contentType("application/json")
                        .content(bookBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("SUBMITTED"));

        String myApts = mockMvc.perform(get("/api/donate/my-appointments")
                        .header("Authorization", "Bearer " + donorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].status").value("SUBMITTED"))
                .andExpect(jsonPath("$.data[0].locationName").value("Cho Ray Blood Donation Center"))
                .andReturn().getResponse().getContentAsString();

        Integer regId = JsonPath.read(myApts, "$.data[0].id");

        mockMvc.perform(post("/api/donate/registrations/{id}/check-in", regId)
                        .header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CHECKED_IN"));

        mockMvc.perform(get("/api/donate/my-appointments")
                        .header("Authorization", "Bearer " + donorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].status").value("CHECKED_IN"));
    }

    @Test
    void userCanQueryAndReadNotifications() throws Exception {
        User user = saveUser("notif-user@example.com", Role.DONOR, BloodGroup.O_POSITIVE);
        String token = tokenFor(user);

        notificationService.sendNotification(user, "Appointment confirmed for tomorrow");

        String listResp = mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].body").value("Appointment confirmed for tomorrow"))
                .andExpect(jsonPath("$.data.content[0].read").value(false))
                .andReturn().getResponse().getContentAsString();

        mockMvc.perform(get("/api/notifications/unread-count")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount").value(1));

        Integer notifId = JsonPath.read(listResp, "$.data.content[0].id");

        mockMvc.perform(post("/api/notifications/{id}/read", notifId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.read").value(true));

        mockMvc.perform(get("/api/notifications/unread-count")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount").value(0));
    }

    private User saveUser(String email, Role role, BloodGroup bloodGroup) {
        User user = new User();
        user.setEmail(email);
        user.setPassword("password");
        user.setFirstName("Test");
        user.setLastName(role.name());
        user.setBloodGroup(bloodGroup);
        user.setRole(role);
        user.setStatus(UserStatus.ACTIVE);
        return userRepository.save(user);
    }

    @Autowired
    private com.nhutruong.blood.shared.security.JwtTokenProvider jwtTokenProvider;

    private String tokenFor(User user) {
        org.springframework.security.authentication.UsernamePasswordAuthenticationToken authentication =
                new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());
        return jwtTokenProvider.generateToken(authentication);
    }
}
