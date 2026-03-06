-- Migration: Add Leaderboard and Wrong Question Features
-- Date: 2025-03-06
-- Description: Adds season archive and updates mistake_questions table for weight-based tracking

-- Update mistake_questions table to support weight calculation
ALTER TABLE mistake_questions
ADD COLUMN IF NOT EXISTS wrong_count INT DEFAULT 1 AFTER wrong_answer,
ADD COLUMN IF NOT EXISTS last_wrong_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP AFTER wrong_count,
ADD COLUMN IF NOT EXISTS first_wrong_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP AFTER last_wrong_at,
ADD COLUMN IF NOT EXISTS consecutive_correct INT DEFAULT 0 AFTER first_wrong_at,
ADD COLUMN IF NOT EXISTS weight FLOAT DEFAULT 1.0 AFTER consecutive_correct,
ADD INDEX IF NOT EXISTS idx_weight (weight);

-- Create season archive table
CREATE TABLE IF NOT EXISTS season_archive (
    id INT AUTO_INCREMENT PRIMARY KEY,
    season_id VARCHAR(50) NOT NULL,
    player_id INT NOT NULL,
    rank INT NOT NULL,
    score INT NOT NULL,
    archived_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (player_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_season_id (season_id),
    INDEX idx_player_id (player_id),
    INDEX idx_rank (rank),
    UNIQUE KEY unique_season_player (season_id, player_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Update existing mistake_questions records
UPDATE mistake_questions
SET
    wrong_count = 1,
    last_wrong_at = created_at,
    first_wrong_at = created_at,
    consecutive_correct = 0,
    weight = 1.0
WHERE
    wrong_count IS NULL;
