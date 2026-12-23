package com.example.inkverse;

import androidx.appcompat.app.AppCompatActivity;
import android.content.Intent;
import android.os.Bundle;
import android.text.method.PasswordTransformationMethod;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import com.example.inkverse.api.ApiService;
import com.example.inkverse.api.RetrofitClient;
import com.example.inkverse.model.SignupRequest;
import com.example.inkverse.model.SignupResponse;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;


public class signup extends AppCompatActivity {

    EditText usernameInput, emailInput, passwordInput, confirmPasswordInput;
    Button signupBtn;
    TextView backBtn;
    ImageView passwordToggle, confirmPasswordToggle;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_signup); // Make sure this matches your XML filename

        // Connect UI
        usernameInput = findViewById(R.id.usernameInput);
        emailInput = findViewById(R.id.emailInput);
        passwordInput = findViewById(R.id.passwordInput);
        confirmPasswordInput = findViewById(R.id.confirmPasswordInput);
        signupBtn = findViewById(R.id.signupBtn);
        backBtn = findViewById(R.id.backBtn);
        passwordToggle = findViewById(R.id.passwordToggle);
        confirmPasswordToggle = findViewById(R.id.confirmPasswordToggle);

        // Back Arrow → Login Page
        backBtn.setOnClickListener(v -> {
            Intent intent = new Intent(signup.this, login.class);
            startActivity(intent);
            finish();
        });

        // Password visibility toggles
        passwordToggle.setOnClickListener(v -> togglePasswordVisibility(passwordInput, passwordToggle));
        confirmPasswordToggle.setOnClickListener(v -> togglePasswordVisibility(confirmPasswordInput, confirmPasswordToggle));

        // Sign Up Button Click
        signupBtn.setOnClickListener(v -> {
            String username = usernameInput.getText().toString().trim();
            String email = emailInput.getText().toString().trim();
            String password = passwordInput.getText().toString().trim();
            String confirmPassword = confirmPasswordInput.getText().toString().trim();

            // Validation
            if (username.isEmpty() || email.isEmpty() || password.isEmpty() || confirmPassword.isEmpty()) {
                Toast.makeText(signup.this, "Please fill all fields", Toast.LENGTH_SHORT).show();
                return;
            }

            // Username validation: no numbers
            if (username.matches(".*\\d.*")) {
                Toast.makeText(signup.this, "Username should not contain numbers", Toast.LENGTH_SHORT).show();
                return;
            }

            // Email validation: must be Gmail
            if (!email.endsWith("@gmail.com")) {
                Toast.makeText(signup.this, "Email must be a Gmail address (end with @gmail.com)", Toast.LENGTH_SHORT).show();
                return;
            }

            // Password validation: at least 6 characters
            if (password.length() < 6) {
                Toast.makeText(signup.this, "Password must be at least 6 characters", Toast.LENGTH_SHORT).show();
                return;
            }

            if (!password.equals(confirmPassword)) {
                Toast.makeText(signup.this, "Passwords do not match", Toast.LENGTH_SHORT).show();
                return;
            }

            // API call
            performSignup(username, email, password);
        });
    }

    private void performSignup(String username, String email, String password) {
        ApiService apiService = RetrofitClient.getApiService();
        SignupRequest request = new SignupRequest(username, email, password);
        Call<SignupResponse> call = apiService.signup(request);

        call.enqueue(new Callback<SignupResponse>() {
            @Override
            public void onResponse(Call<SignupResponse> call, Response<SignupResponse> response) {
                if (response.isSuccessful() && response.body() != null) {
                    SignupResponse signupResponse = response.body();
                    if ("success".equals(signupResponse.getStatus())) {
                        Toast.makeText(signup.this, signupResponse.getMessage(), Toast.LENGTH_SHORT).show();
                        // Move to genre selection
                        Intent intent = new Intent(signup.this, activity_genre_selection.class);
                        intent.putExtra("userId", Integer.parseInt(signupResponse.getUser_id()));
                        startActivity(intent);
                        finish();
                    } else {
                        Toast.makeText(signup.this, signupResponse.getMessage(), Toast.LENGTH_SHORT).show();
                    }
                } else {
                    Toast.makeText(signup.this, "Signup failed", Toast.LENGTH_SHORT).show();
                }
            }

            @Override
            public void onFailure(Call<SignupResponse> call, Throwable t) {
                Toast.makeText(signup.this, "Network error: " + t.getMessage(), Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void togglePasswordVisibility(EditText editText, ImageView imageView) {
        if (editText.getTransformationMethod() == null) {
            editText.setTransformationMethod(new PasswordTransformationMethod());
            imageView.setImageResource(R.drawable.ic_visibility_off);
        } else {
            editText.setTransformationMethod(null);
            imageView.setImageResource(R.drawable.ic_visibility_on);
        }
    }
}
