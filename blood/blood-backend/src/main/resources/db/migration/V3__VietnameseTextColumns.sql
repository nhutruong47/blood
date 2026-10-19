-- Convert mapped user-facing text to SQL Server Unicode storage.
-- V1 is intentionally immutable; this migration follows the Hibernate entity mappings.
-- Lengths remain unchanged: nvarchar(n) counts UTF-16 code units and the existing
-- API/entity bounds (30-1000) leave enough room for Vietnamese text. No text field is
-- promoted to nvarchar(max), avoiding LOB semantics and preserving bounded indexes.

-- SQL Server will not alter indexed key columns while their indexes/constraints exist.
DROP INDEX idx_audit_entity ON audit_event;
ALTER TABLE blood_unit DROP CONSTRAINT uk_blood_unit_bag_code;
ALTER TABLE donation_location DROP CONSTRAINT uk_donation_location_slug;
ALTER TABLE organization DROP CONSTRAINT uk_organization_code;
ALTER TABLE users DROP CONSTRAINT uk_users_email;

ALTER TABLE audit_event ALTER COLUMN reason nvarchar(1000) NULL;
ALTER TABLE blood_request ALTER COLUMN created_by nvarchar(255) NULL;
ALTER TABLE blood_request ALTER COLUMN recipient_info nvarchar(255) NOT NULL;
ALTER TABLE blood_request ALTER COLUMN staff_response nvarchar(255) NULL;
ALTER TABLE blood_request ALTER COLUMN updated_by nvarchar(255) NULL;
ALTER TABLE blood_unit ALTER COLUMN bag_code nvarchar(255) NOT NULL;
ALTER TABLE blood_unit ALTER COLUMN created_by nvarchar(255) NULL;
ALTER TABLE blood_unit ALTER COLUMN storage_location nvarchar(255) NULL;
ALTER TABLE blood_unit ALTER COLUMN updated_by nvarchar(255) NULL;
ALTER TABLE donation_location ALTER COLUMN address nvarchar(255) NOT NULL;
ALTER TABLE donation_location ALTER COLUMN name nvarchar(255) NOT NULL;
ALTER TABLE donation_location ALTER COLUMN seo_description nvarchar(500) NULL;
ALTER TABLE donation_location ALTER COLUMN seo_title nvarchar(255) NULL;
ALTER TABLE donation_location ALTER COLUMN slug nvarchar(255) NOT NULL;
ALTER TABLE donation_registration ALTER COLUMN donor_notes nvarchar(255) NULL;
ALTER TABLE donation_registration ALTER COLUMN health_status nvarchar(255) NULL;
ALTER TABLE donation_registration ALTER COLUMN medical_center_name nvarchar(255) NULL;
ALTER TABLE donor_match_recommendation ALTER COLUMN reason nvarchar(500) NULL;
ALTER TABLE examinations ALTER COLUMN deferral_reason nvarchar(255) NULL;
ALTER TABLE examinations ALTER COLUMN health_notes nvarchar(255) NULL;
ALTER TABLE inventory_movement ALTER COLUMN reason nvarchar(1000) NULL;
ALTER TABLE lab_test ALTER COLUMN notes nvarchar(1000) NULL;
ALTER TABLE lab_test ALTER COLUMN test_type nvarchar(255) NOT NULL;
ALTER TABLE notification_message ALTER COLUMN body nvarchar(1000) NOT NULL;
ALTER TABLE notification_message ALTER COLUMN reference_id nvarchar(255) NULL;
ALTER TABLE notification_message ALTER COLUMN reference_type nvarchar(255) NULL;
ALTER TABLE notification_message ALTER COLUMN title nvarchar(255) NOT NULL;
ALTER TABLE organization ALTER COLUMN address nvarchar(255) NULL;
ALTER TABLE organization ALTER COLUMN code nvarchar(255) NOT NULL;
ALTER TABLE organization ALTER COLUMN email nvarchar(255) NULL;
ALTER TABLE organization ALTER COLUMN license_number nvarchar(255) NULL;
ALTER TABLE organization ALTER COLUMN name nvarchar(255) NOT NULL;
ALTER TABLE organization ALTER COLUMN phone nvarchar(255) NULL;
ALTER TABLE refresh_tokens ALTER COLUMN created_by nvarchar(255) NULL;
ALTER TABLE refresh_tokens ALTER COLUMN updated_by nvarchar(255) NULL;
ALTER TABLE shipment_checkpoints ALTER COLUMN description nvarchar(255) NULL;
ALTER TABLE shipment_checkpoints ALTER COLUMN location nvarchar(255) NULL;
ALTER TABLE shipments ALTER COLUMN courier_name nvarchar(255) NULL;
ALTER TABLE shipments ALTER COLUMN courier_phone nvarchar(255) NULL;
ALTER TABLE shipments ALTER COLUMN notes nvarchar(255) NULL;
ALTER TABLE user_profiles ALTER COLUMN phone nvarchar(30) NULL;
ALTER TABLE user_profiles ALTER COLUMN address nvarchar(500) NULL;
ALTER TABLE users ALTER COLUMN created_by nvarchar(255) NULL;
ALTER TABLE users ALTER COLUMN email nvarchar(255) NOT NULL;
ALTER TABLE users ALTER COLUMN first_name nvarchar(255) NOT NULL;
ALTER TABLE users ALTER COLUMN last_name nvarchar(255) NOT NULL;
ALTER TABLE users ALTER COLUMN updated_by nvarchar(255) NULL;
ALTER TABLE blood_request_aud ALTER COLUMN recipient_info nvarchar(255) NULL;
ALTER TABLE blood_request_aud ALTER COLUMN staff_response nvarchar(255) NULL;
ALTER TABLE blood_unit_aud ALTER COLUMN bag_code nvarchar(255) NULL;
ALTER TABLE blood_unit_aud ALTER COLUMN storage_location nvarchar(255) NULL;
ALTER TABLE users_aud ALTER COLUMN email nvarchar(255) NULL;
ALTER TABLE users_aud ALTER COLUMN first_name nvarchar(255) NULL;
ALTER TABLE users_aud ALTER COLUMN last_name nvarchar(255) NULL;

ALTER TABLE blood_unit ADD CONSTRAINT uk_blood_unit_bag_code UNIQUE (bag_code);
ALTER TABLE donation_location ADD CONSTRAINT uk_donation_location_slug UNIQUE (slug);
ALTER TABLE organization ADD CONSTRAINT uk_organization_code UNIQUE (code);
ALTER TABLE users ADD CONSTRAINT uk_users_email UNIQUE (email);
CREATE INDEX idx_audit_entity ON audit_event (entity_type, entity_id);
