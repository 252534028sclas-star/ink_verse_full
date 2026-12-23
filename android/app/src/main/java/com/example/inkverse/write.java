package com.example.inkverse;

import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.widget.Button;
import android.widget.ImageView;
import androidx.appcompat.app.AppCompatActivity;

public class write extends AppCompatActivity {

    Button btnNewStory, btnMyDrafts;
    ImageView navHome, navSearch, navLibrary, navWrite, navProfile;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_write);


        // ----------- FIND VIEWS -----------
        btnNewStory = findViewById(R.id.btnNewStory);
        btnMyDrafts = findViewById(R.id.btnMyDrafts);
        navHome = findViewById(R.id.navHome);
        navSearch = findViewById(R.id.navSearch);
        navLibrary = findViewById(R.id.navLibrary);
        navWrite = findViewById(R.id.navWrite);
        navProfile = findViewById(R.id.navProfile);

        // ----------- HIGHLIGHT CURRENT TAB -----------
        navWrite.setColorFilter(Color.parseColor("#00BCD4"));

        // ----------- BUTTON CLICKS -----------
        btnNewStory.setOnClickListener(v -> {
            Intent intent = new Intent(write.this, New_Story.class);
            startActivity(intent);
        });

        btnMyDrafts.setOnClickListener(v -> {
            Intent intent = new Intent(write.this, drafts.class); // Corrected to open drafts class
            startActivity(intent);
        });

        // ----------- BOTTOM NAVIGATION -----------
        navHome.setOnClickListener(v -> open(homepage.class));
        navSearch.setOnClickListener(v -> open(search.class));
        navLibrary.setOnClickListener(v -> open(library.class));
        navWrite.setOnClickListener(v -> {}); // Already on this page
        navProfile.setOnClickListener(v -> open(profile.class));
    }

    private void open(Class<?> cls) {
        startActivity(new Intent(this, cls));
        overridePendingTransition(0,0);
        finish();
    }
}
