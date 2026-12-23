package com.example.inkverse;

import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import android.os.Bundle;

import java.util.ArrayList;
import java.util.List;

public class Booksactivity extends AppCompatActivity {

    RecyclerView recyclerView;
    Booksadapter adapter;
    List<Bookmodel> bookList = new ArrayList<>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.books_list);

        recyclerView = findViewById(R.id.booksRecyclerView);
        recyclerView.setLayoutManager(new LinearLayoutManager(this));

        loadBooks();
        adapter = new Booksadapter(this, (ArrayList<Bookmodel>) bookList);
        recyclerView.setAdapter(adapter);

        findViewById(R.id.backBtn).setOnClickListener(v -> finish());
    }

    private void loadBooks() {

        bookList.add(new Bookmodel(
                1,
                "The Last Mystery",
                "John Carter",
                R.drawable.top1,
                "",
                "A thrilling mystery adventure...",
                "Mystery"
        ));

        bookList.add(new Bookmodel(
                2,
                "Dark Whispers",
                "Victoria Black",
                R.drawable.top2,
                "",
                "A dark fantasy about forbidden magic...",
                "Fantasy"
        ));

        bookList.add(new Bookmodel(
                3,
                "The Shadow Kingdom",
                "Emma Stone",
                R.drawable.top3,
                "",
                "A magical journey to a forgotten kingdom...",
                "Fantasy"
        ));

        bookList.add(new Bookmodel(
                4,
                "Moonlight Romance",
                "Sophie Turner",
                R.drawable.rec3,
                "",
                "A beautiful emotional love story...",
                "Romance"
        ));
    }
}
