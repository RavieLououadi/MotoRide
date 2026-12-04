ALTER TABLE demande_moto
  ADD COLUMN chemin_permis VARCHAR(255) NULL AFTER chemin_assurance,
  ADD COLUMN verification_documentaire JSON NULL AFTER chemin_assurance,
  ADD COLUMN verifie_par BIGINT UNSIGNED NULL AFTER verification_documentaire,
  ADD COLUMN verifie_at DATETIME NULL AFTER verifie_par;
