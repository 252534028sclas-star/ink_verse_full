-- create_genres.sql
-- Adds genres and story_genres tables and sample data

CREATE TABLE IF NOT EXISTS `genres` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_genre_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `story_genres` (
  `story_id` INT NOT NULL,
  `genre_id` INT NOT NULL,
  PRIMARY KEY (`story_id`, `genre_id`),
  INDEX (`genre_id`),
  CONSTRAINT `fk_sg_story` FOREIGN KEY (`story_id`) REFERENCES `stories` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sg_genre` FOREIGN KEY (`genre_id`) REFERENCES `genres` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Sample genres
INSERT INTO `genres` (`name`) VALUES
  ('Fantasy'),
  ('Romance'),
  ('Mystery'),
  ('Horror'),
  ('Sci-Fi'),
  ('Thriller'),
  ('Adventure'),
  ('Drama')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Example: associate story id 1 with genre id 1 (Fantasy)
-- INSERT IGNORE INTO story_genres (story_id, genre_id) VALUES (1, 1);
