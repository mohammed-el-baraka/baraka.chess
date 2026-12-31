package com.barkokchess.app

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import java.util.Calendar

/**
 * Duolingo-style persistent daily chess training reminder system from Coach Barkok.
 *
 * Strategy:
 *  - Daily target = 3 solved puzzles per day.
 *  - 4 escalating daily checkpoints (09:30, 14:30, 19:30, and 21:45 streak-saver).
 *  - Evening notifications stay pinned (`setAutoCancel(false)`) in the tray until the
 *    player reaches 3 solved puzzles for the day (or dismisses them).
 *  - As soon as `solvedToday >= 3`, any active Barkok notification is cleared immediately!
 */
object BarkokNotificationHelper {
    private const val PREFS_NAME = "barkok_coach_notifications"
    private const val CHANNEL_ID = "barkok_daily_coach_v1"
    const val NOTIFICATION_ID = 2363
    const val DAILY_GOAL = 3

    // 4 daily slots: [slotIndex, hourOfDay, minute]
    private val DAILY_SLOTS = arrayOf(
        intArrayOf(1, 9, 30),   // Morning warm-up
        intArrayOf(2, 14, 30),  // Midday nudge
        intArrayOf(3, 19, 30),  // Evening persistent coach call
        intArrayOf(4, 21, 45)   // Late streak-saver persistent nudge
    )

    private fun todayKey(): Int {
        val cal = Calendar.getInstance()
        return cal.get(Calendar.YEAR) * 10000 +
            (cal.get(Calendar.MONTH) + 1) * 100 +
            cal.get(Calendar.DAY_OF_MONTH)
    }

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Coach Barkok Daily Reminders",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Daily tactical training nudges until 3 chess puzzles are solved"
                enableVibration(true)
            }
            mgr.createNotificationChannel(channel)
        }
    }

    fun syncState(
        context: Context,
        enabled: Boolean,
        solvedToday: Int,
        streak: Int,
        lang: String
    ) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit()
            .putBoolean("enabled", enabled)
            .putInt("solvedToday", solvedToday)
            .putInt("dayKey", todayKey())
            .putInt("streak", streak)
            .putString("lang", lang)
            .apply()

        ensureChannel(context)

        if (!enabled) {
            cancelAllAlarms(context)
            NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
            return
        }

        // Immediately clear any active nagging notification once 3/3 daily puzzles are solved!
        if (solvedToday >= DAILY_GOAL) {
            NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
        }

        scheduleAllDailySlots(context)
    }

    fun getSolvedForToday(context: Context): Int {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val savedDay = prefs.getInt("dayKey", -1)
        return if (savedDay == todayKey()) prefs.getInt("solvedToday", 0) else 0
    }

    fun isEnabled(context: Context): Boolean {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return prefs.getBoolean("enabled", true)
    }

    fun scheduleAllDailySlots(context: Context) {
        if (!isEnabled(context)) return
        val alarmMgr = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        val now = System.currentTimeMillis()

        for (slot in DAILY_SLOTS) {
            val slotId = slot[0]
            val hour = slot[1]
            val minute = slot[2]

            val cal = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, hour)
                set(Calendar.MINUTE, minute)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
                if (timeInMillis <= now + 5_000L) {
                    add(Calendar.DAY_OF_YEAR, 1)
                }
            }

            val pi = buildSlotPendingIntent(context, slotId)
            // Use battery-friendly window alarm (no SCHEDULE_EXACT_ALARM Play Store restriction!)
            alarmMgr.setWindow(
                AlarmManager.RTC_WAKEUP,
                cal.timeInMillis,
                15 * 60 * 1000L,
                pi
            )
        }
    }

    private fun cancelAllAlarms(context: Context) {
        val alarmMgr = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        for (slot in DAILY_SLOTS) {
            alarmMgr.cancel(buildSlotPendingIntent(context, slot[0]))
        }
    }

    private fun buildSlotPendingIntent(context: Context, slotId: Int): PendingIntent {
        val intent = Intent(context, BarkokReminderReceiver::class.java).apply {
            putExtra("slot", slotId)
        }
        val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        return PendingIntent.getBroadcast(context, 4000 + slotId, intent, flags)
    }

    fun showCoachNotification(context: Context, slotId: Int, isTest: Boolean = false) {
        ensureChannel(context)
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        if (!isTest && !prefs.getBoolean("enabled", true)) return

        val solved = getSolvedForToday(context)
        if (!isTest && solved >= DAILY_GOAL) {
            NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
            return
        }

        val remaining = (DAILY_GOAL - solved).coerceAtLeast(1)
        val streak = prefs.getInt("streak", 0)
        val lang = prefs.getString("lang", "en") ?: "en"

        val (title, body) = buildLocalizedCopy(
            lang = lang,
            slotId = slotId,
            solved = solved,
            remaining = remaining,
            streak = streak,
            isTest = isTest
        )

        val launchIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val contentPi = PendingIntent.getActivity(
            context,
            2300,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        // Evening slots (3 & 4) stay pinned in shade until 3/3 puzzles are solved or user swipes
        val keepPinnedUntilGoalDone = !isTest && slotId >= 3

        val builder = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setContentIntent(contentPi)
            .setAutoCancel(!keepPinnedUntilGoalDone)
            .setOnlyAlertOnce(false)

        try {
            NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, builder.build())
        } catch (_: SecurityException) {
            // Permission revoked by user in system settings
        }
    }

    private fun buildLocalizedCopy(
        lang: String,
        slotId: Int,
        solved: Int,
        remaining: Int,
        streak: Int,
        isTest: Boolean
    ): Pair<String, String> {
        if (lang == "ar") {
            if (isTest) {
                return "المدرب برقوق جاهز! ♟️" to
                    "هكذا سيذكّرك برقوق يومياً حتى تكمل $DAILY_GOAL ألغاز تكتيكية (${solved}/$DAILY_GOAL اليوم)."
            }
            return when (slotId) {
                1 -> "صباح التكتيك مع برقوق! ♟️" to
                    "دماغك في أوج تركيزه الآن — حل $DAILY_GOAL ألغاز سريعة لتبدأ يومك بذكاء ($solved/$DAILY_GOAL)."
                2 -> if (solved > 0) {
                    "تقدّم رائع ($solved/$DAILY_GOAL)! 🔥" to
                        "بقي لك $remaining ألغاز فقط لإتمام تدريب برقوق اليومي!"
                } else {
                    "برقوق ينتظرك على الرقعة! 👀" to
                        "دقيقتان فقط تكفيان لحل 3 ألغاز شطرنج ممتعة وتنشيط حساباتك."
                }
                3 -> "لا تترك الرقعة باردة الليلة! ⚡" to
                    "بقي $remaining من $DAILY_GOAL ألغاز اليوم — سيظل برقوق يذكّرك حتى تحسمها!"
                else -> if (streak > 0) {
                    "🔥 أنقذ سلسلتك ($streak) قبل منتصف الليل!" to
                        "بقي $remaining ألغاز فقط اليوم — ادخل الآن واحسمها مع المدرب برقوق!"
                } else {
                    "النداء الأخير من المدرب برقوق! 👑" to
                        "أنهِ يومك بحل $remaining ألغاز شطرنج سريعة قبل النوم."
                }
            }
        }

        if (lang == "fr") {
            if (isTest) {
                return "Coach Barkok est prêt ! ♟️" to
                    "Barkok vous relancera chaque jour jusqu’à vos $DAILY_GOAL problèmes résolus ($solved/$DAILY_GOAL aujourd’hui)."
            }
            return when (slotId) {
                1 -> "Échauffement tactique avec Barkok ! ♟️" to
                    "3 petits problèmes d’échecs pour affûter votre vision ce matin ($solved/$DAILY_GOAL)."
                2 -> if (solved > 0) {
                    "Belle avancée ($solved/$DAILY_GOAL) ! 🔥" to
                        "Plus que $remaining problème(s) pour boucler votre objectif quotidien avec Barkok !"
                } else {
                    "Barkok vous attend sur l’échiquier ! 👀" to
                        "2 minutes suffisent pour résoudre vos 3 tactiques du jour."
                }
                3 -> "Ne laissez pas refroidir votre calcul ! ⚡" to
                    "Encore $remaining sur $DAILY_GOAL aujourd’hui — Barkok reste là tant que ce n’est pas joué !"
                else -> if (streak > 0) {
                    "🔥 Sauvez votre série de $streak avant minuit !" to
                        "Plus que $remaining problème(s) à résoudre ce soir. Barkok croit en vous !"
                } else {
                    "Dernier rappel de Coach Barkok ! 👑" to
                        "Terminez la journée en beauté avec $remaining tactique(s) rapide(s)."
                }
            }
        }

        // Default: English
        if (isTest) {
            return "Coach Barkok is ready! ♟️" to
                "Barkok will nudge you across the day until you complete $DAILY_GOAL puzzles ($solved/$DAILY_GOAL done today)."
        }
        return when (slotId) {
            1 -> "Morning brain warm-up with Barkok! ♟️" to
                "Solve $DAILY_GOAL quick chess tactics to sharpen your vision today ($solved/$DAILY_GOAL done)."
            2 -> if (solved > 0) {
                "Nice momentum ($solved/$DAILY_GOAL)! 🔥" to
                    "Just $remaining more puzzle(s) to lock in today’s training with Coach Barkok!"
            } else {
                "Barkok saved a juicy fork for you! 👀" to
                    "Got 2 minutes? Knock out your 3 daily chess puzzles right now."
            }
            3 -> "Your daily chess goal is waiting! ⚡" to
                "$remaining of $DAILY_GOAL puzzles left today — Barkok won’t rest until you crush them!"
            else -> if (streak > 0) {
                "🔥 Protect your $streak-puzzle streak!" to
                    "Only $remaining puzzle(s) left before midnight — jump in and finish strong with Barkok!"
            } else {
                "Final call from Coach Barkok! 👑" to
                    "Don’t end the day at $solved/$DAILY_GOAL — solve $remaining quick tactic(s) before bed!"
            }
        }
    }
}

class BarkokReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        val slot = intent?.getIntExtra("slot", 2) ?: 2
        BarkokNotificationHelper.showCoachNotification(context, slotId = slot, isTest = false)
        // Re-arm slots for the next 24h cycle
        BarkokNotificationHelper.scheduleAllDailySlots(context)
    }
}

class BarkokBootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        BarkokNotificationHelper.scheduleAllDailySlots(context)
    }
}
