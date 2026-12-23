<?php
// ci-seed-mysql.php - Seeds an isolated MySQL database for virtual CI E2E runs
require_once __DIR__ . '/../../backend/config.php';

$statements = [
    "CREATE TABLE IF NOT EXISTS users (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL,
        password VARCHAR(255) NOT NULL,
        profile_image VARCHAR(255) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_email (email),
        UNIQUE KEY uq_username (username)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS genres (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS stories (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        subtitle VARCHAR(255) DEFAULT NULL,
        description TEXT,
        content LONGTEXT,
        author VARCHAR(100) DEFAULT NULL,
        genre VARCHAR(100) DEFAULT NULL,
        cover_image VARCHAR(255) DEFAULT NULL,
        status ENUM('draft','published') DEFAULT 'draft',
        `reads` INT DEFAULT 0,
        likes INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS chapters (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        story_id INT NOT NULL,
        chapter_number INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        content LONGTEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS library (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        story_id INT NOT NULL,
        status ENUM('current','saved','completed') DEFAULT 'saved',
        last_chapter INT DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS story_genres (
        story_id INT NOT NULL,
        genre_id INT NOT NULL,
        PRIMARY KEY (story_id, genre_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS user_genres (
        user_id INT NOT NULL,
        genre_id INT NOT NULL,
        PRIMARY KEY (user_id, genre_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        token_hash VARCHAR(64) NOT NULL,
        expires_at DATETIME NOT NULL,
        used_at DATETIME DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_token_hash (token_hash)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
];

foreach ($statements as $sql) {
    if (!$conn->query($sql)) {
        fwrite(STDERR, "Schema error: " . $conn->error . "\n");
        exit(1);
    }
}

$genres = ['Fantasy', 'Romance', 'Mystery', 'Sci-Fi', 'Thriller', 'Drama', 'Horror', 'Adventure'];
foreach ($genres as $idx => $name) {
    $id = $idx + 1;
    $stmt = $conn->prepare("INSERT IGNORE INTO genres (id, name) VALUES (?, ?)");
    $stmt->bind_param('is', $id, $name);
    $stmt->execute();
    $stmt->close();
}

$hash = password_hash('123456', PASSWORD_DEFAULT);
$stmt = $conn->prepare("INSERT IGNORE INTO users (id, username, email, password) VALUES (48, 'Kailash', 'kaila@gmail.com', ?)");
$stmt->bind_param('s', $hash);
$stmt->execute();
$stmt->close();

$stories = [
    [1, 48, 'Dark Whispers', 'Shadows in the Manor', 'A haunting tale.', 'Chapter 1 content.', 'Victoria Black', 'Horror', 'uploads/covers/default_cover1.jpg', 'published', 1200, 95],
    [2, 48, 'Crimson Trail', 'Blood Moon Rising', 'A dark mystery.', 'Crimson Trail opening.', 'Jake Long', 'Thriller', 'uploads/covers/default_cover2.png', 'published', 980, 80],
    [3, 48, 'The Shadow Kingdom', 'Rise of the Fallen Crown', 'Epic fantasy saga.', 'In the realm of shadows...', 'Emma Stone', 'Fantasy', 'uploads/covers/default_cover3.png', 'published', 1500, 140],
    [4, 48, 'Moonlight Romance', 'Love Under Stars', 'A heartfelt romance.', 'Moonlight fell softly.', 'Sophie Turner', 'Romance', 'uploads/covers/default_cover4.png', 'published', 700, 65],
    [5, 48, 'Shadow Echoes', 'Secrets Beyond the Veil', 'Mystery thriller.', 'The echo returned.', 'Liam Vance', 'Mystery', 'uploads/covers/default_cover5.png', 'published', 640, 52],
    [6, 48, 'Starlight Odyssey', 'Beyond Orion', 'Sci-Fi expedition.', 'Engines engaged.', 'Aria Chen', 'Sci-Fi', 'uploads/covers/default_cover6.png', 'published', 520, 44],
    [7, 48, 'Broken Crown', 'Ashes of Empire', 'Political drama.', 'The throne stood empty.', 'Marcus Cole', 'Drama', 'uploads/covers/default_cover7.jpg', 'published', 430, 38],
    [8, 48, 'Lost Horizon', 'Voyage to the Unknown', 'High-seas adventure.', 'Set sail at dawn.', 'Elena Rostova', 'Adventure', 'uploads/covers/default_cover8.jpg', 'published', 390, 31],
];

foreach ($stories as $st) {
    $stmt = $conn->prepare("INSERT IGNORE INTO stories (id, user_id, title, subtitle, description, content, author, genre, cover_image, status, `reads`, likes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->bind_param('iissssssssii', $st[0], $st[1], $st[2], $st[3], $st[4], $st[5], $st[6], $st[7], $st[8], $st[9], $st[10], $st[11]);
    $stmt->execute();
    $stmt->close();
}

$chapters = [
    [1, 3, 1, 'The Shattered Gate', 'Chapter 1 of The Shadow Kingdom begins at the shattered gate.'],
    [2, 3, 2, 'The Obsidian Blade', 'Chapter 2 reveals the hidden obsidian blade beneath the citadel.'],
    [3, 1, 1, 'Midnight Knock', 'Chapter 1 of Dark Whispers opens with a knock at midnight.'],
];
foreach ($chapters as $ch) {
    $stmt = $conn->prepare("INSERT IGNORE INTO chapters (id, story_id, chapter_number, title, content) VALUES (?, ?, ?, ?, ?)");
    $stmt->bind_param('iiiss', $ch[0], $ch[1], $ch[2], $ch[3], $ch[4]);
    $stmt->execute();
    $stmt->close();
}

$libs = [
    [1, 48, 3, 'current'],
    [2, 48, 1, 'current'],
    [3, 48, 2, 'saved'],
    [4, 48, 4, 'completed'],
];
foreach ($libs as $lb) {
    $stmt = $conn->prepare("INSERT IGNORE INTO library (id, user_id, story_id, status) VALUES (?, ?, ?, ?)");
    $stmt->bind_param('iiis', $lb[0], $lb[1], $lb[2], $lb[3]);
    $stmt->execute();
    $stmt->close();
}

echo "CI MySQL database seeded successfully.\n";
