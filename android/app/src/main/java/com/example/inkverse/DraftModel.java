package com.example.inkverse;

public class DraftModel {

    private int id;
    private String title;
    private String description;
    private String content;
    private String coverImage;
    private String author;
    private String createdAt;

    public DraftModel(int id, String title, String description, String content, String coverImage, String author, String createdAt) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.content = content;
        this.coverImage = coverImage;
        this.author = author;
        this.createdAt = createdAt;
    }

    public int getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getContent() {
        return content;
    }

    public String getCoverImage() {
        return coverImage;
    }

    public String getAuthor() {
        return author;
    }

    public String getCreatedAt() {
        return createdAt;
    }
}
