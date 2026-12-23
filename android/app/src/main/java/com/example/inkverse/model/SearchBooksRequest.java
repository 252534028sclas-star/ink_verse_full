package com.example.inkverse.model;

public class SearchBooksRequest {
    private String search;
    private String genre;

    public SearchBooksRequest(String search, String genre) {
        this.search = search;
        this.genre = genre;
    }

    public String getSearch() {
        return search;
    }

    public void setSearch(String search) {
        this.search = search;
    }

    public String getGenre() {
        return genre;
    }

    public void setGenre(String genre) {
        this.genre = genre;
    }
}