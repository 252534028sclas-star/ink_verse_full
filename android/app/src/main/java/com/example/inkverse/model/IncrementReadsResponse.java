package com.example.inkverse.model;

public class IncrementReadsResponse {
    private boolean success;
    private String message;
    private int reads;

    public boolean isSuccess() { return success; }
    public void setSuccess(boolean success) { this.success = success; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public int getReads() { return reads; }
    public void setReads(int reads) { this.reads = reads; }
}
