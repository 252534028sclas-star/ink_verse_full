package com.example.inkverse;

import androidx.appcompat.app.AppCompatActivity;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.text.InputType;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;
import android.widget.Toast;

import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.LoginRequest;
import com.example.inkverse.model.LoginResponse;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class login extends AppCompatActivity {

    EditText username, password;
    TextView signUpRedirect, backBtn, forgot, showHide;
    Button loginBtn;
    boolean isPasswordVisible = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_login);

        // IDs
        username = findViewById(R.id.username);
        password = findViewById(R.id.password);
        loginBtn = findViewById(R.id.loginBtn);
        signUpRedirect = findViewById(R.id.signUpRedirect);
        backBtn = findViewById(R.id.backBtn);
        forgot = findViewById(R.id.forgot);
        showHide = findViewById(R.id.showHide);

        // SHOW / HIDE PASSWORD
        showHide.setOnClickListener(v -> {
            if (isPasswordVisible) {
                password.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
                showHide.setText("SHOW");
                isPasswordVisible = false;
            } else {
                password.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD);
                showHide.setText("HIDE");
                isPasswordVisible = true;
            }
            password.setSelection(password.getText().length());
        });

        // LOGIN → Homepage
        loginBtn.setOnClickListener(v -> {

            String user = username.getText().toString().trim();
            String pass = password.getText().toString().trim();

            if (user.isEmpty() || pass.isEmpty()) {
                Toast.makeText(this, "Please enter all fields", Toast.LENGTH_SHORT).show();
                return;
            }

            // Username validation: no numbers
            if (user.matches(".*\\d.*")) {
                Toast.makeText(this, "Username should not contain numbers", Toast.LENGTH_SHORT).show();
                return;
            }

            // Password validation: at least 6 characters
            if (pass.length() < 6) {
                Toast.makeText(this, "Password must be at least 6 characters", Toast.LENGTH_SHORT).show();
                return;
            }

            // API call
            performLogin(user, pass);
        });

        // GO TO SIGNUP
        signUpRedirect.setOnClickListener(v ->
                startActivity(new Intent(login.this, signup.class))
        );

        // BACK BUTTON → MainActivity (welcome)
        backBtn.setOnClickListener(v -> {
            startActivity(new Intent(login.this, MainActivity.class));
            finish();
        });

        // FORGOT PASSWORD → ForgotPassword Activity
        forgot.setOnClickListener(v -> {
            Intent intent = new Intent(login.this, forgot_password.class);
            startActivity(intent);
        });
    }

    private void performLogin(String username, String password) {
        ApiService apiService = RetrofitClient.getApiService();
        LoginRequest request = new LoginRequest(username, password);
        Call<LoginResponse> call = apiService.login(request);

        call.enqueue(new Callback<LoginResponse>() {
            @Override
            public void onResponse(Call<LoginResponse> call, Response<LoginResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    LoginResponse loginResponse = response.body();
                    if ("success".equals(loginResponse.getStatus())) {
                        Toast.makeText(login.this, loginResponse.getMessage(), Toast.LENGTH_SHORT).show();

                        // Store user_id in SharedPreferences
                        getSharedPreferences("InkVersePrefs", Context.MODE_PRIVATE)
                                .edit()
                                .putInt("user_id", Integer.parseInt(loginResponse.getUser_id()))
                                .apply();

                        // Redirect to homepage
                        Intent intent = new Intent(login.this, homepage.class);
                        intent.putExtra("userName", loginResponse.getUsername());
                        intent.putExtra("userId", loginResponse.getUser_id());
                        startActivity(intent);
                        finish();
                    } else {
                        Toast.makeText(login.this, loginResponse.getMessage(), Toast.LENGTH_SHORT).show();
                    }
                } else {
                    String errorMsg = "Login failed";
                    if (response.errorBody() != null) {
                        try {
                            errorMsg = response.errorBody().string();
                        } catch (Exception e) {
                            errorMsg = "Login failed: " + e.getMessage();
                        }
                    }
                    Toast.makeText(login.this, errorMsg, Toast.LENGTH_LONG).show();
                }
            }

            @Override
            public void onFailure(Call<LoginResponse> call, Throwable t) {
                Toast.makeText(login.this, "Network error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }
}
