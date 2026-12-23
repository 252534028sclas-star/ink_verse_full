package com.example.inkverse.model;

import com.google.gson.annotations.SerializedName;

import java.util.List;

public class HomepageResponse {
    private boolean success;
    private HomepageData homepage;

    public HomepageResponse(boolean success, HomepageData homepage) {
        this.success = success;
        this.homepage = homepage;
    }

    public boolean isSuccess() {
        return success;
    }

    public HomepageData getHomepage() {
        return homepage;
    }

    public static class HomepageData {
        @SerializedName("top_picks")
        private List<BookItem> top_picks;
        @SerializedName("continue_reading")
        private List<BookItem> continue_reading;
        @SerializedName("recommended")
        private List<BookItem> recommended;

        public HomepageData(List<BookItem> top_picks, List<BookItem> continue_reading, List<BookItem> recommended) {
            this.top_picks = top_picks;
            this.continue_reading = continue_reading;
            this.recommended = recommended;
        }

        public List<BookItem> getTopPicks() {
            return top_picks;
        }

        public List<BookItem> getContinueReading() {
            return continue_reading;
        }

        public List<BookItem> getRecommended() {
            return recommended;
        }
    }

    public static class BookItem {
        private int id;
        private String title;
        private String author;
        @SerializedName("cover_image")
        private String cover_image;

        public BookItem(int id, String title, String author, String cover_image) {
            this.id = id;
            this.title = title;
            this.author = author;
            this.cover_image = cover_image;
        }

        public int getId() {
            return id;
        }

        public String getTitle() {
            return title;
        }

        public String getAuthor() {
            return author;
        }

        public String getCoverImage() {
            return cover_image;
        }
    }
}