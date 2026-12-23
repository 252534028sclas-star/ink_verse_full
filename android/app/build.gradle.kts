plugins {
    alias(libs.plugins.android.application)
}

android {
    namespace = "com.example.inkverse"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.example.inkverse"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        debug {
            val devBaseUrl = (project.findProperty("INKVERSE_DEV_API_URL") as String?) ?: "https://dev-api.inkverse.local/"
            buildConfigField("String", "API_BASE_URL", "\"$devBaseUrl\"")
        }
        release {
            isMinifyEnabled = false
            val prodBaseUrl = (project.findProperty("INKVERSE_PROD_API_URL") as String?) ?: "https://api.inkverse.example.com/"
            buildConfigField("String", "API_BASE_URL", "\"$prodBaseUrl\"")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation(libs.appcompat)
    implementation(libs.material)
    implementation(libs.activity)
    implementation(libs.constraintlayout)
    implementation(libs.retrofit)
    implementation(libs.retrofit.gson)
    implementation(libs.gson)
    implementation("com.squareup.okhttp3:logging-interceptor:4.9.3")
    implementation("com.github.bumptech.glide:glide:4.16.0")
    annotationProcessor("com.github.bumptech.glide:compiler:4.16.0")
    testImplementation(libs.junit)
    androidTestImplementation(libs.ext.junit)
    androidTestImplementation(libs.espresso.core)
}