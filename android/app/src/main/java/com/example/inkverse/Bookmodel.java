package com.example.inkverse;

public class Bookmodel {
    private int id;
    private int libraryId;
    private String title;
    private String author;
    private int image;
    private String imageUrl;
    private String description;
    private String genre;
    private int progress;

    public Bookmodel(int id, String title, String author, int image, String imageUrl, String description, String genre, int progress) {
        this.id = id;
        this.libraryId = 0;
        this.title = title;
        this.author = author;
        this.image = image;
        this.imageUrl = imageUrl;
        this.description = description;
        this.genre = genre;
        this.progress = progress;
    }

    // Overloaded constructor for books without progress
    public Bookmodel(int id, String title, String author, int image, String imageUrl, String description, String genre) {
        this(id, title, author, image, imageUrl, description, genre, 0);
    }

    // Legacy constructor for backward compatibility
    public Bookmodel(String title, String author, int image, String description, String genre, int progress) {
        this(0, title, author, image, "", description, genre, progress);
    }

    // Legacy constructor for backward compatibility
    public Bookmodel(String title, String author, int image, String description, String genre) {
        this(0, title, author, image, "", description, genre, 0);
    }

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public int getLibraryId() {
        return libraryId;
    }

    public void setLibraryId(int libraryId) {
        this.libraryId = libraryId;
    }

    public String getTitle() {
        return title;
    }

    public String getAuthor() {
        return author;
    }

    public int getImage() {
        return image;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public String getDescription() {
        return description;
    }

    public String getGenre() {
        return genre;
    }

    public int getProgress() {
        return progress;
    }
}
