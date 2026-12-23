package com.example.inkverse;

import android.os.Bundle;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

public class My_drafts extends AppCompatActivity {

    LinearLayout draftListContainer;
    ImageView backBtn;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_my_drafts);

        // --- FIND VIEWS ---
        draftListContainer = findViewById(R.id.draftListContainer);
        backBtn = findViewById(R.id.backBtn);

        // --- ONCLICK LISTENERS ---
        backBtn.setOnClickListener(v -> finish());

        // --- LOAD DRAFTS ---
        loadDrafts();
    }

    private void loadDrafts() {
        // In a real app, you'd fetch this from a database or API
        // For now, we'll use a placeholder toast
        Toast.makeText(this, "Drafts loading feature coming soon!", Toast.LENGTH_SHORT).show();
    }
}
