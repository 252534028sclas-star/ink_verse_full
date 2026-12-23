<?php
header("Content-Type: application/json");
require_once "config.php";

$data = json_decode(file_get_contents("php://input"), true);

$id = $data["id"] ?? "";
$title = $data["title"] ?? "";
$content = $data["content"] ?? "";

if (empty($id) || empty($title) || empty($content)) {
    echo json_encode(["success" => false, "message" => "Missing required fields"]);
    exit;
}

// Use transaction to update story and its genres atomically
$conn->begin_transaction();
try {
    $stmt = $conn->prepare("UPDATE stories SET title=?, content=?, updated_at=NOW() WHERE id=? AND status='draft'");
    $stmt->bind_param("ssi", $title, $content, $id);
    $stmt->execute();

    // Replace genre associations if provided
    $genre_ids = $data['genre_ids'] ?? null;
    if (is_array($genre_ids)) {
        $del = $conn->prepare("DELETE FROM story_genres WHERE story_id = ?");
        $del->bind_param('i', $id);
        $del->execute();
        $del->close();

        if (!empty($genre_ids)) {
            $ins = $conn->prepare("INSERT IGNORE INTO story_genres (story_id, genre_id) VALUES (?, ?)");
            foreach ($genre_ids as $gid) {
                $gid = (int)$gid;
                if ($gid <= 0) continue;
                $ins->bind_param('ii', $id, $gid);
                $ins->execute();
            }
            $ins->close();
        }
    }

    $conn->commit();
    echo json_encode(["success" => true, "message" => "Draft updated"]);
} catch (Exception $e) {
    $conn->rollback();
    echo json_encode(["success" => false, "message" => "Update failed"]);
}
