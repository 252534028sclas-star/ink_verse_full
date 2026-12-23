package com.example.inkverse.model;

public class GetChapterContentRequest {
    private int chapter_id;

    public GetChapterContentRequest(int chapter_id) {
        this.chapter_id = chapter_id;
    }

    public int getChapter_id() {
        return chapter_id;
    }

    public void setChapter_id(int chapter_id) {
        this.chapter_id = chapter_id;
    }
}
