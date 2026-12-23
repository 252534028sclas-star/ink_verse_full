package com.example.inkverse.model;

import java.util.List;

public class GetDraftsResponse {
    private boolean success;
    private String message;
    private List<Draft> drafts;

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public List<Draft> getDrafts() {
        return drafts;
    }

    public void setDrafts(List<Draft> drafts) {
        this.drafts = drafts;
    }

    public static class Draft {
        private int id;
        private String title;
        private String description;
        private String content;
        private String cover_image;
        private String author;
        private String created_at;

        public Draft(int id, String title, String description, String content, String cover_image, String author, String created_at) {
            this.id = id;
            this.title = title;
            this.description = description;
            this.content = content;
            this.cover_image = cover_image;
            this.author = author;
            this.created_at = created_at;
        }

        public int getId() {
            return id;
        }

        public void setId(int id) {
            this.id = id;
        }

        public String getTitle() {
            return title;
        }

        public void setTitle(String title) {
            this.title = title;
        }

        public String getDescription() {
            return description;
        }

        public void setDescription(String description) {
            this.description = description;
        }

        public String getContent() {
            return content;
        }

        public void setContent(String content) {
            this.content = content;
        }

        public String getCoverImage() {
            return cover_image;
        }

        public void setCoverImage(String cover_image) {
            this.cover_image = cover_image;
        }

        public String getAuthor() {
            return author;
        }

        public void setAuthor(String author) {
            this.author = author;
        }

        public String getCreatedAt() {
            return created_at;
        }

        public void setCreatedAt(String created_at) {
            this.created_at = created_at;
        }
    }
}