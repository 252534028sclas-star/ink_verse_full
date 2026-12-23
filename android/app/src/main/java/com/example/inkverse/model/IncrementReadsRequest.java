package com.example.inkverse.model;

public class IncrementReadsRequest {
    private int story_id;
    private int chapter_id;

    public IncrementReadsRequest(int story_id, int chapter_id) {
        this.story_id = story_id;
        this.chapter_id = chapter_id;
    }

    public int getStory_id() { return story_id; }
    public void setStory_id(int story_id) { this.story_id = story_id; }
    public int getChapter_id() { return chapter_id; }
    public void setChapter_id(int chapter_id) { this.chapter_id = chapter_id; }
}
