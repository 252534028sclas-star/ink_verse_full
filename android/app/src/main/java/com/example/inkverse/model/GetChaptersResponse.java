package com.example.inkverse.model;

import java.util.List;

public class GetChaptersResponse {
    private boolean success;
    private String message;
    private List<Chapter> chapters;

    public boolean isSuccess() { return success; }
    public void setSuccess(boolean success) { this.success = success; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public List<Chapter> getChapters() { return chapters; }
    public void setChapters(List<Chapter> chapters) { this.chapters = chapters; }

    public static class Chapter {
        private int id;
        private String title;
        private int number;
        public int getId() { return id; }
        public void setId(int id) { this.id = id; }
        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }
        public int getNumber() { return number; }
        public void setNumber(int number) { this.number = number; }
    }
}
