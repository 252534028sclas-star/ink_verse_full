package com.example.inkverse.model;

public class UpdateStoryRequest {
    private int story_id;
    private String content;
    private String status;
    private String title;
    private String description;

    // Constructor for updating content and status (draft publishing)
    public UpdateStoryRequest(int story_id, String content, String status) {
        this.story_id = story_id;
        this.content = content;
        this.status = status;
        this.title = null;
        this.description = null;
    }

    // Constructor for updating title and description (story editing)
    public UpdateStoryRequest(int story_id, String title, String description, boolean isEditing) {
        this.story_id = story_id;
        this.title = title;
        this.description = description;
        this.content = null;
        this.status = null;
    }

    public int getStoryId() {
        return story_id;
    }

    public void setStoryId(int story_id) {
        this.story_id = story_id;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}