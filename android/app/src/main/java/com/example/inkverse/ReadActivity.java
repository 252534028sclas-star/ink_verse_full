package com.example.inkverse;

import android.os.Bundle;
import android.widget.Button;
import android.widget.ImageView;
import android.webkit.WebView;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;
import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.GetChaptersRequest;
import com.example.inkverse.model.GetChaptersResponse;
import com.example.inkverse.model.GetChapterContentRequest;
import com.example.inkverse.model.GetChapterContentResponse;
import com.example.inkverse.model.IncrementReadsRequest;
import com.example.inkverse.model.IncrementReadsResponse;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;
import java.util.List;

public class ReadActivity extends AppCompatActivity {

    TextView chapterTitle;
    WebView chapterContent;
    Button nextBtn, prevBtn;
    ImageView backBtn;

    private ApiService apiService;
    private int storyId;
    private List<GetChaptersResponse.Chapter> chapters;
    private int chapterIndex = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_read);

        chapterTitle = findViewById(R.id.chapterTitle);
        chapterContent = findViewById(R.id.chapterContent);
        nextBtn = findViewById(R.id.nextBtn);
        prevBtn = findViewById(R.id.prevBtn);
        backBtn = findViewById(R.id.backBtn);

        chapterContent.getSettings().setLoadsImagesAutomatically(true);
        chapterContent.getSettings().setJavaScriptEnabled(true);

        apiService = RetrofitClient.getApiService();

        // Get story_id from intent
        storyId = getIntent().getIntExtra("story_id", 0);
        if (storyId == 0) {
            Toast.makeText(this, "No story selected", Toast.LENGTH_SHORT).show();
            finish();
            return;
        }

        backBtn.setOnClickListener(v -> finish());

        nextBtn.setOnClickListener(v -> {
            if (chapters != null && chapterIndex < chapters.size() - 1) {
                chapterIndex++;
                loadChapterContent();
            }
        });

        prevBtn.setOnClickListener(v -> {
            if (chapters != null && chapterIndex > 0) {
                chapterIndex--;
                loadChapterContent();
            }
        });

        // Load chapters from backend
        loadChapters();
    }

    private void loadChapters() {
        GetChaptersRequest request = new GetChaptersRequest(storyId);
        apiService.getChapters(request).enqueue(new Callback<GetChaptersResponse>() {
            @Override
            public void onResponse(Call<GetChaptersResponse> call, Response<GetChaptersResponse> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    chapters = response.body().getChapters();
                    if (chapters != null && !chapters.isEmpty()) {
                        chapterIndex = 0;
                        loadChapterContent();
                    } else {
                        chapterTitle.setText("No chapters");
                        chapterContent.loadDataWithBaseURL(null, "<p>No chapters available</p>", "text/html", "UTF-8", null);
                    }
                } else {
                    Toast.makeText(ReadActivity.this, "Failed to load chapters", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<GetChaptersResponse> call, Throwable t) {
                Toast.makeText(ReadActivity.this, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void loadChapterContent() {
        if (chapters == null || chapters.isEmpty()) return;
        int chapterId = chapters.get(chapterIndex).getId();
        GetChapterContentRequest request = new GetChapterContentRequest(chapterId);
        apiService.getChapterContent(request).enqueue(new Callback<GetChapterContentResponse>() {
            @Override
            public void onResponse(Call<GetChapterContentResponse> call, Response<GetChapterContentResponse> response) {
                if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                    GetChapterContentResponse.ChapterContent chapter = response.body().getChapter();
                    chapterTitle.setText(chapter.getTitle());
                    chapterContent.loadDataWithBaseURL(null, chapter.getContent(), "text/html", "UTF-8", null);
                    incrementReads(chapterId);
                } else {
                    chapterTitle.setText("Error loading chapter");
                    chapterContent.loadDataWithBaseURL(null, "<p>Error loading chapter</p>", "text/html", "UTF-8", null);
                }
            }

            @Override
            public void onFailure(Call<GetChapterContentResponse> call, Throwable t) {
                chapterTitle.setText("Error loading chapter");
                chapterContent.loadDataWithBaseURL(null, "<p>Error loading chapter</p>", "text/html", "UTF-8", null);
            }
        });
    }

    private void incrementReads(int chapterId) {
        IncrementReadsRequest request = new IncrementReadsRequest(storyId, chapterId);
        apiService.incrementReads(request).enqueue(new Callback<IncrementReadsResponse>() {
            @Override
            public void onResponse(Call<IncrementReadsResponse> call, Response<IncrementReadsResponse> response) {
                // Optionally update UI or ignore
            }

            @Override
            public void onFailure(Call<IncrementReadsResponse> call, Throwable t) {
                // Optionally handle error
            }
        });
    }
}
