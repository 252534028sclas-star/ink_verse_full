package com.example.inkverse.model;

public class GetChaptersRequest {
    private int story_id;

    public GetChaptersRequest(int story_id) {
        this.story_id = story_id;
    }

    public int getStory_id() {
        return story_id;
    }

    public void setStory_id(int story_id) {
        this.story_id = story_id;
    }
}
