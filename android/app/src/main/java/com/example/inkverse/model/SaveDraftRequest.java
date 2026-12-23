package com.example.inkverse.model;

import com.google.gson.annotations.SerializedName;

import java.util.List;

public class SaveDraftRequest {
    @SerializedName("user_id")
    private int user_id;
    private String title;
    private String description;
    private String content;
    @SerializedName("genre_ids")
    private List<Integer> genre_ids;
    @SerializedName("image_path")
    private String image_path;

    public SaveDraftRequest(int user_id, String title, String content, List<Integer> genre_ids) {
        this.user_id = user_id;
        this.title = title;
        this.content = content;
        this.genre_ids = genre_ids;
        this.description = "";  // Initialize empty
    }

    public SaveDraftRequest(int user_id, String title, String content, List<Integer> genre_ids, String image_path) {
        this.user_id = user_id;
        this.title = title;
        this.content = content;
        this.genre_ids = genre_ids;
        this.image_path = image_path;
        this.description = "";  // Initialize empty
    }

    public int getUserId() {
        return user_id;
    }

    public void setUserId(int user_id) {
        this.user_id = user_id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public List<Integer> getGenreIds() {
        return genre_ids;
    }

    public void setGenreIds(List<Integer> genre_ids) {
        this.genre_ids = genre_ids;
    }

    public String getImagePath() {
        return image_path;
    }

    public void setImagePath(String image_path) {
        this.image_path = image_path;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
