package com.example.inkverse.model;

public class PublishStoryRequest {
    private int story_id;

    public PublishStoryRequest(int story_id) {
        this.story_id = story_id;
    }

    public int getStoryId() {
        return story_id;
    }

    public void setStoryId(int story_id) {
        this.story_id = story_id;
    }
}