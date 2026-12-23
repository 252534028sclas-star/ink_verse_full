package com.example.inkverse;
import android.os.Bundle;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;

public class activity_read extends AppCompatActivity {

    TextView chapterTitle, chapterContent;
    Button nextBtn, prevBtn;
    ImageView backBtn;

    int chapterIndex = 0;

    String[] chapterTitles = {
            "Chapter 1: The Beginning",
            "Chapter 2: Into the Shadows",
            "Chapter 3: The Secret"
    };

    String[] chapterTexts = {
            "This is chapter 1 content...\n\nMore text here.",
            "This is chapter 2 content...\n\nMore text here.",
            "This is chapter 3 content...\n\nMore text here."
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_read);

        chapterTitle = findViewById(R.id.chapterTitle);
        chapterContent = findViewById(R.id.chapterContent);
        nextBtn = findViewById(R.id.nextBtn);
        prevBtn = findViewById(R.id.prevBtn);
        backBtn = findViewById(R.id.backBtn);

        backBtn.setOnClickListener(v -> finish());

        loadChapter();

        nextBtn.setOnClickListener(v -> {
            if (chapterIndex < chapterTitles.length - 1) {
                chapterIndex++;
                loadChapter();
            }
        });

        prevBtn.setOnClickListener(v -> {
            if (chapterIndex > 0) {
                chapterIndex--;
                loadChapter();
            }
        });
    }

    private void loadChapter() {
        chapterTitle.setText(chapterTitles[chapterIndex]);
        chapterContent.setText(chapterTexts[chapterIndex]);
    }
}
