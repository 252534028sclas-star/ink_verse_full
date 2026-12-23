package com.example.inkverse;

import androidx.appcompat.app.AppCompatActivity;
import android.content.Intent;
import android.os.Bundle;
import android.text.InputType;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;
import android.widget.Toast;

import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.ForgotPasswordRequest;
import com.example.inkverse.model.ForgotPasswordResponse;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class forgot_password extends AppCompatActivity {

    EditText email, newPassword;
    TextView showHide, backBtn;
    Button resetBtn;
    boolean isVisible = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_forgot_password);

        // IDs
        email = findViewById(R.id.email);
        newPassword = findViewById(R.id.newPassword);
        showHide = findViewById(R.id.showHide);
        backBtn = findViewById(R.id.backBtn);
        resetBtn = findViewById(R.id.resetBtn);

        // SHOW / HIDE PASSWORD
        showHide.setOnClickListener(v -> {
            if (isVisible) {
                newPassword.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
                showHide.setText("SHOW");
                isVisible = false;
            } else {
                newPassword.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD);
                showHide.setText("HIDE");
                isVisible = true;
            }
            newPassword.setSelection(newPassword.getText().length());
        });

        // RESET BUTTON → back to login
        resetBtn.setOnClickListener(v -> {
            String emailText = email.getText().toString().trim();
            String newPass = newPassword.getText().toString().trim();

            if (emailText.isEmpty() || newPass.isEmpty()) {
                Toast.makeText(this, "Please fill all fields", Toast.LENGTH_SHORT).show();
                return;
            }

            // Email validation: must be Gmail
            if (!emailText.endsWith("@gmail.com")) {
                Toast.makeText(this, "Email must be a Gmail address (end with @gmail.com)", Toast.LENGTH_SHORT).show();
                return;
            }

            // Password validation: at least 6 characters
            if (newPass.length() < 6) {
                Toast.makeText(this, "Password must be at least 6 characters", Toast.LENGTH_SHORT).show();
                return;
            }

            // API call
            performForgotPassword(emailText, newPass);
        });

        // BACK BUTTON → login page
        backBtn.setOnClickListener(v -> {
            startActivity(new Intent(forgot_password.this, login.class));
            finish();
        });
    }

    private void performForgotPassword(String email, String newPassword) {
        ApiService apiService = RetrofitClient.getApiService();
        ForgotPasswordRequest request = new ForgotPasswordRequest(email, newPassword);
        Call<ForgotPasswordResponse> call = apiService.forgotPassword(request);

        call.enqueue(new Callback<ForgotPasswordResponse>() {
            @Override
            public void onResponse(Call<ForgotPasswordResponse> call, Response<ForgotPasswordResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    ForgotPasswordResponse forgotResponse = response.body();
                    Toast.makeText(forgot_password.this, forgotResponse.getMessage(), Toast.LENGTH_SHORT).show();
                    if ("success".equals(forgotResponse.getStatus())) {
                        startActivity(new Intent(forgot_password.this, login.class));
                        finish();
                    }
                } else {
                    Toast.makeText(forgot_password.this, "Reset failed", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<ForgotPasswordResponse> call, Throwable t) {
                Toast.makeText(forgot_password.this, "Network error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }
}
