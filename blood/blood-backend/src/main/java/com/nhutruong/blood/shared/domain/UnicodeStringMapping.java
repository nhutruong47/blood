package com.nhutruong.blood.shared.domain;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Maps a Java string to the Unicode SQL type on SQL Server.
 *
 * <p>Use on persisted {@code String} fields, including inherited audit fields. Keeping the
 * mapping explicit on fields makes the generated schema and migrations agree rather than
 * relying on a server/database collation to interpret {@code varchar} as UTF-8.
 */
@JdbcTypeCode(SqlTypes.NVARCHAR)
@Target({ElementType.FIELD, ElementType.METHOD})
@Retention(RetentionPolicy.RUNTIME)
public @interface UnicodeStringMapping {
}
