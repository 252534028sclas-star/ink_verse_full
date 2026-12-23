package com.example.inkverse.model;

public class DeleteStoryRequest {
    private int story_id;
    private int user_id;

    public DeleteStoryRequest(int story_id, int user_id) {
        this.story_id = story_id;
        this.user_id = user_id;
    }

    public int getStory_id() {
        return story_id;
    }

    public int getUser_id() {
        return user_id;
    }
}