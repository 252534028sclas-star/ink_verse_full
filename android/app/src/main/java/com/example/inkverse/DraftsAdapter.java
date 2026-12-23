package com.example.inkverse;

import android.content.Context;
import android.content.Intent;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import java.util.ArrayList;

public class DraftsAdapter extends RecyclerView.Adapter<DraftsAdapter.ViewHolder> {

    private final Context context;
    private final ArrayList<DraftModel> draftList;

    public DraftsAdapter(Context context, ArrayList<DraftModel> draftList) {
        this.context = context;
        this.draftList = draftList;
    }

    @NonNull
    @Override
    public ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(context).inflate(R.layout.draft_item, parent, false);
        return new ViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
        DraftModel model = draftList.get(position);
        holder.title.setText(model.getTitle());
        holder.status.setText(model.getCreatedAt()); // Use createdAt as the status

        holder.itemView.setOnClickListener(v -> {
            Intent intent = new Intent(context, Edit_story.class);
            intent.putExtra("story_id", model.getId());
            intent.putExtra("story_title", model.getTitle());
            intent.putExtra("story_description", model.getDescription());
            intent.putExtra("story_content", model.getContent());
            intent.putExtra("story_cover_image", model.getCoverImage());
            context.startActivity(intent);
        });
    }

    @Override
    public int getItemCount() {
        return draftList.size();
    }

    public static class ViewHolder extends RecyclerView.ViewHolder {
        TextView title, status;

        public ViewHolder(@NonNull View itemView) {
            super(itemView);
            title = itemView.findViewById(R.id.draftTitle);
            status = itemView.findViewById(R.id.draftStatus);
        }
    }
}
