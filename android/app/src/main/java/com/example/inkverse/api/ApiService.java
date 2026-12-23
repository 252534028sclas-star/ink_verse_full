package com.example.inkverse.api;

import com.example.inkverse.model.*;
import okhttp3.MultipartBody;
import okhttp3.RequestBody;
import okhttp3.ResponseBody;
import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.GET;
import retrofit2.http.Multipart;
import retrofit2.http.POST;
import retrofit2.http.Part;
import retrofit2.http.Query;

import retrofit2.http.DELETE;

public interface ApiService {

    @POST("inkverse/inkverse/signup.php")
    Call<SignupResponse> signup(@Body SignupRequest request);

    @POST("inkverse/inkverse/login.php")
    Call<LoginResponse> login(@Body LoginRequest request);

    @POST("inkverse/inkverse/forgot_password.php")
    Call<ForgotPasswordResponse> forgotPassword(@Body ForgotPasswordRequest request);

    @POST("inkverse/inkverse/save_user_genres.php")
    Call<SaveGenresResponse> saveUserGenres(@Body SaveGenresRequest request);

    @GET("inkverse/inkverse/get_homepage.php")
    Call<HomepageResponse> getHomepage(@Query("user_id") int userId);

    @POST("inkverse/inkverse/search_books.php")
    Call<SearchBooksResponse> searchBooks(@Body SearchBooksRequest request);

    @POST("inkverse/inkverse/get_library.php")
    Call<LibraryResponse> getLibrary(@Body LibraryRequest request);

    @POST("inkverse/inkverse/save_to_library.php")
    Call<SaveToLibraryResponse> saveToLibrary(@Body SaveToLibraryRequest request);

    @POST("inkverse/inkverse/remove_from_library.php")
    Call<RemoveFromLibraryResponse> removeFromLibrary(@Body RemoveFromLibraryRequest request);

    @POST("inkverse/inkverse/get_story_details.php")
    Call<StoryDetailsResponse> getStoryDetails(@Body StoryDetailsRequest request);

    @POST("inkverse/inkverse/get_drafts.php")
    Call<GetDraftsResponse> getDrafts(@Body GetDraftsRequest request);

    @POST("inkverse/inkverse/get_draft.php")
    Call<GetDraftResponse> getDraft(@Body GetDraftRequest request);

    @POST("inkverse/inkverse/save_draft.php")
    Call<SaveDraftResponse> saveDraft(@Body SaveDraftRequest request);

    @POST("inkverse/inkverse/update_draft.php")
    Call<UpdateDraftResponse> updateDraft(@Body UpdateDraftRequest request);

    @POST("inkverse/inkverse/publish_story.php")
    Call<PublishStoryResponse> publishStory(@Body PublishStoryRequest request);

    @POST("inkverse/inkverse/update_story.php")
    Call<UpdateStoryResponse> updateStory(@Body UpdateStoryRequest request);

    @POST("inkverse/inkverse/save_chapter.php")
    Call<ChapterResponse> saveChapter(@Body ChapterRequest request);

    @Multipart
    @POST("inkverse/inkverse/upload_image.php")
    Call<ResponseBody> uploadImage(@Part MultipartBody.Part image, @Part("story_id") RequestBody storyId);

    @POST("inkverse/inkverse/profile.php")
    Call<ProfileResponse> getProfile(@Body ProfileRequest request);

    @POST("inkverse/inkverse/get_user_stories.php")
    Call<GetUserStoriesResponse> getUserStories(@Body GetUserStoriesRequest request);

    @POST("inkverse/inkverse/update_profile.php")
    Call<UpdateProfileResponse> updateProfile(@Body UpdateProfileRequest request);

    @Multipart
    @POST("inkverse/inkverse/update_profile_image.php")
    Call<UpdateProfileImageResponse> updateProfileImage(@Part MultipartBody.Part image, @Part("user_id") RequestBody userId);

    // --- Chapters and Reading Integration ---
    @POST("inkverse/inkverse/get_chapters.php")
    Call<GetChaptersResponse> getChapters(@Body GetChaptersRequest request);

    @POST("inkverse/inkverse/get_chapter_content.php")
    Call<GetChapterContentResponse> getChapterContent(@Body GetChapterContentRequest request);

    @POST("inkverse/inkverse/increment_reads.php")
    Call<IncrementReadsResponse> incrementReads(@Body IncrementReadsRequest request);

    @POST("inkverse/inkverse/delete_story.php")
    Call<DeleteStoryResponse> deleteStory(@Body DeleteStoryRequest request);
}