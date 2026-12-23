package com.example.inkverse.model;

import java.util.List;

public class SaveGenresRequest {
    private int user_id;
    private List<String> genres;

    public SaveGenresRequest(int user_id, List<String> genres) {
        this.user_id = user_id;
        this.genres = genres;
    }

    // Getters and setters
    public int getUser_id() { return user_id; }
    public void setUser_id(int user_id) { this.user_id = user_id; }

    public List<String> getGenres() { return genres; }
    public void setGenres(List<String> genres) { this.genres = genres; }
}