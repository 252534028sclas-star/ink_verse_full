package com.example.inkverse;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.GridLayout;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.SaveGenresRequest;
import com.example.inkverse.model.SaveGenresResponse;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class activity_genre_selection extends AppCompatActivity {

    private final List<CheckBox> selectedCheckBoxes = new ArrayList<>();
    private static final int MAX_SELECTIONS = 4;
    private int userId;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_genre_selection);
        
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom);
            return insets;
        });

        // Get user ID from intent
        userId = getIntent().getIntExtra("userId", -1);
        if (userId == -1) {
            Toast.makeText(this, "User ID not found", Toast.LENGTH_SHORT).show();
            finish();
            return;
        }

        GridLayout genreGrid = findViewById(R.id.genreGrid);
        for (int i = 0; i < genreGrid.getChildCount(); i++) {
            View child = genreGrid.getChildAt(i);
            if (child instanceof CheckBox) {
                final CheckBox checkBox = (CheckBox) child;
                checkBox.setOnCheckedChangeListener((buttonView, isChecked) -> {
                    if (isChecked) {
                        if (selectedCheckBoxes.size() >= MAX_SELECTIONS) {
                            buttonView.setChecked(false); // Revert the check
                            Toast.makeText(activity_genre_selection.this, "You can only select up to " + MAX_SELECTIONS + " genres", Toast.LENGTH_SHORT).show();
                        } else {
                            selectedCheckBoxes.add(checkBox);
                        }
                    } else {
                        selectedCheckBoxes.remove(checkBox);
                    }
                });
            }
        }

        Button continueBtn = findViewById(R.id.continueBtn);
        continueBtn.setOnClickListener(v -> {
            if (selectedCheckBoxes.isEmpty()) {
                Toast.makeText(activity_genre_selection.this, "Please select at least one genre.", Toast.LENGTH_SHORT).show();
            } else {
                saveUserGenres();
            }
        });
    }

    private void saveUserGenres() {
        // Collect selected genre names
        List<String> selectedGenres = new ArrayList<>();
        for (CheckBox checkBox : selectedCheckBoxes) {
            selectedGenres.add(checkBox.getText().toString());
        }

        // Create API request
        ApiService apiService = RetrofitClient.getApiService();
        SaveGenresRequest request = new SaveGenresRequest(userId, selectedGenres);
        Call<SaveGenresResponse> call = apiService.saveUserGenres(request);

        // Show loading
        Button continueBtn = findViewById(R.id.continueBtn);
        continueBtn.setEnabled(false);
        continueBtn.setText("Saving...");

        call.enqueue(new Callback<SaveGenresResponse>() {
            @Override
            public void onResponse(Call<SaveGenresResponse> call, Response<SaveGenresResponse> response) {
                continueBtn.setEnabled(true);
                continueBtn.setText("Continue");

                if (response.isSuccessful() && response.body() != null) {
                    SaveGenresResponse saveResponse = response.body();
                    if (saveResponse.isSuccess()) {
                        // Store user_id in SharedPreferences before moving to homepage
                        getSharedPreferences("InkVersePrefs", Context.MODE_PRIVATE)
                                .edit()
                                .putInt("user_id", userId)
                                .apply();

                        Toast.makeText(activity_genre_selection.this, saveResponse.getMessage(), Toast.LENGTH_SHORT).show();
                        
                        // Navigate to homepage
                        Intent intent = new Intent(activity_genre_selection.this, homepage.class);
                        startActivity(intent);
                        finish();
                    } else {
                        Toast.makeText(activity_genre_selection.this, saveResponse.getMessage(), Toast.LENGTH_SHORT).show();
                    }
                } else {
                    Toast.makeText(activity_genre_selection.this, "Failed to save genres", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<SaveGenresResponse> call, Throwable t) {
                continueBtn.setEnabled(true);
                continueBtn.setText("Continue");
                Toast.makeText(activity_genre_selection.this, "Network error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }
}
