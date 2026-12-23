package com.example.inkverse.model;

public class RemoveFromLibraryRequest {
    private int library_id;

    public RemoveFromLibraryRequest(int library_id) {
        this.library_id = library_id;
    }

    public int getLibraryId() {
        return library_id;
    }

    public void setLibraryId(int library_id) {
        this.library_id = library_id;
    }
}