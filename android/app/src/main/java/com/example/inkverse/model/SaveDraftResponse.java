package com.example.inkverse.model;

public class SaveDraftResponse {
    private boolean success;
    private String message;
    private int draft_id;

    public SaveDraftResponse(boolean success, String message, int draft_id) {
        this.success = success;
        this.message = message;
        this.draft_id = draft_id;
    }

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public int getDraftId() {
        return draft_id;
    }

    public void setDraftId(int draft_id) {
        this.draft_id = draft_id;
    }
}
