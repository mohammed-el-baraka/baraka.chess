# Preserve Room databases and generated _Impl classes (fixes WorkDatabase_Impl crash under R8 full mode)
-keep class * extends androidx.room.RoomDatabase
-keep class * extends androidx.room.RoomDatabase { *; }
-keep class androidx.work.impl.WorkDatabase_Impl { *; }
-keep class androidx.work.** { *; }
-keep class androidx.startup.** { *; }

# Preserve Google Mobile Ads SDK & Flutter AdMob plugin bridge
-keep class com.google.android.gms.ads.** { *; }
-keep class io.flutter.plugins.googlemobileads.** { *; }

# Preserve Barkok Chess native Kotlin receivers & platform channel entrypoints
-keep class com.barkokchess.app.** { *; }
