package com.example.inkverse.model;

public class GetDraftsRequest {
    private int user_id;

    public GetDraftsRequest(int user_id) {
        this.user_id = user_id;
    }

    public int getUserId() {
        return user_id;
    }

    public void setUserId(int user_id) {
        this.user_id = user_id;
    }
}