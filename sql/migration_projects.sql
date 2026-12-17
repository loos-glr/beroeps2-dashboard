-- BEROEPS2 dashboard · Projecten: teams horen bij een project (vak + schooljaar), een project bij één of meer klassen.
-- Idempotent; draaien op een bestaande database (schema.sql bevat dezelfde eindstand).
--
-- Bestaande teams: per (schooljaar, vak) komt één project met de vakcode als naam, gekoppeld aan alle klassen van
-- dat vak/jaar. Elk team houdt zijn huidige klas (team_contexts).
--
-- Staat dezelfde repo in twee klassen van hetzelfde schooljaar en vak, dan stopt de migratie vóórdat er iets
-- wordt weggegooid, met de melding welke repo dubbel is. Vooraf te controleren met:
--   SELECT c.school_year, c.course_code, t.repo_full_name, COUNT(*) FROM teams t
--   JOIN academic_contexts c ON c.id = t.context_id
--   GROUP BY c.school_year, c.course_code, t.repo_full_name HAVING COUNT(*) > 1;
-- (Verwijder of hernoem dan eerst één van de teams en draai de migratie opnieuw.)
--
-- Importeren via phpMyAdmin of: mariadb -u… -p … < sql/migration_projects.sql

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS projects (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  school_year VARCHAR(9)   NOT NULL,
  course_code VARCHAR(32)  NOT NULL,
  name        VARCHAR(100) NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_project (school_year, course_code, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_contexts (
  project_id INT UNSIGNED NOT NULL,
  context_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (project_id, context_id),
  KEY idx_pc_context (context_id),
  CONSTRAINT fk_pc_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_pc_context FOREIGN KEY (context_id) REFERENCES academic_contexts (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE teams ADD COLUMN IF NOT EXISTS project_id INT UNSIGNED NULL AFTER id;

CREATE TABLE IF NOT EXISTS team_contexts (
  team_id    INT UNSIGNED NOT NULL,
  context_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (team_id, context_id),
  KEY idx_tc_context (context_id),
  CONSTRAINT fk_tc_team    FOREIGN KEY (team_id)    REFERENCES teams (id) ON DELETE CASCADE,
  CONSTRAINT fk_tc_context FOREIGN KEY (context_id) REFERENCES academic_contexts (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DELIMITER //
BEGIN NOT ATOMIC
  -- Stap 1: gegevens overzetten, alleen zolang teams.context_id nog bestaat
  IF (SELECT COUNT(*) FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'teams' AND COLUMN_NAME = 'context_id') > 0 THEN

    INSERT IGNORE INTO projects (school_year, course_code, name)
      SELECT DISTINCT school_year, course_code, course_code FROM academic_contexts;

    INSERT IGNORE INTO project_contexts (project_id, context_id)
      SELECT p.id, c.id FROM academic_contexts c
      JOIN projects p ON p.school_year = c.school_year AND p.course_code = c.course_code AND p.name = c.course_code;

    UPDATE teams t
      JOIN academic_contexts c ON c.id = t.context_id
      JOIN projects p ON p.school_year = c.school_year AND p.course_code = c.course_code AND p.name = c.course_code
      SET t.project_id = p.id
      WHERE t.project_id IS NULL;

    INSERT IGNORE INTO team_contexts (team_id, context_id) SELECT id, context_id FROM teams;

    IF (SELECT COUNT(*) FROM (SELECT 1 FROM teams GROUP BY project_id, repo_full_name HAVING COUNT(*) > 1) d) > 0 THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT =
        'Migratie gestopt: dezelfde repository staat in meerdere klassen van hetzelfde schooljaar en vak. Verwijder de dubbele teams en draai opnieuw (zie de controlequery bovenaan dit bestand).';
    END IF;

    ALTER TABLE teams DROP FOREIGN KEY IF EXISTS fk_teams_context;
    ALTER TABLE teams DROP INDEX IF EXISTS uq_team_repo;
    ALTER TABLE teams DROP COLUMN context_id;
  END IF;

  -- Stap 2: eindstand van teams
  ALTER TABLE teams MODIFY project_id INT UNSIGNED NOT NULL;

  IF (SELECT COUNT(*) FROM information_schema.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'teams' AND INDEX_NAME = 'uq_team_project_repo') = 0 THEN
    ALTER TABLE teams ADD UNIQUE KEY uq_team_project_repo (project_id, repo_full_name);
  END IF;

  IF (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
      WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'teams' AND CONSTRAINT_NAME = 'fk_teams_project') = 0 THEN
    ALTER TABLE teams ADD CONSTRAINT fk_teams_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE;
  END IF;
END //
DELIMITER ;
