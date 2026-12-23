package com.example.inkverse;

import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.LibraryRequest;
import com.example.inkverse.model.LibraryResponse;
import com.example.inkverse.model.RemoveFromLibraryRequest;
import com.example.inkverse.model.RemoveFromLibraryResponse;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class library extends AppCompatActivity {

    TextView tabCurrent, tabSaved, tabCompleted;
    View tabIndicator;
    RecyclerView recyclerCurrent, recyclerSaved, recyclerCompleted;

    Booksadapter adapterCurrent, adapterSaved, adapterCompleted;

    List<Bookmodel> currentBooks = new ArrayList<>();
    List<Bookmodel> savedBooks = new ArrayList<>();
    List<Bookmodel> completedBooks = new ArrayList<>();

    ImageView navHome, navSearch, navLibrary, navWrite, navProfile;

    private ApiService apiService;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_library);

        // Initialize API service
        apiService = RetrofitClient.getClient().create(ApiService.class);

        // Tabs
        tabCurrent = findViewById(R.id.tabCurrent);
        tabSaved = findViewById(R.id.tabSaved);
        tabCompleted = findViewById(R.id.tabCompleted);
        tabIndicator = findViewById(R.id.tabIndicator);

        // RecyclerViews
        recyclerCurrent = findViewById(R.id.recyclerCurrent);
        recyclerSaved = findViewById(R.id.recyclerSaved);
        recyclerCompleted = findViewById(R.id.recyclerCompleted);

        // Set layout for all recyclers
        recyclerCurrent.setLayoutManager(new GridLayoutManager(this, 2));
        recyclerSaved.setLayoutManager(new GridLayoutManager(this, 2));
        recyclerCompleted.setLayoutManager(new GridLayoutManager(this, 2));

        // Load data from API
        loadLibraryData("current");
        loadLibraryData("saved");
        loadLibraryData("completed");

        // Adapters
        adapterCurrent = new Booksadapter(this, (ArrayList<Bookmodel>) currentBooks);
        adapterSaved = new Booksadapter(this, (ArrayList<Bookmodel>) savedBooks);
        adapterCompleted = new Booksadapter(this, (ArrayList<Bookmodel>) completedBooks);

        // Set remove listeners
        adapterCurrent.setOnRemoveListener((libraryId, position) -> removeFromLibrary(libraryId, position, currentBooks, adapterCurrent));
        adapterSaved.setOnRemoveListener((libraryId, position) -> removeFromLibrary(libraryId, position, savedBooks, adapterSaved));
        adapterCompleted.setOnRemoveListener((libraryId, position) -> removeFromLibrary(libraryId, position, completedBooks, adapterCompleted));

        recyclerCurrent.setAdapter(adapterCurrent);
        recyclerSaved.setAdapter(adapterSaved);
        recyclerCompleted.setAdapter(adapterCompleted);

        selectCurrent();

        // Tab clicks
        tabCurrent.setOnClickListener(v -> selectCurrent());
        tabSaved.setOnClickListener(v -> selectSaved());
        tabCompleted.setOnClickListener(v -> selectCompleted());

        // Bottom nav
        navHome = findViewById(R.id.navHome);
        navSearch = findViewById(R.id.navSearch);
        navLibrary = findViewById(R.id.navLibrary);
        navWrite = findViewById(R.id.navWrite);
        navProfile = findViewById(R.id.navProfile);

        navLibrary.setColorFilter(Color.parseColor("#00BCD4"));

        // NAVIGATION
        navHome.setOnClickListener(v -> open(homepage.class));
        navSearch.setOnClickListener(v -> open(search.class));
        navLibrary.setOnClickListener(v -> {}); // Already here
        navWrite.setOnClickListener(v -> open(write.class));
        navProfile.setOnClickListener(v -> open(profile.class));
    }

    private void open(Class<?> cls) {
        startActivity(new Intent(this, cls));
        overridePendingTransition(0,0);
        finish();
    }

    private void loadLibraryData(String status) {
        int userId = getUserId();
        LibraryRequest request = new LibraryRequest(userId, status);

        Call<LibraryResponse> call = apiService.getLibrary(request);
        call.enqueue(new Callback<LibraryResponse>() {
            @Override
            public void onResponse(Call<LibraryResponse> call, Response<LibraryResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    LibraryResponse libraryResponse = response.body();
                    if (libraryResponse.isSuccess()) {
                        List<Bookmodel> books = convertToBookModelList(libraryResponse.getItems());
                        
                        switch (status) {
                            case "current":
                                currentBooks.clear();
                                currentBooks.addAll(books);
                                adapterCurrent.notifyDataSetChanged();
                                break;
                            case "saved":
                                savedBooks.clear();
                                savedBooks.addAll(books);
                                adapterSaved.notifyDataSetChanged();
                                break;
                            case "completed":
                                completedBooks.clear();
                                completedBooks.addAll(books);
                                adapterCompleted.notifyDataSetChanged();
                                break;
                        }
                    }
                } else {
                    Toast.makeText(library.this, "Failed to load " + status + " books", Toast.LENGTH_SHORT).show();
                    loadFallbackData(status);
                }
            }

            @Override
            public void onFailure(Call<LibraryResponse> call, Throwable t) {
                Toast.makeText(library.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
                loadFallbackData(status);
            }
        });
    }

    private int getUserId() {
        return getSharedPreferences("InkVersePrefs", MODE_PRIVATE)
                .getInt("user_id", 1);
    }

    private List<Bookmodel> convertToBookModelList(List<LibraryResponse.LibraryItem> items) {
        List<Bookmodel> books = new ArrayList<>();
        for (LibraryResponse.LibraryItem item : items) {
            int drawableRes = getDrawableForBook(item.getStoryId());
            String imageUrl = "";
            if (item.getCoverImage() != null && !item.getCoverImage().isEmpty()) {
                imageUrl = RetrofitClient.BASE_URL + "inkverse/inkverse/" + item.getCoverImage();
            }
            Bookmodel book = new Bookmodel(
                item.getStoryId(),
                item.getTitle(),
                "Author",
                drawableRes,
                imageUrl,
                item.getSubtitle() != null ? item.getSubtitle() : "",
                "General"
            );
            book.setLibraryId(item.getLibraryId());
            books.add(book);
        }
        return books;
    }

    private int getDrawableForBook(int bookId) {
        switch (bookId % 10) {
            case 1: return R.drawable.rec1;
            case 2: return R.drawable.top1;
            case 3: return R.drawable.top2;
            case 4: return R.drawable.rec3;
            default: return R.drawable.rec1;
        }
    }

    private void loadFallbackData(String status) {
        switch (status) {
            case "current":
                if (currentBooks.isEmpty()) {
                    currentBooks.add(new Bookmodel(1, "The Shadow Kingdom", "Emma Stone",
                            R.drawable.rec1, "", "Fantasy story...", "Fantasy"));
                }
                adapterCurrent.notifyDataSetChanged();
                break;
            case "saved":
                if (savedBooks.isEmpty()) {
                    savedBooks.add(new Bookmodel(2, "The Last Mystery", "John Carter",
                            R.drawable.top1, "", "Mystery...", "Mystery"));
                }
                adapterSaved.notifyDataSetChanged();
                break;
            case "completed":
                if (completedBooks.isEmpty()) {
                    completedBooks.add(new Bookmodel(3, "Ocean Quest", "Michael Bay",
                            R.drawable.top2, "", "Adventure...", "Adventure"));
                }
                adapterCompleted.notifyDataSetChanged();
                break;
        }
    }

    private void selectCurrent() {
        recyclerCurrent.setVisibility(View.VISIBLE);
        recyclerSaved.setVisibility(View.GONE);
        recyclerCompleted.setVisibility(View.GONE);
        highlight(tabCurrent);
        moveIndicator(tabCurrent);
    }

    private void selectSaved() {
        recyclerCurrent.setVisibility(View.GONE);
        recyclerSaved.setVisibility(View.VISIBLE);
        recyclerCompleted.setVisibility(View.GONE);
        highlight(tabSaved);
        moveIndicator(tabSaved);
    }

    private void selectCompleted() {
        recyclerCurrent.setVisibility(View.GONE);
        recyclerSaved.setVisibility(View.GONE);
        recyclerCompleted.setVisibility(View.VISIBLE);
        highlight(tabCompleted);
        moveIndicator(tabCompleted);
    }

    private void highlight(TextView tab) {
        tabCurrent.setTextColor(0xFF777777);
        tabSaved.setTextColor(0xFF777777);
        tabCompleted.setTextColor(0xFF777777);
        tab.setTextColor(0xFF00ACC1);
    }

    private void moveIndicator(TextView tab) {
        tabIndicator.animate().x(tab.getX()).setDuration(200).start();
    }

    private void removeFromLibrary(int libraryId, int position, List<Bookmodel> bookList, Booksadapter adapter) {
        RemoveFromLibraryRequest request = new RemoveFromLibraryRequest(libraryId);
        Call<RemoveFromLibraryResponse> call = apiService.removeFromLibrary(request);
        call.enqueue(new Callback<RemoveFromLibraryResponse>() {
            @Override
            public void onResponse(Call<RemoveFromLibraryResponse> call, Response<RemoveFromLibraryResponse> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    if (position >= 0 && position < bookList.size()) {
                        bookList.remove(position);
                        adapter.notifyItemRemoved(position);
                        Toast.makeText(library.this, "Removed from library", Toast.LENGTH_SHORT).show();
                    }
                } else {
                    Toast.makeText(library.this, "Failed to remove", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<RemoveFromLibraryResponse> call, Throwable t) {
                Toast.makeText(library.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }
}
