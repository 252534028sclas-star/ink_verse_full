package com.example.inkverse;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.Spinner;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.PickVisualMediaRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;

import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.SaveDraftRequest;
import com.example.inkverse.model.SaveDraftResponse;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import okhttp3.MediaType;
import okhttp3.MultipartBody;
import okhttp3.RequestBody;
import okhttp3.ResponseBody;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class New_Story extends AppCompatActivity {

    ImageView backBtn, changeProfilePic;
    Spinner genreSpinner;
    Button saveStoryBtn;
    EditText storyTitle, storyDescription, storyContent;

    private ApiService apiService;
    private Uri selectedImageUri;
    private String uploadedImagePath;

    // --- ACTIVITY RESULT LAUNCHER FOR PHOTO PICKER ---
    ActivityResultLauncher<PickVisualMediaRequest> pickMedia = registerForActivityResult(new ActivityResultContracts.PickVisualMedia(), uri -> {
        if (uri != null) {
            selectedImageUri = uri;
            // Set the selected image to the ImageView
            changeProfilePic.setImageURI(uri);
            changeProfilePic.setScaleType(ImageView.ScaleType.CENTER_CROP);
            changeProfilePic.setBackground(null);
            // Upload the image immediately
            uploadImage(uri);
        } else {
            // Handle case where no image was selected
            Toast.makeText(this, "No image selected", Toast.LENGTH_SHORT).show();
        }
    });

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_new_story);

        // Initialize API service
        apiService = RetrofitClient.getClient().create(ApiService.class);

        // ---------------- FIND VIEWS ----------------
        backBtn = findViewById(R.id.backBtn);
        changeProfilePic = findViewById(R.id.changeProfilePic);
        storyTitle = findViewById(R.id.storyTitle);
        genreSpinner = findViewById(R.id.genreSpinner);
        storyDescription = findViewById(R.id.storyDescription);
        storyContent = findViewById(R.id.storyContent);
        saveStoryBtn = findViewById(R.id.saveStoryBtn);

        // ---------------- BACK BUTTON ----------------
        backBtn.setOnClickListener(v -> finish());

        // ---------------- COVER UPLOAD ----------------
        changeProfilePic.setOnClickListener(v -> pickMedia.launch(new PickVisualMediaRequest.Builder()
                .setMediaType(ActivityResultContracts.PickVisualMedia.ImageOnly.INSTANCE)
                .build()));

        // ----------------- GENRE SPINNER -----------------
        ArrayAdapter<CharSequence> adapter = ArrayAdapter.createFromResource(this,
                R.array.story_genres, android.R.layout.simple_spinner_item);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        genreSpinner.setAdapter(adapter);

        // ---------------- SAVE STORY ----------------
        saveStoryBtn.setOnClickListener(v -> saveStory());
    }

    private void uploadImage(Uri imageUri) {
        try {
            // Get input stream from URI
            InputStream inputStream = getContentResolver().openInputStream(imageUri);
            if (inputStream == null) {
                Toast.makeText(this, "Failed to read image", Toast.LENGTH_SHORT).show();
                return;
            }

            // Create a temporary file
            File tempFile = File.createTempFile("story_cover", ".jpg", getCacheDir());
            FileOutputStream outputStream = new FileOutputStream(tempFile);

            // Copy the input stream to the file
            byte[] buffer = new byte[1024];
            int length;
            while ((length = inputStream.read(buffer)) > 0) {
                outputStream.write(buffer, 0, length);
            }

            outputStream.close();
            inputStream.close();

            // Create multipart request body
            RequestBody requestFile = RequestBody.create(MediaType.parse("image/*"), tempFile);
            MultipartBody.Part body = MultipartBody.Part.createFormData("image", tempFile.getName(), requestFile);

            // For now, we'll upload after saving the draft. Store the temp file path.
            uploadedImagePath = tempFile.getAbsolutePath();
            Toast.makeText(this, "Image selected successfully", Toast.LENGTH_SHORT).show();

        } catch (IOException e) {
            Toast.makeText(this, "Failed to process image: " + e.getMessage(), Toast.LENGTH_SHORT).show();
        }
    }

    private void uploadImageToServer(int draftId) {
        try {
            // Create File object from the stored path
            File imageFile = new File(uploadedImagePath);
            if (!imageFile.exists()) {
                Toast.makeText(this, "Image file not found", Toast.LENGTH_SHORT).show();
                return;
            }

            // Create multipart request body
            RequestBody requestFile = RequestBody.create(MediaType.parse("image/*"), imageFile);
            MultipartBody.Part body = MultipartBody.Part.createFormData("image", imageFile.getName(), requestFile);

            // Create story_id request body
            RequestBody storyIdBody = RequestBody.create(MediaType.parse("text/plain"), String.valueOf(draftId));

            // Make the API call
            Call<ResponseBody> call = apiService.uploadImage(body, storyIdBody);
            call.enqueue(new Callback<ResponseBody>() {
                @Override
                public void onResponse(Call<ResponseBody> call, Response<ResponseBody> response) {
                    if (response.isSuccessful()) {
                        Toast.makeText(New_Story.this, "Draft saved with image successfully!", Toast.LENGTH_SHORT).show();
                    } else {
                        Toast.makeText(New_Story.this, "Draft saved but image upload failed", Toast.LENGTH_SHORT).show();
                    }
                    // Navigate back regardless
                    Intent intent = new Intent(New_Story.this, write.class);
                    startActivity(intent);
                    finish();
                }

                @Override
                public void onFailure(Call<ResponseBody> call, Throwable t) {
                    Toast.makeText(New_Story.this, "Draft saved but image upload failed: " + t.getMessage(), Toast.LENGTH_SHORT).show();
                    // Still navigate back
                    Intent intent = new Intent(New_Story.this, write.class);
                    startActivity(intent);
                    finish();
                }
            });

        } catch (Exception e) {
            Toast.makeText(this, "Failed to upload image: " + e.getMessage(), Toast.LENGTH_SHORT).show();
        }
    }

    private void saveStory() {
        String title = storyTitle.getText().toString().trim();
        String genre = genreSpinner.getSelectedItem().toString();
        String description = storyDescription.getText().toString().trim();
        String content = storyContent.getText().toString().trim();

        // Basic validation
        if (title.isEmpty()) {
            Toast.makeText(this, "Please enter a story title", Toast.LENGTH_SHORT).show();
            return;
        }

        if (genre.equals("Select a genre")) {
            Toast.makeText(this, "Please select a genre", Toast.LENGTH_SHORT).show();
            return;
        }

        if (description.isEmpty()) {
            Toast.makeText(this, "Please enter a description", Toast.LENGTH_SHORT).show();
            return;
        }

        if (content.isEmpty()) {
            Toast.makeText(this, "Please enter story content", Toast.LENGTH_SHORT).show();
            return;
        }

        int userId = getUserId();
        if (userId == -1) {
            Toast.makeText(this, "Please login first", Toast.LENGTH_SHORT).show();
            return;
        }

        // Convert genre to genre ID (you'll need to map this properly)
        List<Integer> genreIds = getGenreIdsFromName(genre);

        // Create draft request with all fields including content
        SaveDraftRequest request = new SaveDraftRequest(userId, title, content, genreIds);
        request.setDescription(description);

        // Save draft via API
        Call<SaveDraftResponse> call = apiService.saveDraft(request);
        call.enqueue(new Callback<SaveDraftResponse>() {
            @Override
            public void onResponse(Call<SaveDraftResponse> call, Response<SaveDraftResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    SaveDraftResponse saveResponse = response.body();
                    if (saveResponse.isSuccess()) {
                        int draftId = saveResponse.getDraftId();

                        // If we have an image to upload, upload it now
                        if (uploadedImagePath != null && !uploadedImagePath.isEmpty()) {
                            uploadImageToServer(draftId);
                        } else {
                            // No image, just show success
                            Toast.makeText(New_Story.this, "Draft saved successfully!", Toast.LENGTH_SHORT).show();
                            Intent intent = new Intent(New_Story.this, write.class);
                            startActivity(intent);
                            finish();
                        }
                    } else {
                        Toast.makeText(New_Story.this, "Failed: " + saveResponse.getMessage(), Toast.LENGTH_SHORT).show();
                    }
                } else {
                    Toast.makeText(New_Story.this, "Failed to save draft", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<SaveDraftResponse> call, Throwable t) {
                Toast.makeText(New_Story.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private int getUserId() {
        return getSharedPreferences("InkVersePrefs", MODE_PRIVATE)
                .getInt("user_id", -1);
    }

    private List<Integer> getGenreIdsFromName(String genreName) {
        // Map genre names to IDs based on database (matches complete_setup.php)
        List<Integer> genreIds = new ArrayList<>();
        switch (genreName.toLowerCase()) {
            case "fantasy":
                genreIds.add(2);
                break;
            case "science fiction":
                genreIds.add(3);
                break;
            case "mystery":
                genreIds.add(4);
                break;
            case "romance":
                genreIds.add(5);
                break;
            case "horror":
                genreIds.add(6);
                break;
            case "thriller":
                genreIds.add(7);
                break;
            case "adventure":
                genreIds.add(8);
                break;
            case "teen fiction":
                genreIds.add(9);
                break;
            case "poetry":
                genreIds.add(10);
                break;
            case "non-fiction":
                genreIds.add(11);
                break;
            case "new adult":
                genreIds.add(12);
                break;
            case "short story":
                genreIds.add(13);
                break;
            case "historical fiction":
                genreIds.add(14);
                break;
            default:
                genreIds.add(2); // Default to Fantasy
                break;
        }
        return genreIds;
    }
}
