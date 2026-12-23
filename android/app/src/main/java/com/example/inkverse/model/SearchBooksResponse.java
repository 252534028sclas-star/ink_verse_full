package com.example.inkverse.model;

import java.util.List;

public class SearchBooksResponse {
    private boolean success;
    private int count;
    private List<BookItem> books;

    public SearchBooksResponse(boolean success, int count, List<BookItem> books) {
        this.success = success;
        this.count = count;
        this.books = books;
    }

    public boolean isSuccess() {
        return success;
    }

    public int getCount() {
        return count;
    }

    public List<BookItem> getBooks() {
        return books;
    }

    public static class BookItem {
        private int id;
        private String title;
        private String author;
        private String genre;
        private String description;
        private String cover_image;

        public BookItem(int id, String title, String author, String genre, String description, String cover_image) {
            this.id = id;
            this.title = title;
            this.author = author;
            this.genre = genre;
            this.description = description;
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

        public String getGenre() {
            return genre;
        }

        public String getDescription() {
            return description;
        }

        public String getCoverImage() {
            return cover_image;
        }
    }
}