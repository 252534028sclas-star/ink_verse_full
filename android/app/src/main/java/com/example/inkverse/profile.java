
package com.example.inkverse;

import android.graphics.Color;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.content.res.ColorStateList;
import android.graphics.PorterDuff;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.example.inkverse.adapter.StoriesAdapter;
import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.GetUserStoriesRequest;
import com.example.inkverse.model.GetUserStoriesResponse;
import com.example.inkverse.model.ProfileRequest;
import com.example.inkverse.model.ProfileResponse;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.content.res.ColorStateList;
import android.graphics.PorterDuff;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.example.inkverse.adapter.StoriesAdapter;
import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.GetUserStoriesRequest;
import com.example.inkverse.model.GetUserStoriesResponse;
import com.example.inkverse.model.ProfileRequest;
import com.example.inkverse.model.ProfileResponse;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class profile extends AppCompatActivity {

    // Bottom Nav Icons
    ImageView navHome, navSearch, navLibrary, navWrite, navProfile;

    // Profile buttons
    Button editProfileBtn, logoutBtn;

    // Profile views
    ImageView profileImage;
    TextView usernameText;
    RecyclerView storiesRecyclerView;
    TextView emptyStoriesText;

    private ApiService apiService;
    private SharedPreferences sharedPreferences;
    private StoriesAdapter storiesAdapter;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_profile); // your XML file

        // Initialize API service
        apiService = RetrofitClient.getApiService();
        sharedPreferences = getSharedPreferences("InkVersePrefs", MODE_PRIVATE);

        // ---------------------------- FIND VIEWS ----------------------------
        editProfileBtn = findViewById(R.id.editProfileBtn);
        logoutBtn = findViewById(R.id.logoutBtn);
        profileImage = findViewById(R.id.profileImage);
        usernameText = findViewById(R.id.username);
        storiesRecyclerView = findViewById(R.id.storiesRecyclerView);
        emptyStoriesText = findViewById(R.id.emptyStoriesText);

        navHome = findViewById(R.id.navHome);
        navSearch = findViewById(R.id.navSearch);
        navLibrary = findViewById(R.id.navLibrary);
        navWrite = findViewById(R.id.navWrite);
        navProfile = findViewById(R.id.navProfile);

        // Setup RecyclerView
        storiesRecyclerView.setLayoutManager(new LinearLayoutManager(this));
        storiesAdapter = new StoriesAdapter(new java.util.ArrayList<>(), this);
        storiesRecyclerView.setAdapter(storiesAdapter);

        // Highlight the current tab (fix deprecated setColorFilter)
        navProfile.setColorFilter(Color.parseColor("#00BCD4"), PorterDuff.Mode.SRC_IN);

        // Fetch and display profile data
        loadProfile();
        loadUserStories();

        // ---------------------------- EDIT PROFILE ----------------------------
        editProfileBtn.setOnClickListener(v -> {
            Intent intent = new Intent(profile.this, Edit_profile.class);
            startActivity(intent);
        });

        // ---------------------------- LOGOUT ----------------------------
        logoutBtn.setOnClickListener(v -> {
            // Clear shared preferences
            SharedPreferences.Editor editor = sharedPreferences.edit();
            editor.clear();
            editor.apply();

            startActivity(new Intent(profile.this, login.class));
            finish();
        });

        // ---------------------------- BOTTOM NAV ----------------------------

        navHome.setOnClickListener(v -> {
            startActivity(new Intent(profile.this, homepage.class));
            overridePendingTransition(0,0);
            finish();
        });

        navSearch.setOnClickListener(v -> {
            startActivity(new Intent(profile.this, search.class));
            overridePendingTransition(0,0);
            finish();
        });

        navLibrary.setOnClickListener(v -> {
            startActivity(new Intent(profile.this, library.class));
            overridePendingTransition(0,0);
            finish();
        });

        navWrite.setOnClickListener(v -> {
            startActivity(new Intent(profile.this, write.class));
            overridePendingTransition(0,0);
            finish();
        });

        // navProfile → STAY HERE (no action)
        navProfile.setOnClickListener(v -> {});
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Refresh profile data when returning from edit profile
        loadProfile();
        loadUserStories();
    }

    private void loadProfile() {
        int userId = sharedPreferences.getInt("user_id", -1);
        if (userId == -1) {
            Toast.makeText(this, "User not logged in", Toast.LENGTH_SHORT).show();
            startActivity(new Intent(this, login.class));
            finish();
            return;
        }

        ProfileRequest request = new ProfileRequest(userId);
        Call<ProfileResponse> call = apiService.getProfile(request);
        call.enqueue(new Callback<ProfileResponse>() {
            @Override
            public void onResponse(Call<ProfileResponse> call, Response<ProfileResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    ProfileResponse profileResponse = response.body();
                    if (profileResponse.isSuccess()) {
                        ProfileResponse.ProfileData data = profileResponse.getData();
                        usernameText.setText(data.getUsername());
                        
                        // Cache username and email
                        SharedPreferences.Editor editor = sharedPreferences.edit();
                        editor.putString("username", data.getUsername());
                        editor.putString("email", data.getEmail());
                        
                        String imageUrl = data.getProfile_image_url();
                        
                        // Log for debugging
                        android.util.Log.d("ProfileDebug", "Image URL: " + imageUrl);
                        
                        if (imageUrl != null && !imageUrl.isEmpty() && imageUrl.contains("uploads/profile/")) {
                            // Load actual uploaded image with cache buster
                            String urlWithCache = imageUrl + "?t=" + System.currentTimeMillis();
                            android.util.Log.d("ProfileDebug", "Loading image: " + urlWithCache);
                            
                            if (!isDestroyed()) {
                                Glide.with(profile.this)
                                        .load(urlWithCache)
                                        .skipMemoryCache(true)
                                        .diskCacheStrategy(com.bumptech.glide.load.engine.DiskCacheStrategy.NONE)
                                        .placeholder(R.drawable.ic_user)
                                        .error(R.drawable.ic_user)
                                        .into(profileImage);
                            }
                            
                            editor.putString("profile_image_url", imageUrl);
                        } else {
                            // Show default icon if no image uploaded
                            android.util.Log.d("ProfileDebug", "No valid image URL, showing default");
                            if (!isDestroyed()) {
                                profileImage.setImageResource(R.drawable.ic_user);
                            }
                            editor.putString("profile_image_url", "");
                        }
                        editor.apply();
                    } else {
                        Toast.makeText(profile.this, profileResponse.getMessage(), Toast.LENGTH_SHORT).show();
                    }
                } else {
                    Toast.makeText(profile.this, "Failed to load profile", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<ProfileResponse> call, Throwable t) {
                android.util.Log.e("ProfileError", "Network error: " + t.getMessage());
                Toast.makeText(profile.this, "Network error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void loadUserStories() {
        int userId = sharedPreferences.getInt("user_id", -1);
        if (userId == -1) {
            return;
        }

        GetUserStoriesRequest request = new GetUserStoriesRequest(userId);
        Call<GetUserStoriesResponse> call = apiService.getUserStories(request);
        call.enqueue(new Callback<GetUserStoriesResponse>() {
            @Override
            public void onResponse(Call<GetUserStoriesResponse> call, Response<GetUserStoriesResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    GetUserStoriesResponse storiesResponse = response.body();
                    if (storiesResponse.isSuccess() && storiesResponse.getStories() != null) {
                        if (storiesResponse.getStories().isEmpty()) {
                            storiesRecyclerView.setVisibility(android.view.View.GONE);
                            emptyStoriesText.setVisibility(android.view.View.VISIBLE);
                        } else {
                            storiesRecyclerView.setVisibility(android.view.View.VISIBLE);
                            emptyStoriesText.setVisibility(android.view.View.GONE);
                            storiesAdapter.updateStories(storiesResponse.getStories());
                        }
                    } else {
                        storiesRecyclerView.setVisibility(android.view.View.GONE);
                        emptyStoriesText.setVisibility(android.view.View.VISIBLE);
                    }
                } else {
                    android.util.Log.e("StoriesError", "Failed to load stories: " + response.code());
                }
            }

            @Override
            public void onFailure(Call<GetUserStoriesResponse> call, Throwable t) {
                android.util.Log.e("StoriesError", "Network error: " + t.getMessage());
            }
        });
    }
}
