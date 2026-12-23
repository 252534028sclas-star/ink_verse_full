package com.example.inkverse.model;

public class RemoveFromLibraryResponse {
    private boolean success;
    private String message;

    public RemoveFromLibraryResponse(boolean success, String message) {
        this.success = success;
        this.message = message;
    }

    public boolean isSuccess() {
        return success;
    }

    public String getMessage() {
        return message;
    }
}