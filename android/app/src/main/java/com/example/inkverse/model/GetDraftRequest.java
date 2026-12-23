package com.example.inkverse.model;

public class GetDraftRequest {
    private int draft_id;

    public GetDraftRequest(int draft_id) {
        this.draft_id = draft_id;
    }

    public int getDraftId() {
        return draft_id;
    }

    public void setDraftId(int draft_id) {
        this.draft_id = draft_id;
    }
}