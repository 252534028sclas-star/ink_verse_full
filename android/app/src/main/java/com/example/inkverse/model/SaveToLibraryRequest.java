package com.example.inkverse.model;

public class SaveToLibraryRequest {
    private int user_id;
    private int story_id;
    private String status;

    public SaveToLibraryRequest(int user_id, int story_id, String status) {
        this.user_id = user_id;
        this.story_id = story_id;
        this.status = status;
    }

    public int getUserId() {
        return user_id;
    }

    public void setUserId(int user_id) {
        this.user_id = user_id;
    }

    public int getStoryId() {
        return story_id;
    }

    public void setStoryId(int story_id) {
        this.story_id = story_id;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}