package com.example.inkverse;

import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.widget.TextView;

import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;

import java.util.List;

public class Booksadapter extends RecyclerView.Adapter<Booksadapter.MyViewHolder> {

    Context context;
    List<Bookmodel> bookList;
    private OnRemoveListener onRemoveListener;

    public interface OnRemoveListener {
        void onRemove(int libraryId, int position);
    }

    public Booksadapter(Context context, List<Bookmodel> bookList) {
        this.context = context;
        this.bookList = bookList;
    }

    public void setOnRemoveListener(OnRemoveListener listener) {
        this.onRemoveListener = listener;
    }

    @Override
    public MyViewHolder onCreateViewHolder(ViewGroup parent, int viewType) {
        View v = LayoutInflater.from(context)
                .inflate(R.layout.book_item, parent, false);
        return new MyViewHolder(v);
    }

    @Override
    public void onBindViewHolder(MyViewHolder holder, int position) {
        Bookmodel book = bookList.get(position);

        holder.bookTitle.setText(book.getTitle());
        holder.bookAuthor.setText(book.getAuthor());

        // Load image from URL if available, otherwise use drawable resource
        if (book.getImageUrl() != null && !book.getImageUrl().isEmpty()) {
            android.util.Log.d("BooksAdapter", "Loading image from URL: " + book.getImageUrl());
            Glide.with(context)
                    .load(book.getImageUrl())
                    .placeholder(R.drawable.ic_menu_book)
                    .error(R.drawable.ic_menu_book)
                    .into(holder.bookImage);
        } else {
            holder.bookImage.setImageResource(book.getImage());
        }

        if (book.getProgress() > 0) {
            holder.progressBar.setVisibility(View.VISIBLE);
            holder.progressBar.setProgress(book.getProgress());
        } else {
            holder.progressBar.setVisibility(View.GONE);
        }

        holder.itemView.setOnClickListener(v -> {
            Intent intent = new Intent(context, Bookdetails.class);
            intent.putExtra("story_id", book.getId());
            intent.putExtra("title", book.getTitle());
            intent.putExtra("author", book.getAuthor());
            intent.putExtra("image", book.getImage());
            intent.putExtra("imageUrl", book.getImageUrl());
            intent.putExtra("description", book.getDescription());
            intent.putExtra("genre", book.getGenre());
            context.startActivity(intent);
        });

        // Long-press to show remove option
        holder.itemView.setOnLongClickListener(v -> {
            if (book.getLibraryId() > 0) {
                showRemoveDialog(book.getTitle(), book.getLibraryId(), position);
            }
            return true;
        });
    }

    private void showRemoveDialog(String title, int libraryId, int position) {
        new AlertDialog.Builder(context)
                .setTitle("Remove from Library?")
                .setMessage("Remove \"" + title + "\" from your library?")
                .setPositiveButton("Remove", (dialog, which) -> {
                    if (onRemoveListener != null) {
                        onRemoveListener.onRemove(libraryId, position);
                    }
                })
                .setNegativeButton("Cancel", null)
                .show();
    }

    @Override
    public int getItemCount() {
        return bookList.size();
    }

    public static class MyViewHolder extends RecyclerView.ViewHolder {

        ImageView bookImage;
        TextView bookTitle, bookAuthor;
        ProgressBar progressBar;

        public MyViewHolder(View itemView) {
            super(itemView);
            bookImage = itemView.findViewById(R.id.bookCover);
            bookTitle = itemView.findViewById(R.id.bookTitle);
            bookAuthor = itemView.findViewById(R.id.bookAuthor);
            progressBar = itemView.findViewById(R.id.progressBar);
        }
    }
}
