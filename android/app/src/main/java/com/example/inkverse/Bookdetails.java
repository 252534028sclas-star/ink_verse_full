package com.example.inkverse;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.os.Bundle;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Button;
import android.widget.Toast;

import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.StoryDetailsRequest;
import com.example.inkverse.model.StoryDetailsResponse;
import com.example.inkverse.model.SaveToLibraryRequest;
import com.example.inkverse.model.SaveToLibraryResponse;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;
import com.bumptech.glide.Glide;

public class Bookdetails extends AppCompatActivity {

    ImageView backBtn, bookCover;
    TextView bookTitle, bookAuthor, bookDescription;
    Button readButton, addToLibraryBtn;

    private ApiService apiService;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_bookdetails);

        // Initialize API service
        apiService = RetrofitClient.getClient().create(ApiService.class);

        // Apply window insets to handle status bar and navigation bar padding
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main_scroll_view), (v, insets) -> {
            Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom);
            return insets;
        });

        // 🔹 Linking XML views
        backBtn = findViewById(R.id.backBtn);
        bookCover = findViewById(R.id.bookCover);
        bookTitle = findViewById(R.id.bookTitle);
        bookAuthor = findViewById(R.id.bookAuthor);
        readButton = findViewById(R.id.readButton);
        addToLibraryBtn = findViewById(R.id.addToLibraryBtn);
        bookDescription = findViewById(R.id.bookDescription);

        // 🔹 Receive data from Intent

        int storyId = getIntent().getIntExtra("story_id", 0);
        String title = getIntent().getStringExtra("title");
        String author = getIntent().getStringExtra("author");
        int image = getIntent().getIntExtra("image", 0);
        String imageUrl = getIntent().getStringExtra("imageUrl");
        String description = getIntent().getStringExtra("description");

        android.util.Log.d("BookdetailsDebug", "Intent story_id: " + storyId + ", title: " + title + ", author: " + author);

        if (storyId > 0) {
            // Fetch real story details from API
            // Show loading state until API response arrives
            bookTitle.setText("Loading...");
            bookAuthor.setText("");
            bookDescription.setText("");
            fetchStoryDetails(storyId, imageUrl);
        } else {
            // Use provided data (fallback for hardcoded books)
            setBookData(title, author, image, description, imageUrl);
        }

        // 🔹 Back Button Function
        backBtn.setOnClickListener(v -> finish());

        // 🔹 Read Button (opens reading page or future feature)
        readButton.setOnClickListener(v -> {
            Intent intent = new Intent(Bookdetails.this, ReadActivity.class);
            intent.putExtra("story_id", storyId);
            startActivity(intent);
        });

        // 🔹 Add to Library Button
        addToLibraryBtn.setOnClickListener(v -> {
            if (storyId > 0) {
                showLibraryStatusDialog(storyId);
            } else {
                Toast.makeText(Bookdetails.this, "Cannot save: Invalid story", Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void fetchStoryDetails(int storyId, String imageUrl) {
        StoryDetailsRequest request = new StoryDetailsRequest(storyId);
        Call<StoryDetailsResponse> call = apiService.getStoryDetails(request);
        call.enqueue(new Callback<StoryDetailsResponse>() {
            @Override
            public void onResponse(Call<StoryDetailsResponse> call, Response<StoryDetailsResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    StoryDetailsResponse storyResponse = response.body();
                    if (storyResponse.isSuccess() && storyResponse.getStory() != null) {
                        StoryDetailsResponse.Story story = storyResponse.getStory();
                        android.util.Log.d("BookdetailsDebug", "API story_id: " + story.getId() + ", title: " + story.getTitle() + ", author: " + story.getAuthor());
                        setBookDataWithStats(story.getTitle(), story.getAuthor(), 0, story.getSubtitle(), imageUrl, story.getReads(), story.getLikes());
                    } else {
                        Toast.makeText(Bookdetails.this, "Story not found", Toast.LENGTH_SHORT).show();
                    }
                } else {
                    Toast.makeText(Bookdetails.this, "Failed to load story details", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<StoryDetailsResponse> call, Throwable t) {
                Toast.makeText(Bookdetails.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void setBookData(String title, String author, int image, String description, String imageUrl) {
        if (bookTitle != null && title != null) bookTitle.setText(title);
        if (bookAuthor != null && author != null) bookAuthor.setText(author);
        if (bookDescription != null && description != null) bookDescription.setText(description);
        
        // Load image from URL if available, otherwise use drawable resource
        if (bookCover != null) {
            if (imageUrl != null && !imageUrl.isEmpty()) {
                Glide.with(this)
                        .load(imageUrl)
                        .placeholder(R.drawable.ic_menu_book)
                        .error(R.drawable.ic_menu_book)
                        .into(bookCover);
            } else if (image != 0) {
                bookCover.setImageResource(image);
            }
        }
    }

    private void setBookDataWithStats(String title, String author, int image, String description, String imageUrl, int reads, int likes) {
        setBookData(title, author, image, description, imageUrl);
        // Log the stats for debugging
        android.util.Log.d("Bookdetails", "Reads: " + reads + ", Likes: " + likes);
    }

    private void showLibraryStatusDialog(int storyId) {
        String[] statusOptions = {"Saved for Later", "Currently Reading", "Completed"};
        String[] statusValues = {"saved", "current", "completed"};

        AlertDialog.Builder builder = new AlertDialog.Builder(this);
        builder.setTitle("Add to Library")
                .setItems(statusOptions, new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface dialog, int which) {
                        saveToLibrary(storyId, statusValues[which]);
                    }
                })
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void saveToLibrary(int storyId, String status) {
        int userId = getUserId();
        if (userId == -1) {
            Toast.makeText(Bookdetails.this, "Please login first", Toast.LENGTH_SHORT).show();
            return;
        }

        SaveToLibraryRequest request = new SaveToLibraryRequest(userId, storyId, status);
        Call<SaveToLibraryResponse> call = apiService.saveToLibrary(request);
        call.enqueue(new Callback<SaveToLibraryResponse>() {
            @Override
            public void onResponse(Call<SaveToLibraryResponse> call, Response<SaveToLibraryResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    SaveToLibraryResponse saveResponse = response.body();
                    if (saveResponse.isSuccess()) {
                        String statusMessage = getStatusDisplayName(status);
                        Toast.makeText(Bookdetails.this, "Added to " + statusMessage, Toast.LENGTH_SHORT).show();
                    } else {
                        Toast.makeText(Bookdetails.this, "Failed: " + saveResponse.getMessage(), Toast.LENGTH_SHORT).show();
                    }
                } else {
                    Toast.makeText(Bookdetails.this, "Failed to save to library", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<SaveToLibraryResponse> call, Throwable t) {
                Toast.makeText(Bookdetails.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private int getUserId() {
        return getSharedPreferences("InkVersePrefs", MODE_PRIVATE)
                .getInt("user_id", -1);
    }

    private String getStatusDisplayName(String status) {
        switch (status) {
            case "saved": return "Saved for Later";
            case "current": return "Currently Reading";
            case "completed": return "Completed";
            default: return status;
        }
    }
}
