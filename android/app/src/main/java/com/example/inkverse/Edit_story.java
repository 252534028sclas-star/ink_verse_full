package com.example.inkverse;

import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;

import com.bumptech.glide.Glide;
import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.ChapterRequest;
import com.example.inkverse.model.ChapterResponse;
import com.example.inkverse.model.UpdateStoryRequest;
import com.example.inkverse.model.UpdateStoryResponse;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

import okhttp3.MediaType;
import okhttp3.MultipartBody;
import okhttp3.RequestBody;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class Edit_story extends AppCompatActivity {

    ImageView backBtn, coverImageView;
    TextView storyTitleHeader;
    EditText storyTitle, storyDescription, storyContent;
    Button publishBtn, selectCoverBtn;

    private ApiService apiService;
    private int storyId = -1;
    private Uri selectedImageUri = null;
    private String originalCoverImage = null;
    private ActivityResultLauncher<Intent> photoPickerLauncher;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_edit_story);

        // Initialize API service
        apiService = RetrofitClient.getApiService();

        // Find views
        backBtn = findViewById(R.id.backBtn);
        storyTitleHeader = findViewById(R.id.storyTitleHeader);
        storyTitle = findViewById(R.id.chapterTitle);
        storyDescription = findViewById(R.id.storyEditor);
        storyContent = findViewById(R.id.storyContent);
        publishBtn = findViewById(R.id.publishBtn);
        coverImageView = findViewById(R.id.coverImageView);
        selectCoverBtn = findViewById(R.id.selectCoverBtn);

        // Setup photo picker launcher
        photoPickerLauncher = registerForActivityResult(
                new ActivityResultContracts.StartActivityForResult(),
                result -> {
                    if (result.getResultCode() == RESULT_OK && result.getData() != null) {
                        selectedImageUri = result.getData().getData();
                        if (selectedImageUri != null) {
                            Glide.with(this)
                                    .load(selectedImageUri)
                                    .placeholder(R.drawable.ic_menu_book)
                                    .into(coverImageView);
                            coverImageView.setVisibility(android.view.View.VISIBLE);
                            selectCoverBtn.setText("Change Cover Image");
                        }
                    }
                }
        );

        // Get story data from intent
        Intent intent = getIntent();
        storyId = intent.getIntExtra("story_id", -1);
        String title = intent.getStringExtra("story_title");
        String description = intent.getStringExtra("story_description");
        String content = intent.getStringExtra("story_content");
        String coverImage = intent.getStringExtra("story_cover_image");

        // Store original cover image
        originalCoverImage = coverImage;

        // Set story title and header
        storyTitleHeader.setText(title != null ? title : "Untitled");
        storyTitle.setText(title != null ? title : "");
        storyDescription.setText(description != null ? description : "");
        storyContent.setText(content != null ? content : "");

        // Load cover image if available
        if (coverImage != null && !coverImage.isEmpty()) {
            String imageUrl = RetrofitClient.BASE_URL + "inkverse/inkverse/" + coverImage;
            Glide.with(this)
                    .load(imageUrl)
                    .placeholder(R.drawable.ic_menu_book)
                    .error(R.drawable.ic_menu_book)
                    .into(coverImageView);
            coverImageView.setVisibility(android.view.View.VISIBLE);
        }

        // Back button
        backBtn.setOnClickListener(v -> finish());

        // Select cover button
        selectCoverBtn.setOnClickListener(v -> openPhotoPicker());

        // Save button
        publishBtn.setOnClickListener(v -> {
            String newTitle = storyTitle.getText().toString().trim();
            String newDescription = storyDescription.getText().toString().trim();

            if (newTitle.isEmpty()) {
                Toast.makeText(this, "Please enter a story title", Toast.LENGTH_SHORT).show();
                return;
            }

            if (newDescription.isEmpty()) {
                Toast.makeText(this, "Please enter a story description", Toast.LENGTH_SHORT).show();
                return;
            }

            if (storyId == -1) {
                Toast.makeText(this, "Invalid story ID", Toast.LENGTH_SHORT).show();
                return;
            }

            // If new cover image selected, upload it first
            if (selectedImageUri != null) {
                uploadCoverImageThenUpdate(newTitle, newDescription);
            } else {
                updateStory(newTitle, newDescription);
            }
        });
    }

    private void openPhotoPicker() {
        Intent intent = new Intent(Intent.ACTION_PICK, MediaStore.Images.Media.EXTERNAL_CONTENT_URI);
        photoPickerLauncher.launch(intent);
    }

    private void uploadCoverImageThenUpdate(String title, String description) {
        try {
            // Convert URI to file
            File imageFile = new File(getCacheDir(), "cover_" + System.currentTimeMillis() + ".jpg");
            
            // Get bitmap from URI and save as file
            Bitmap bitmap = MediaStore.Images.Media.getBitmap(getContentResolver(), selectedImageUri);
            FileOutputStream fos = new FileOutputStream(imageFile);
            bitmap.compress(Bitmap.CompressFormat.JPEG, 85, fos);
            fos.close();

            // Create multipart request for image upload
            RequestBody requestFile = RequestBody.create(imageFile, MediaType.parse("image/jpeg"));
            MultipartBody.Part body = MultipartBody.Part.createFormData("image", imageFile.getName(), requestFile);
            RequestBody storyIdBody = RequestBody.create(String.valueOf(storyId), MediaType.parse("text/plain"));

            // Call upload endpoint
            Call<okhttp3.ResponseBody> uploadCall = apiService.uploadImage(body, storyIdBody);
            uploadCall.enqueue(new Callback<okhttp3.ResponseBody>() {
                @Override
                public void onResponse(Call<okhttp3.ResponseBody> call, Response<okhttp3.ResponseBody> response) {
                    if (response.isSuccessful()) {
                        // Image uploaded, now update the story
                        updateStory(title, description);
                    } else {
                        Toast.makeText(Edit_story.this, "Failed to upload cover image", Toast.LENGTH_SHORT).show();
                    }
                }

                @Override
                public void onFailure(Call<okhttp3.ResponseBody> call, Throwable t) {
                    Toast.makeText(Edit_story.this, "Error uploading image: " + t.getMessage(), Toast.LENGTH_SHORT).show();
                }
            });
        } catch (IOException e) {
            Toast.makeText(this, "Error processing image: " + e.getMessage(), Toast.LENGTH_SHORT).show();
        }
    }

    private void updateStory(String title, String description) {
        // Create update request for story metadata
        UpdateStoryRequest storyRequest = new UpdateStoryRequest(storyId, title, description, true);

        // Make API call to update story metadata
        Call<UpdateStoryResponse> call = apiService.updateStory(storyRequest);
        call.enqueue(new Callback<UpdateStoryResponse>() {
            @Override
            public void onResponse(Call<UpdateStoryResponse> call, Response<UpdateStoryResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    UpdateStoryResponse updateResponse = response.body();
                    if (updateResponse.isSuccess()) {
                        // Now save the chapter content
                        saveChapterContent();
                    } else {
                        Toast.makeText(Edit_story.this, "Failed to update: " + updateResponse.getMessage(), Toast.LENGTH_SHORT).show();
                    }
                } else {
                    Toast.makeText(Edit_story.this, "Failed to update story", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<UpdateStoryResponse> call, Throwable t) {
                Toast.makeText(Edit_story.this, "Network error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void saveChapterContent() {
        String content = storyContent.getText().toString().trim();
        
        if (content.isEmpty()) {
            Toast.makeText(this, "Please add story content", Toast.LENGTH_SHORT).show();
            return;
        }

        // Create chapter request
        ChapterRequest chapterRequest = new ChapterRequest(storyId, 1, "Chapter 1", content);

        // Make API call to save chapter
        Call<ChapterResponse> call = apiService.saveChapter(chapterRequest);
        call.enqueue(new Callback<ChapterResponse>() {
            @Override
            public void onResponse(Call<ChapterResponse> call, Response<ChapterResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    ChapterResponse chapterResponse = response.body();
                    if (chapterResponse.isSuccess()) {
                        Toast.makeText(Edit_story.this, "Story updated successfully!", Toast.LENGTH_SHORT).show();
                        
                        // Return to profile page
                        Intent intent = new Intent(Edit_story.this, profile.class);
                        startActivity(intent);
                        finish();
                    } else {
                        Toast.makeText(Edit_story.this, "Failed to save chapter: " + chapterResponse.getMessage(), Toast.LENGTH_SHORT).show();
                    }
                } else {
                    Toast.makeText(Edit_story.this, "Failed to save chapter", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<ChapterResponse> call, Throwable t) {
                Toast.makeText(Edit_story.this, "Network error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }
}
