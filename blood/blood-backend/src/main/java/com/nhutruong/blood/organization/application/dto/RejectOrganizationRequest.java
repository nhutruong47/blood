package com.nhutruong.blood.organization.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Reason a verifying administrator rejected an organization.
 *
 * <p>A reason is mandatory: the rejection is recorded in the audit trail and the organization needs
 * to know what to correct before resubmitting.
 */
public record RejectOrganizationRequest(
        @NotBlank @Size(max = 500) String reason
) {
}
