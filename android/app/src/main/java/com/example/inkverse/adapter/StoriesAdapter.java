package com.example.inkverse.adapter;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AlertDialog;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.example.inkverse.Bookdetails;
import com.example.inkverse.R;
import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.DeleteStoryRequest;
import com.example.inkverse.model.DeleteStoryResponse;
import com.example.inkverse.model.Story;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

import java.util.List;

public class StoriesAdapter extends RecyclerView.Adapter<StoriesAdapter.StoryViewHolder> {

    private List<Story> stories;
    private Context context;

    public StoriesAdapter(List<Story> stories, Context context) {
        this.stories = stories;
        this.context = context;
    }

    @NonNull
    @Override
    public StoryViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(context).inflate(R.layout.activity_story_item, parent, false);
        return new StoryViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull StoryViewHolder holder, int position) {
        Story story = stories.get(position);

        holder.storyTitle.setText(story.getTitle());
        holder.storyLikes.setText(String.valueOf(story.getLikes()));
        holder.storyReads.setText(String.valueOf(story.getReads()));
        holder.storyAuthor.setText(story.getAuthor() != null ? story.getAuthor() : "");
        android.util.Log.d("StoriesAdapterDebug", "onBindViewHolder: story_id=" + story.getId() + ", title=" + story.getTitle() + ", author=" + story.getAuthor());

        // Load cover image
        if (story.getCover_image_url() != null && !story.getCover_image_url().isEmpty()) {
            Glide.with(context)
                    .load(story.getCover_image_url())
                    .placeholder(R.drawable.ic_menu_book)
                    .error(R.drawable.ic_menu_book)
                    .into(holder.storyImage);
        } else {
            holder.storyImage.setImageResource(R.drawable.ic_menu_book);
        }

        // Click listener to open story details
        holder.itemView.setOnClickListener(v -> {
            Intent intent = new Intent(context, Bookdetails.class);
            intent.putExtra("story_id", story.getId());
            context.startActivity(intent);
        });

        // Edit button click listener
        holder.editStoryBtn.setOnClickListener(v -> {
            Intent intent = new Intent(context, com.example.inkverse.Edit_story.class);
            intent.putExtra("story_id", story.getId());
            intent.putExtra("story_title", story.getTitle());
            intent.putExtra("story_description", story.getDescription());
            intent.putExtra("story_cover_image", story.getCover_image_url());
            context.startActivity(intent);
        });

        // Delete button click listener
        holder.deleteStoryBtn.setOnClickListener(v -> {
            new AlertDialog.Builder(context)
                    .setTitle("Delete Story")
                    .setMessage("Are you sure you want to delete this story? This action cannot be undone.")
                    .setPositiveButton("Delete", (dialog, which) -> {
                        deleteStory(story.getId(), position);
                    })
                    .setNegativeButton("Cancel", null)
                    .show();
        });
    }

    @Override
    public int getItemCount() {
        return stories.size();
    }

    public void updateStories(List<Story> newStories) {
        this.stories = newStories;
        notifyDataSetChanged();
    }

    private void deleteStory(int storyId, int position) {
        SharedPreferences sharedPreferences = context.getSharedPreferences("InkVersePrefs", Context.MODE_PRIVATE);
        int userId = sharedPreferences.getInt("user_id", -1);

        if (userId == -1) {
            Toast.makeText(context, "User not logged in", Toast.LENGTH_SHORT).show();
            return;
        }

        ApiService apiService = RetrofitClient.getApiService();
        DeleteStoryRequest request = new DeleteStoryRequest(storyId, userId);

        Call<DeleteStoryResponse> call = apiService.deleteStory(request);
        call.enqueue(new Callback<DeleteStoryResponse>() {
            @Override
            public void onResponse(Call<DeleteStoryResponse> call, Response<DeleteStoryResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    DeleteStoryResponse deleteResponse = response.body();
                    if (deleteResponse.isSuccess()) {
                        Toast.makeText(context, "Story deleted successfully", Toast.LENGTH_SHORT).show();
                        stories.remove(position);
                        notifyItemRemoved(position);
                    } else {
                        Toast.makeText(context, deleteResponse.getMessage(), Toast.LENGTH_SHORT).show();
                    }
                } else {
                    Toast.makeText(context, "Failed to delete story", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<DeleteStoryResponse> call, Throwable t) {
                Toast.makeText(context, "Error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
                android.util.Log.e("DeleteStoryError", "Network error: " + t.getMessage());
            }
        });
    }

    public static class StoryViewHolder extends RecyclerView.ViewHolder {
        ImageView storyImage;
        TextView storyTitle;
        TextView storyLikes;
        TextView storyReads;
        TextView storyAuthor;
        Button editStoryBtn;
        Button deleteStoryBtn;

        public StoryViewHolder(@NonNull View itemView) {
            super(itemView);
            storyImage = itemView.findViewById(R.id.storyImage);
            storyTitle = itemView.findViewById(R.id.storyTitle);
            storyLikes = itemView.findViewById(R.id.storyLikes);
            storyReads = itemView.findViewById(R.id.storyReads);
            storyAuthor = itemView.findViewById(R.id.storyAuthor);
            editStoryBtn = itemView.findViewById(R.id.editStoryBtn);
            deleteStoryBtn = itemView.findViewById(R.id.deleteStoryBtn);
        }
    }
}
