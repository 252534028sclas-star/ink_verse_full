package com.example.inkverse.model;

public class SignupResponse {
    private String status;
    private String message;
    private String user_id;

    public SignupResponse(String status, String message, String user_id) {
        this.status = status;
        this.message = message;
        this.user_id = user_id;
    }

    // Getters and setters
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getUser_id() { return user_id; }
    public void setUser_id(String user_id) { this.user_id = user_id; }
}