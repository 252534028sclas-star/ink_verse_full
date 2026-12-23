package com.example.inkverse.model;

public class LibraryRequest {
    private int user_id;
    private String status;

    public LibraryRequest(int user_id, String status) {
        this.user_id = user_id;
        this.status = status;
    }

    public int getUserId() {
        return user_id;
    }

    public void setUserId(int user_id) {
        this.user_id = user_id;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}