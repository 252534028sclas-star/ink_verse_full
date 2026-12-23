package com.example.inkverse;

import java.util.List;

public class ChaptersResponse {
    private boolean success;
    private List<Chapter> chapters;

    public ChaptersResponse(boolean success, List<Chapter> chapters) {
        this.success = success;
        this.chapters = chapters;
    }

    public boolean isSuccess() { return success; }
    public List<Chapter> getChapters() { return chapters; }
}