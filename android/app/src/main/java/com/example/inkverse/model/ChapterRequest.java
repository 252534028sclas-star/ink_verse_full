package com.example.inkverse.model;

public class ChapterRequest {
    private int story_id;
    private int chapter_number;
    private String title;
    private String content;

    public ChapterRequest(int story_id, int chapter_number, String title, String content) {
        this.story_id = story_id;
        this.chapter_number = chapter_number;
        this.title = title;
        this.content = content;
    }

    // Getters
    public int getStoryId() {
        return story_id;
    }

    public int getChapterNumber() {
        return chapter_number;
    }

    public String getTitle() {
        return title;
    }

    public String getContent() {
        return content;
    }

    // Setters
    public void setStoryId(int story_id) {
        this.story_id = story_id;
    }

    public void setChapterNumber(int chapter_number) {
        this.chapter_number = chapter_number;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public void setContent(String content) {
        this.content = content;
    }
}
