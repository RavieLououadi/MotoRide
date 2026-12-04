ALTER TABLE utilisateur
  ADD COLUMN email_verified TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN session_version INT UNSIGNED NOT NULL DEFAULT 0;

UPDATE utilisateur SET email_verified = TRUE;

CREATE TABLE account_token (
  id_token BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_utilisateur BIGINT UNSIGNED NOT NULL,
  purpose ENUM('EMAIL_VERIFICATION', 'PASSWORD_RESET') NOT NULL,
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  expires_at DATETIME NOT NULL,
  consumed_at DATETIME DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_token),
  UNIQUE KEY uq_account_token_hash (token_hash),
  KEY ix_account_token_user_purpose (id_utilisateur, purpose, consumed_at),
  CONSTRAINT fk_account_token_user
    FOREIGN KEY (id_utilisateur)
    REFERENCES utilisateur (id_utilisateur)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

ALTER TABLE course
  ADD COLUMN id_moto BIGINT UNSIGNED DEFAULT NULL,
  ADD KEY ix_course_moto (id_moto),
  ADD CONSTRAINT fk_course_moto
    FOREIGN KEY (id_moto) REFERENCES moto (id_moto),
  ADD CONSTRAINT chk_course_moto_driver
    CHECK (id_moto IS NULL OR id_conducteur IS NOT NULL);

ALTER TABLE moto
  ADD KEY ix_moto_driver_approval (id_conducteur, statut_validation, date_validation);
