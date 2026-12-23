package com.example.inkverse;

import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.View;
import android.widget.AdapterView;
import android.widget.ArrayAdapter;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.Spinner;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.SearchBooksRequest;
import com.example.inkverse.model.SearchBooksResponse;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class search extends AppCompatActivity {

    Spinner genreSpinner;
    RecyclerView searchRecycler;
    EditText searchInput;

    Booksadapter adapter;
    List<Bookmodel> allBooks = new ArrayList<>();
    List<Bookmodel> filteredBooks = new ArrayList<>();

    ImageView navHome, navSearch, navLibrary, navWrite, navProfile;

    private ApiService apiService;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_search);

        // Apply window insets to handle status bar padding
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            int extraTopPadding = (int) (16 * getResources().getDisplayMetrics().density);
            v.setPadding(systemBars.left, systemBars.top + extraTopPadding, systemBars.right, systemBars.bottom);
            return insets;
        });

        // FIND VIEWS
        genreSpinner = findViewById(R.id.genreSpinner);
        searchRecycler = findViewById(R.id.searchRecycler);
        searchInput = findViewById(R.id.searchInput);

        navHome = findViewById(R.id.navHome);
        navSearch = findViewById(R.id.navSearch);
        navLibrary = findViewById(R.id.navLibrary);
        navWrite = findViewById(R.id.navWrite);
        navProfile = findViewById(R.id.navProfile);

        navSearch.setColorFilter(Color.parseColor("#00BCD4"));

        // Initialize API service
        apiService = RetrofitClient.getClient().create(ApiService.class);

        // LOAD BOOKS FROM API
        loadBooksFromAPI();

        // SETUP ADAPTER
        searchRecycler.setLayoutManager(new GridLayoutManager(this, 2));
        adapter = new Booksadapter(this, (ArrayList<Bookmodel>) filteredBooks);
        searchRecycler.setAdapter(adapter);

        // SETUP SPINNER
        ArrayAdapter<CharSequence> spinAdapter = ArrayAdapter.createFromResource(
                this,
                R.array.search_genres,
                android.R.layout.simple_spinner_item
        );
        spinAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        genreSpinner.setAdapter(spinAdapter);

        // SPINNER LISTENER
        genreSpinner.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override
            public void onItemSelected(AdapterView<?> parent, View view, int position, long id) {
                filterBooks();
            }

            @Override
            public void onNothingSelected(AdapterView<?> parent) { }
        });

        // SEARCH INPUT LISTENER
        searchInput.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) { }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
                filterBooks();
            }

            @Override
            public void afterTextChanged(Editable s) { }
        });

        // BOTTOM NAVIGATION
        navHome.setOnClickListener(v -> open(homepage.class));
        navSearch.setOnClickListener(v -> {});
        navLibrary.setOnClickListener(v -> open(library.class));
        navWrite.setOnClickListener(v -> open(write.class));
        navProfile.setOnClickListener(v -> open(profile.class));
    }

    private void open(Class<?> cls) {
        startActivity(new Intent(this, cls));
        overridePendingTransition(0,0);
        finish();
    }

    private void loadBooksFromAPI() {
        SearchBooksRequest request = new SearchBooksRequest("", "All");

        Call<SearchBooksResponse> call = apiService.searchBooks(request);
        call.enqueue(new Callback<SearchBooksResponse>() {
            @Override
            public void onResponse(Call<SearchBooksResponse> call, Response<SearchBooksResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    SearchBooksResponse searchResponse = response.body();
                    if (searchResponse.isSuccess()) {
                        allBooks.clear();
                        for (SearchBooksResponse.BookItem item : searchResponse.getBooks()) {
                            int drawableRes = getDrawableForBook(item.getId());
                            String imageUrl = "";
                            if (item.getCoverImage() != null && !item.getCoverImage().isEmpty()) {
                                imageUrl = RetrofitClient.BASE_URL + "inkverse/inkverse/" + item.getCoverImage();
                            }
                            allBooks.add(new Bookmodel(
                                item.getId(),
                                item.getTitle(),
                                item.getAuthor(),
                                drawableRes,
                                imageUrl,
                                item.getDescription(),
                                item.getGenre()
                            ));
                        }
                        filteredBooks.clear();
                        filteredBooks.addAll(allBooks);
                        adapter.notifyDataSetChanged();
                    } else {
                        Toast.makeText(search.this, "Failed to load books", Toast.LENGTH_SHORT).show();
                        loadFallbackData();
                    }
                } else {
                    Toast.makeText(search.this, "Network error", Toast.LENGTH_SHORT).show();
                    loadFallbackData();
                }
            }

            @Override
            public void onFailure(Call<SearchBooksResponse> call, Throwable t) {
                Toast.makeText(search.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
                loadFallbackData();
            }
        });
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

    private void loadFallbackData() {
        allBooks.clear();
        allBooks.add(new Bookmodel(1, "The Shadow Kingdom", "Emma Stone",
                R.drawable.rec1, "", "Dark fantasy...", "Fantasy"));
        allBooks.add(new Bookmodel(2, "The Last Mystery", "John Carter",
                R.drawable.top1, "", "Mystery thriller...", "Mystery"));
        allBooks.add(new Bookmodel(3, "Dark Whispers", "Victoria Black",
                R.drawable.top2, "", "A creepy dark story...", "Horror"));
        allBooks.add(new Bookmodel(4, "Moonlight Romance", "Sophie Turner",
                R.drawable.rec3, "", "Emotional romance...", "Romance"));

        filteredBooks.clear();
        filteredBooks.addAll(allBooks);
        adapter.notifyDataSetChanged();
    }

    private void filterBooks() {
        String selectedGenre = genreSpinner.getSelectedItem().toString();
        String searchQuery = searchInput.getText().toString().trim();

        SearchBooksRequest request = new SearchBooksRequest(searchQuery, selectedGenre);

        Call<SearchBooksResponse> call = apiService.searchBooks(request);
        call.enqueue(new Callback<SearchBooksResponse>() {
            @Override
            public void onResponse(Call<SearchBooksResponse> call, Response<SearchBooksResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    SearchBooksResponse searchResponse = response.body();
                    if (searchResponse.isSuccess()) {
                        filteredBooks.clear();
                        for (SearchBooksResponse.BookItem item : searchResponse.getBooks()) {
                            int drawableRes = getDrawableForBook(item.getId());
                            String imageUrl = "";
                            if (item.getCoverImage() != null && !item.getCoverImage().isEmpty()) {
                                imageUrl = RetrofitClient.BASE_URL + "inkverse/inkverse/" + item.getCoverImage();
                            }
                            filteredBooks.add(new Bookmodel(
                                item.getId(),
                                item.getTitle(),
                                item.getAuthor(),
                                drawableRes,
                                imageUrl,
                                item.getDescription(),
                                item.getGenre()
                            ));
                        }
                        adapter.notifyDataSetChanged();
                    }
                }
            }

            @Override
            public void onFailure(Call<SearchBooksResponse> call, Throwable t) {
                filterLocalData(selectedGenre, searchQuery);
            }
        });
    }

    private void filterLocalData(String selectedGenre, String searchQuery) {
        filteredBooks.clear();

        for (Bookmodel b : allBooks) {
            boolean genreMatch = selectedGenre.equals("All") || b.getGenre().equalsIgnoreCase(selectedGenre);
            boolean searchMatch = b.getTitle().toLowerCase().contains(searchQuery.toLowerCase()) ||
                                b.getAuthor().toLowerCase().contains(searchQuery.toLowerCase());

            if (genreMatch && searchMatch) {
                filteredBooks.add(b);
            }
        }

        adapter.notifyDataSetChanged();
    }
}
