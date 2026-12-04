ALTER TABLE course
  ADD COLUMN duree_reelle_min INT UNSIGNED DEFAULT NULL,
  ADD COLUMN latitude_conducteur DECIMAL(10,7) DEFAULT NULL,
  ADD COLUMN longitude_conducteur DECIMAL(10,7) DEFAULT NULL,
  ADD COLUMN position_conducteur_at DATETIME DEFAULT NULL,
  ADD CONSTRAINT chk_course_position_conducteur
    CHECK (
      (latitude_conducteur IS NULL AND longitude_conducteur IS NULL)
      OR (latitude_conducteur BETWEEN -90 AND 90
          AND longitude_conducteur BETWEEN -180 AND 180)
    );
