package com.example.inkverse;

import android.content.Intent;
import android.os.Bundle;
import android.widget.ImageView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.GetDraftsRequest;
import com.example.inkverse.model.GetDraftsResponse;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class drafts extends AppCompatActivity {

    RecyclerView draftsRecycler;
    ImageView addDraftBtn;
    DraftsAdapter adapter;
    ArrayList<DraftModel> draftList = new ArrayList<>();
    private ApiService apiService;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_drafts);

        draftsRecycler = findViewById(R.id.draftsRecycler);
        addDraftBtn = findViewById(R.id.addDraftBtn);

        draftsRecycler.setLayoutManager(new LinearLayoutManager(this));

        // Initialize API service
        apiService = RetrofitClient.getClient().create(ApiService.class);

        adapter = new DraftsAdapter(this, draftList);
        draftsRecycler.setAdapter(adapter);

        addDraftBtn.setOnClickListener(v ->
                startActivity(new Intent(drafts.this, New_Story.class))
        );
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Reload drafts every time we return to this activity
        loadDrafts();
    }

    private void loadDrafts() {
        int userId = getUserId();
        if (userId == -1) {
            Toast.makeText(this, "Please login first", Toast.LENGTH_SHORT).show();
            finish();
            return;
        }

        GetDraftsRequest request = new GetDraftsRequest(userId);
        Call<GetDraftsResponse> call = apiService.getDrafts(request);
        call.enqueue(new Callback<GetDraftsResponse>() {
            @Override
            public void onResponse(Call<GetDraftsResponse> call, Response<GetDraftsResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    GetDraftsResponse draftsResponse = response.body();
                    if (draftsResponse.isSuccess()) {
                        draftList.clear();
                        for (GetDraftsResponse.Draft draft : draftsResponse.getDrafts()) {
                            draftList.add(new DraftModel(
                                draft.getId(),
                                draft.getTitle(),
                                draft.getDescription(),
                                draft.getContent(),
                                draft.getCoverImage(),
                                draft.getAuthor(),
                                draft.getCreatedAt()
                            ));
                        }
                        adapter.notifyDataSetChanged();
                    } else {
                        Toast.makeText(drafts.this, "Failed to load drafts", Toast.LENGTH_SHORT).show();
                    }
                } else {
                    Toast.makeText(drafts.this, "Network error", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<GetDraftsResponse> call, Throwable t) {
                Toast.makeText(drafts.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private int getUserId() {
        return getSharedPreferences("InkVersePrefs", MODE_PRIVATE)
                .getInt("user_id", -1);
    }
}
