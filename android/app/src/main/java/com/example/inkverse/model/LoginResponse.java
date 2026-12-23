package com.example.inkverse.model;

public class LoginResponse {
    private String status;
    private String message;
    private String user_id;
    private String username;

    public LoginResponse(String status, String message, String user_id, String username) {
        this.status = status;
        this.message = message;
        this.user_id = user_id;
        this.username = username;
    }

    // Getters and setters
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getUser_id() { return user_id; }
    public void setUser_id(String user_id) { this.user_id = user_id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
}