package com.example.inkverse;

import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.PickVisualMediaRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;

import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.UpdateProfileImageResponse;
import com.example.inkverse.model.UpdateProfileRequest;
import com.example.inkverse.model.UpdateProfileResponse;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;

import okhttp3.MediaType;
import okhttp3.MultipartBody;
import okhttp3.RequestBody;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class Edit_profile extends AppCompatActivity {

    ImageView backBtn, changeProfilePic;
    EditText usernameInput, emailInput;
    Button saveBtn, cancelBtn;

    private ApiService apiService;
    private SharedPreferences sharedPreferences;
    private Uri selectedImageUri = null;

    // --- ACTIVITY RESULT LAUNCHER FOR PHOTO PICKER ---
    ActivityResultLauncher<PickVisualMediaRequest> pickMedia = registerForActivityResult(new ActivityResultContracts.PickVisualMedia(), uri -> {
        if (uri != null) {
            // Set the selected image to the ImageView
            changeProfilePic.setImageURI(uri);
            changeProfilePic.setScaleType(ImageView.ScaleType.CENTER_CROP);
            changeProfilePic.setBackground(null);
            selectedImageUri = uri;
            Toast.makeText(this, "Profile picture selected", Toast.LENGTH_SHORT).show();
        } else {
            // Handle case where no image was selected
            Toast.makeText(this, "No image selected", Toast.LENGTH_SHORT).show();
        }
    });

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_edit_profile);

        // Initialize API service
        apiService = RetrofitClient.getApiService();
        sharedPreferences = getSharedPreferences("InkVersePrefs", MODE_PRIVATE);

        // ----------- FIND VIEWS ----------
        backBtn = findViewById(R.id.backBtn);
        changeProfilePic = findViewById(R.id.changeProfilePic);
        usernameInput = findViewById(R.id.username);
        emailInput = findViewById(R.id.email);
        saveBtn = findViewById(R.id.saveBtn);
        cancelBtn = findViewById(R.id.cancelBtn);

        // Load current profile data
        loadCurrentProfile();

        // ----------- BACK BUTTON ----------
        backBtn.setOnClickListener(v -> finish());

        // ----------- SAVE BUTTON ----------
        saveBtn.setOnClickListener(v -> saveProfile());

        // ----------- CANCEL BUTTON ----------
        cancelBtn.setOnClickListener(v -> finish());

        // ----------- CHANGE PROFILE PICTURE ----------
        changeProfilePic.setOnClickListener(v ->
                // Launch the photo picker and let the user choose only images.
                pickMedia.launch(new PickVisualMediaRequest.Builder().setMediaType(ActivityResultContracts.PickVisualMedia.ImageOnly.INSTANCE).build()));
    }

    private void loadCurrentProfile() {
        String username = sharedPreferences.getString("username", "");
        String email = sharedPreferences.getString("email", "");
        usernameInput.setText(username);
        emailInput.setText(email);
    }

    private void saveProfile() {
        String username = usernameInput.getText().toString().trim();
        String email = emailInput.getText().toString().trim();

        // Simple validation
        if (username.isEmpty() || email.isEmpty()) {
            Toast.makeText(this, "Please fill all required fields", Toast.LENGTH_SHORT).show();
            return;
        }

        int userId = sharedPreferences.getInt("user_id", -1);
        if (userId == -1) {
            Toast.makeText(this, "User not logged in", Toast.LENGTH_SHORT).show();
            return;
        }

        // If image selected, upload it first
        if (selectedImageUri != null) {
            uploadProfileImage(userId, username, email);
        } else {
            updateProfile(userId, username, email);
        }
    }

    private void uploadProfileImage(int userId, String username, String email) {
        try {
            InputStream inputStream = getContentResolver().openInputStream(selectedImageUri);
            if (inputStream == null) {
                Toast.makeText(this, "Cannot open image file", Toast.LENGTH_SHORT).show();
                return;
            }
            
            File tempFile = File.createTempFile("profile", ".jpg", getCacheDir());
            FileOutputStream outputStream = new FileOutputStream(tempFile);
            byte[] buffer = new byte[1024];
            int length;
            while ((length = inputStream.read(buffer)) > 0) {
                outputStream.write(buffer, 0, length);
            }
            outputStream.close();
            inputStream.close();
            
            android.util.Log.d("ProfileUpload", "Temp file created: " + tempFile.getAbsolutePath());
            android.util.Log.d("ProfileUpload", "File size: " + tempFile.length());

            // Create RequestBody with proper JPEG mime type
            RequestBody requestFile = RequestBody.create(MediaType.parse("image/jpeg"), tempFile);
            MultipartBody.Part body = MultipartBody.Part.createFormData("profile_image", "profile_" + userId + ".jpg", requestFile);
            RequestBody userIdBody = RequestBody.create(MediaType.parse("text/plain"), String.valueOf(userId));

            android.util.Log.d("ProfileUpload", "Sending multipart request...");
            
            Call<UpdateProfileImageResponse> call = apiService.updateProfileImage(body, userIdBody);
            call.enqueue(new Callback<UpdateProfileImageResponse>() {
                @Override
                public void onResponse(Call<UpdateProfileImageResponse> call, Response<UpdateProfileImageResponse> response) {
                    android.util.Log.d("ProfileUpload", "Response code: " + response.code());
                    
                    if (response.isSuccessful() && response.body() != null) {
                        android.util.Log.d("ProfileUpload", "Success: " + response.body().isSuccess());
                        
                        if (response.body().isSuccess()) {
                            android.util.Log.d("ProfileUpload", "Image URL: " + response.body().getImage_url());
                            
                            // Cache the image URL in SharedPreferences
                            SharedPreferences.Editor editor = sharedPreferences.edit();
                            editor.putString("profile_image_url", response.body().getImage_url());
                            editor.apply();
                            
                            Toast.makeText(Edit_profile.this, "Image uploaded successfully!", Toast.LENGTH_SHORT).show();
                            
                            // Image uploaded, now update profile
                            updateProfile(userId, username, email);
                        } else {
                            Toast.makeText(Edit_profile.this, "Upload failed: " + response.body().getMessage(), Toast.LENGTH_SHORT).show();
                            android.util.Log.d("ProfileUpload", "Upload failed: " + response.body().getMessage());
                        }
                    } else {
                        Toast.makeText(Edit_profile.this, "Failed to upload image: " + response.code(), Toast.LENGTH_SHORT).show();
                        android.util.Log.e("ProfileUpload", "Failed response: " + response.code());
                    }
                }

                @Override
                public void onFailure(Call<UpdateProfileImageResponse> call, Throwable t) {
                    Toast.makeText(Edit_profile.this, "Network error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
                    android.util.Log.e("ProfileUpload", "Failure: " + t.getMessage(), t);
                }
            });
        } catch (IOException e) {
            Toast.makeText(this, "Error processing image: " + e.getMessage(), Toast.LENGTH_SHORT).show();
            android.util.Log.e("ProfileUpload", "Error: " + e.getMessage(), e);
        }
    }

    private void updateProfile(int userId, String username, String email) {
        UpdateProfileRequest request = new UpdateProfileRequest(userId, username, email);
        Call<UpdateProfileResponse> call = apiService.updateProfile(request);
        call.enqueue(new Callback<UpdateProfileResponse>() {
            @Override
            public void onResponse(Call<UpdateProfileResponse> call, Response<UpdateProfileResponse> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    // Update shared preferences
                    SharedPreferences.Editor editor = sharedPreferences.edit();
                    editor.putString("username", username);
                    editor.putString("email", email);
                    editor.apply();

                    Toast.makeText(Edit_profile.this, "Profile Updated!", Toast.LENGTH_SHORT).show();

                    // After saving, return to Profile page
                    Intent intent = new Intent(Edit_profile.this, profile.class);
                    startActivity(intent);
                    finish();
                } else {
                    Toast.makeText(Edit_profile.this, "Failed to update profile", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<UpdateProfileResponse> call, Throwable t) {
                Toast.makeText(Edit_profile.this, "Network error", Toast.LENGTH_SHORT).show();
            }
        });
    }
}
