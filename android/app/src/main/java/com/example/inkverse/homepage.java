package com.example.inkverse;

import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.HomepageResponse;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class homepage extends AppCompatActivity {

    private RecyclerView topPicksRecycler, continueReadingRecycler, recommendedRecycler;
    private Booksadapter topPicksAdapter, recommendedAdapter;
    private ContinueReadingAdapter continueReadingAdapter;
    private List<Bookmodel> topPicksList = new ArrayList<>();
    private List<Bookmodel> continueReadingList = new ArrayList<>();
    private List<Bookmodel> recommendedList = new ArrayList<>();

    private ImageView navHome, navSearch, navLibrary, navWrite, navProfile;
    private ApiService apiService;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_homepage);

        apiService = RetrofitClient.getApiService();

        // --- Bottom Navigation ---
        navHome = findViewById(R.id.navHome);
        navSearch = findViewById(R.id.navSearch);
        navLibrary = findViewById(R.id.navLibrary);
        navWrite = findViewById(R.id.navWrite);
        navProfile = findViewById(R.id.navProfile);

        navHome.setColorFilter(Color.parseColor("#00BCD4"));

        navHome.setOnClickListener(v -> {}); // Already here
        navSearch.setOnClickListener(v -> open(search.class));
        navLibrary.setOnClickListener(v -> open(library.class));
        navWrite.setOnClickListener(v -> open(write.class));
        navProfile.setOnClickListener(v -> open(profile.class));

        // --- RecyclerViews ---
        topPicksRecycler = findViewById(R.id.topPicksRecycler);
        continueReadingRecycler = findViewById(R.id.continueReadingRecycler);
        recommendedRecycler = findViewById(R.id.recommendedRecycler);

        topPicksAdapter = new Booksadapter(this, topPicksList);
        continueReadingAdapter = new ContinueReadingAdapter(this, continueReadingList);
        recommendedAdapter = new Booksadapter(this, recommendedList);

        topPicksRecycler.setLayoutManager(new LinearLayoutManager(this, LinearLayoutManager.HORIZONTAL, false));
        continueReadingRecycler.setLayoutManager(new LinearLayoutManager(this, LinearLayoutManager.VERTICAL, false));
        recommendedRecycler.setLayoutManager(new LinearLayoutManager(this, LinearLayoutManager.HORIZONTAL, false));

        topPicksRecycler.setAdapter(topPicksAdapter);
        continueReadingRecycler.setAdapter(continueReadingAdapter);
        recommendedRecycler.setAdapter(recommendedAdapter);

        // --- Premium Button ---
        Button tryPremiumButton = findViewById(R.id.tryPremiumButton);
        tryPremiumButton.setOnClickListener(v -> {
            Intent intent = new Intent(homepage.this, SubscriptionActivity.class);
            startActivity(intent);
        });

        loadHomepageData();
    }

    private void open(Class<?> cls) {
        Intent intent = new Intent(this, cls);
        startActivity(intent);
        overridePendingTransition(0, 0);
        finish();
    }

    private void loadHomepageData() {
        int userId = getSharedPreferences("InkVersePrefs", Context.MODE_PRIVATE).getInt("user_id", -1);
        
        Call<HomepageResponse> call = apiService.getHomepage(userId);
        call.enqueue(new Callback<HomepageResponse>() {
            @Override
            public void onResponse(Call<HomepageResponse> call, Response<HomepageResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    HomepageResponse data = response.body();
                    if (data.isSuccess() && data.getHomepage() != null) {
                        updateLists(data.getHomepage());
                    } else {
                        loadFallbackData();
                    }
                } else {
                    loadFallbackData();
                }
            }

            @Override
            public void onFailure(Call<HomepageResponse> call, Throwable t) {
                loadFallbackData();
            }
        });
    }

    private void updateLists(HomepageResponse.HomepageData data) {
        topPicksList.clear();
        for (HomepageResponse.BookItem item : data.getTopPicks()) {
            topPicksList.add(new Bookmodel(item.getId(), item.getTitle(), item.getAuthor(), getDrawableForBook(item.getId()), getFullImageUrl(item.getCoverImage()), "", ""));
        }
        topPicksAdapter.notifyDataSetChanged();

        continueReadingList.clear();
        for (HomepageResponse.BookItem item : data.getContinueReading()) {
            continueReadingList.add(new Bookmodel(item.getId(), item.getTitle(), item.getAuthor(), getDrawableForBook(item.getId()), getFullImageUrl(item.getCoverImage()), "", ""));
        }
        continueReadingAdapter.notifyDataSetChanged();

        recommendedList.clear();
        for (HomepageResponse.BookItem item : data.getRecommended()) {
            recommendedList.add(new Bookmodel(item.getId(), item.getTitle(), item.getAuthor(), getDrawableForBook(item.getId()), getFullImageUrl(item.getCoverImage()), "", ""));
        }
        recommendedAdapter.notifyDataSetChanged();
    }

    private String getFullImageUrl(String path) {
        if (path == null || path.isEmpty()) return "";
        return RetrofitClient.BASE_URL + "inkverse/inkverse/" + path;
    }

    private int getDrawableForBook(int bookId) {
        switch (bookId % 4) {
            case 0: return R.drawable.rec1;
            case 1: return R.drawable.top1;
            case 2: return R.drawable.top2;
            case 3: return R.drawable.rec3;
            default: return R.drawable.rec1;
        }
    }

    private void loadFallbackData() {
        topPicksList.clear();
        topPicksList.add(new Bookmodel(1, "The Shadow Kingdom", "Emma Stone", R.drawable.rec1, "", "Fantasy", "Fantasy"));
        topPicksList.add(new Bookmodel(2, "The Last Mystery", "John Carter", R.drawable.top1, "", "Mystery", "Mystery"));
        topPicksAdapter.notifyDataSetChanged();

        continueReadingList.clear();
        continueReadingList.add(new Bookmodel(3, "Dark Whispers", "Victoria Black", R.drawable.top2, "", "Horror", "Horror"));
        continueReadingAdapter.notifyDataSetChanged();

        recommendedList.clear();
        recommendedList.add(new Bookmodel(4, "Moonlight Romance", "Sophie Turner", R.drawable.rec3, "", "Romance", "Romance"));
        recommendedAdapter.notifyDataSetChanged();
    }
}
