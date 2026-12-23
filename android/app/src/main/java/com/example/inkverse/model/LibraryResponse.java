package com.example.inkverse.model;

import java.util.List;

public class LibraryResponse {
    private boolean success;
    private String status;
    private List<LibraryItem> items;

    public LibraryResponse(boolean success, String status, List<LibraryItem> items) {
        this.success = success;
        this.status = status;
        this.items = items;
    }

    public boolean isSuccess() {
        return success;
    }

    public String getStatus() {
        return status;
    }

    public List<LibraryItem> getItems() {
        return items;
    }

    public static class LibraryItem {
        private int library_id;
        private int story_id;
        private String title;
        private String subtitle;
        private String cover_image;
        private String story_status;
        private String created_at;

        public LibraryItem(int library_id, int story_id, String title, String subtitle,
                          String cover_image, String story_status, String created_at) {
            this.library_id = library_id;
            this.story_id = story_id;
            this.title = title;
            this.subtitle = subtitle;
            this.cover_image = cover_image;
            this.story_status = story_status;
            this.created_at = created_at;
        }

        public int getLibraryId() {
            return library_id;
        }

        public int getStoryId() {
            return story_id;
        }

        public String getTitle() {
            return title;
        }

        public String getSubtitle() {
            return subtitle;
        }

        public String getCoverImage() {
            return cover_image;
        }

        public String getStoryStatus() {
            return story_status;
        }

        public String getCreatedAt() {
            return created_at;
        }
    }
}