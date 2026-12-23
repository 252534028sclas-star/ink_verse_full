package com.example.inkverse;

import android.os.Bundle;
import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import java.util.ArrayList;
import java.util.List;

public class activity_chapter_list extends AppCompatActivity {

    RecyclerView recyclerView;
    List<Chapter> chapters = new ArrayList<>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_chapter_list);

        recyclerView = findViewById(R.id.chapterRecycler);
        recyclerView.setLayoutManager(new LinearLayoutManager(this));

        // TODO: fetch from get_chapters.php using Retrofit
        recyclerView.setAdapter(new ChapterAdapter(this, chapters));
    }
}
