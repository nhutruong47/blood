-- Blood Donation Platform - RBAC data model (version 2).
--
-- Expands authorization from the single identity Role enum to a persisted model: roles,
-- permissions, role_permissions and user_roles.
--
-- This migration is ADDITIVE and backward compatible. The Role enum stays the source of
-- authorization truth: users.role is untouched, User.getAuthorities() still yields ROLE_<enum>, and
-- every existing @PreAuthorize("hasRole('X')") check keeps working unchanged. user_roles only adds
-- roles on top of the enum, and role_permissions only adds capability to a role; neither removes or
-- narrows an existing authority.
--
-- Every statement is guarded so the script is safe to re-run against a database that already holds
-- these objects, and so it converges with RbacSeeder, which upserts the same rows at application
-- startup (the test harness runs with Flyway disabled and relies on the seeder alone).
--
-- Guards are single-statement `IF` on purpose: Flyway's SQL Server parser splits on `;`, so a
-- T-SQL BEGIN...END block containing an inner `;` would be torn apart.
--
-- Style mirrors V1__Baseline.sql: upper case DDL keywords, lower case identifiers, one object per
-- statement, indexes and constraints named explicitly. Column definitions and constraint/index
-- names were checked against Hibernate's own SQL Server schema-generation output for these
-- entities.

-- ---------------------------------------------------------------------------
-- roles
-- ---------------------------------------------------------------------------
IF OBJECT_ID('roles', 'U') IS NULL
CREATE TABLE roles (
    id bigint identity NOT NULL,
    system_role bit NOT NULL,
    code varchar(64) NOT NULL,
    description varchar(500),
    name varchar(128) NOT NULL,
    PRIMARY KEY (id)
);
IF NOT EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = 'uk_roles_code')
ALTER TABLE roles
add constraint uk_roles_code UNIQUE (code);

-- ---------------------------------------------------------------------------
-- permissions
-- ---------------------------------------------------------------------------
IF OBJECT_ID('permissions', 'U') IS NULL
CREATE TABLE permissions (
    id bigint identity NOT NULL,
    code varchar(100) NOT NULL,
    description varchar(500),
    name varchar(128) NOT NULL,
    PRIMARY KEY (id)
);
IF NOT EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = 'uk_permissions_code')
ALTER TABLE permissions
add constraint uk_permissions_code UNIQUE (code);

-- ---------------------------------------------------------------------------
-- role_permissions (join table: a role's permission grants)
-- ---------------------------------------------------------------------------
IF OBJECT_ID('role_permissions', 'U') IS NULL
CREATE TABLE role_permissions (
    role_id bigint NOT NULL,
    permission_id bigint NOT NULL,
    PRIMARY KEY (role_id, permission_id)
);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FKrole_permissions_role')
ALTER TABLE role_permissions
add constraint FKrole_permissions_role
FOREIGN KEY (role_id)
REFERENCES roles;
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FKrole_permissions_permission')
ALTER TABLE role_permissions
add constraint FKrole_permissions_permission
FOREIGN KEY (permission_id)
REFERENCES permissions;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_role_permissions_permission')
CREATE INDEX idx_role_permissions_permission
on role_permissions (permission_id);

-- ---------------------------------------------------------------------------
-- user_roles (a user's persisted role grants, additional to users.role)
-- ---------------------------------------------------------------------------
IF OBJECT_ID('user_roles', 'U') IS NULL
CREATE TABLE user_roles (
    id bigint identity NOT NULL,
    role_id bigint NOT NULL,
    user_id bigint NOT NULL,
    assigned_at datetime2(6) NOT NULL,
    assigned_by varchar(255),
    PRIMARY KEY (id)
);
IF NOT EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = 'uk_user_roles_user_role')
ALTER TABLE user_roles
add constraint uk_user_roles_user_role UNIQUE (user_id, role_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_user_roles_user')
CREATE INDEX idx_user_roles_user
on user_roles (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_user_roles_role')
CREATE INDEX idx_user_roles_role
on user_roles (role_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FKuser_roles_user')
ALTER TABLE user_roles
add constraint FKuser_roles_user
FOREIGN KEY (user_id)
REFERENCES users;
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FKuser_roles_role')
ALTER TABLE user_roles
add constraint FKuser_roles_role
FOREIGN KEY (role_id)
REFERENCES roles;

-- ---------------------------------------------------------------------------
-- Seed: permissions
-- ---------------------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'user:read')
INSERT INTO permissions (code, name, description) VALUES ('user:read', 'Read user accounts', 'View user accounts and their status');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'user:manage')
INSERT INTO permissions (code, name, description) VALUES ('user:manage', 'Manage user accounts', 'Lock, unlock and edit user accounts');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'organization:read')
INSERT INTO permissions (code, name, description) VALUES ('organization:read', 'Read organizations', 'View organization records');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'organization:manage')
INSERT INTO permissions (code, name, description) VALUES ('organization:manage', 'Manage organizations', 'Create and edit organizations');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'organization:verify')
INSERT INTO permissions (code, name, description) VALUES ('organization:verify', 'Verify organizations', 'Verify, reject or suspend organizations');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'inventory:read')
INSERT INTO permissions (code, name, description) VALUES ('inventory:read', 'Read blood inventory', 'View blood units and their status');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'inventory:manage')
INSERT INTO permissions (code, name, description) VALUES ('inventory:manage', 'Manage blood inventory', 'Collect, test, release and destroy blood units');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'inventory:reserve')
INSERT INTO permissions (code, name, description) VALUES ('inventory:reserve', 'Reserve blood units', 'Reserve or release blood units for a request');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'request:create')
INSERT INTO permissions (code, name, description) VALUES ('request:create', 'Create blood requests', 'Submit a new blood request');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'request:read')
INSERT INTO permissions (code, name, description) VALUES ('request:read', 'Read blood requests', 'View blood requests');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'request:manage')
INSERT INTO permissions (code, name, description) VALUES ('request:manage', 'Manage blood requests', 'Update the triage and fulfilment state of a request');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'request:approve')
INSERT INTO permissions (code, name, description) VALUES ('request:approve', 'Approve blood requests', 'Approve or reject blood requests');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'donation:register')
INSERT INTO permissions (code, name, description) VALUES ('donation:register', 'Register donations', 'Register for a donation appointment or campaign');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'donation:read')
INSERT INTO permissions (code, name, description) VALUES ('donation:read', 'Read donations', 'View donation registrations and schedules');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'donation:manage')
INSERT INTO permissions (code, name, description) VALUES ('donation:manage', 'Manage donations', 'Record examinations and progress donation state');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'shipment:read')
INSERT INTO permissions (code, name, description) VALUES ('shipment:read', 'Read shipments', 'View shipments and their checkpoints');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'shipment:manage')
INSERT INTO permissions (code, name, description) VALUES ('shipment:manage', 'Manage shipments', 'Dispatch, track and close shipments');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'notification:read')
INSERT INTO permissions (code, name, description) VALUES ('notification:read', 'Read notifications', 'View own notifications');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'audit:read')
INSERT INTO permissions (code, name, description) VALUES ('audit:read', 'Read the audit trail', 'View recorded audit events');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'rbac:read')
INSERT INTO permissions (code, name, description) VALUES ('rbac:read', 'Read roles and permissions', 'View roles, permissions and role grants');
IF NOT EXISTS (SELECT 1 FROM permissions WHERE code = 'rbac:manage')
INSERT INTO permissions (code, name, description) VALUES ('rbac:manage', 'Manage roles and permissions', 'Grant and revoke roles and role permissions');

-- ---------------------------------------------------------------------------
-- Seed: roles (one per identity Role enum constant)
-- ---------------------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM roles WHERE code = 'DONOR')
INSERT INTO roles (code, name, description, system_role) VALUES ('DONOR', 'Donor', 'Built-in role derived from the identity Role enum', 1);
IF NOT EXISTS (SELECT 1 FROM roles WHERE code = 'RECIPIENT')
INSERT INTO roles (code, name, description, system_role) VALUES ('RECIPIENT', 'Recipient', 'Built-in role derived from the identity Role enum', 1);
IF NOT EXISTS (SELECT 1 FROM roles WHERE code = 'HOSPITAL')
INSERT INTO roles (code, name, description, system_role) VALUES ('HOSPITAL', 'Hospital', 'Built-in role derived from the identity Role enum', 1);
IF NOT EXISTS (SELECT 1 FROM roles WHERE code = 'ADMIN')
INSERT INTO roles (code, name, description, system_role) VALUES ('ADMIN', 'Administrator', 'Built-in role derived from the identity Role enum', 1);
IF NOT EXISTS (SELECT 1 FROM roles WHERE code = 'SUPER_ADMIN')
INSERT INTO roles (code, name, description, system_role) VALUES ('SUPER_ADMIN', 'Super Administrator', 'Built-in role derived from the identity Role enum', 1);
IF NOT EXISTS (SELECT 1 FROM roles WHERE code = 'STAFF')
INSERT INTO roles (code, name, description, system_role) VALUES ('STAFF', 'Staff', 'Built-in role derived from the identity Role enum', 1);
IF NOT EXISTS (SELECT 1 FROM roles WHERE code = 'MEDICAL_STAFF')
INSERT INTO roles (code, name, description, system_role) VALUES ('MEDICAL_STAFF', 'Medical Staff', 'Built-in role derived from the identity Role enum', 1);
IF NOT EXISTS (SELECT 1 FROM roles WHERE code = 'LAB_STAFF')
INSERT INTO roles (code, name, description, system_role) VALUES ('LAB_STAFF', 'Laboratory Staff', 'Built-in role derived from the identity Role enum', 1);
IF NOT EXISTS (SELECT 1 FROM roles WHERE code = 'COURIER')
INSERT INTO roles (code, name, description, system_role) VALUES ('COURIER', 'Courier', 'Built-in role derived from the identity Role enum', 1);
IF NOT EXISTS (SELECT 1 FROM roles WHERE code = 'VOLUNTEER')
INSERT INTO roles (code, name, description, system_role) VALUES ('VOLUNTEER', 'Volunteer', 'Built-in role derived from the identity Role enum', 1);
IF NOT EXISTS (SELECT 1 FROM roles WHERE code = 'MEDICALCENTER')
INSERT INTO roles (code, name, description, system_role) VALUES ('MEDICALCENTER', 'Medical Center', 'Built-in role derived from the identity Role enum', 1);

-- ---------------------------------------------------------------------------
-- Seed: role_permissions
-- Must stay in step with RbacCatalog.rolePermissions(); RbacMigrationSqlTests asserts the two
-- grant sets are equal for every role.
-- ---------------------------------------------------------------------------
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'DONOR'
  AND p.code IN ('donation:register', 'donation:read', 'request:read', 'notification:read')
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id);

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'RECIPIENT'
  AND p.code IN ('request:create', 'request:read', 'donation:read', 'notification:read')
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id);

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'HOSPITAL'
  AND p.code IN ('user:read', 'organization:read', 'inventory:read', 'inventory:reserve',
                 'request:create', 'request:read', 'request:manage', 'donation:read',
                 'shipment:read', 'notification:read')
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id);

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'MEDICALCENTER'
  AND p.code IN ('user:read', 'organization:read', 'organization:manage', 'inventory:read',
                 'inventory:manage', 'inventory:reserve', 'request:create', 'request:read',
                 'request:manage', 'donation:read', 'shipment:read', 'notification:read')
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id);

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'STAFF'
  AND p.code IN ('inventory:read', 'inventory:manage', 'inventory:reserve', 'request:read',
                 'request:approve', 'donation:read', 'donation:manage', 'shipment:read',
                 'shipment:manage', 'notification:read')
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id);

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'MEDICAL_STAFF'
  AND p.code IN ('inventory:read', 'request:read', 'donation:read', 'donation:manage',
                 'notification:read')
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id);

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'LAB_STAFF'
  AND p.code IN ('inventory:read', 'inventory:manage', 'donation:read', 'notification:read')
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id);

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'COURIER'
  AND p.code IN ('shipment:read', 'shipment:manage', 'notification:read')
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id);

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'VOLUNTEER'
  AND p.code IN ('donation:read', 'request:read', 'notification:read')
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id);

-- ADMIN holds every permission except the power to mint the highest privilege level.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'ADMIN'
  AND p.code <> 'rbac:manage'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id);

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.code = 'SUPER_ADMIN'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id);
