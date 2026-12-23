package com.example.inkverse.model;

public class Story {
    private int id;
    private String title;
    private String description;
    private String cover_image_url;
    private int reads;
    private int likes;
    private String created_at;
    private String status;
    private String author;

    public Story(int id, String title, String description, String cover_image_url, int reads, int likes, String created_at, String status, String author) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.cover_image_url = cover_image_url;
        this.reads = reads;
        this.likes = likes;
        this.created_at = created_at;
        this.status = status;
        this.author = author;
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

    public String getCover_image_url() {
        return cover_image_url;
    }

    public void setCover_image_url(String cover_image_url) {
        this.cover_image_url = cover_image_url;
    }

    public int getReads() {
        return reads;
    }

    public void setReads(int reads) {
        this.reads = reads;
    }

    public int getLikes() {
        return likes;
    }

    public void setLikes(int likes) {
        this.likes = likes;
    }

    public String getCreated_at() {
        return created_at;
    }

    public void setCreated_at(String created_at) {
        this.created_at = created_at;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getAuthor() {
        return author;
    }

    public void setAuthor(String author) {
        this.author = author;
    }
}
