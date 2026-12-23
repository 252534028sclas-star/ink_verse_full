package com.example.inkverse.model;

public class GetChapterContentResponse {
    private boolean success;
    private String message;
    private ChapterContent chapter;

    public boolean isSuccess() { return success; }
    public void setSuccess(boolean success) { this.success = success; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public ChapterContent getChapter() { return chapter; }
    public void setChapter(ChapterContent chapter) { this.chapter = chapter; }

    public static class ChapterContent {
        private int id;
        private String title;
        private String content;
        private int number;
        public int getId() { return id; }
        public void setId(int id) { this.id = id; }
        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }
        public String getContent() { return content; }
        public void setContent(String content) { this.content = content; }
        public int getNumber() { return number; }
        public void setNumber(int number) { this.number = number; }
    }
}
