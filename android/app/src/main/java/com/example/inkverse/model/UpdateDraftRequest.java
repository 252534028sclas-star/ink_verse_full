package com.example.inkverse.model;

import java.util.List;

public class UpdateDraftRequest {
    private int id;
    private String title;
    private String content;
    private List<Integer> genre_ids;

    public UpdateDraftRequest(int id, String title, String content, List<Integer> genre_ids) {
        this.id = id;
        this.title = title;
        this.content = content;
        this.genre_ids = genre_ids;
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
}
