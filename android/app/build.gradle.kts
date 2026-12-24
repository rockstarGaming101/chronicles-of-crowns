
plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.kotlin.plugin.serialization")
}

val resolvedCompileSdk =
    (findProperty("androidCompileSdk") as String?)?.toIntOrNull() ?: 34

val requestedBuildTools =
    (findProperty("androidBuildToolsVersion") as String?)?.takeIf { it.isNotBlank() }

android {
    namespace = "com.chronicleofcrowns.game"
    compileSdk = resolvedCompileSdk

    if (requestedBuildTools != null) {
        buildToolsVersion = requestedBuildTools
    }

    defaultConfig {
        applicationId = "com.chronicleofcrowns.game"
        minSdk = 24
        targetSdk = minOf(resolvedCompileSdk, 35)
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }

        debug {
            isDebuggable = true
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.activity:activity-compose:1.9.2")

    // Correct Compose BOM
    implementation(platform("androidx.compose:compose-bom:2024.09.03"))

    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")

    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")

    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.7.3")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")

    debugImplementation("androidx.compose.ui:ui-tooling")
}
