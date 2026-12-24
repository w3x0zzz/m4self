package app.m4self.planner;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Iterator;
import java.util.Locale;
import org.json.JSONObject;

/** Snapshot consists solely of counts. No tasks, financial data, diary or PIN hashes. */
public final class TodayWidget extends AppWidgetProvider {
    private static final String PREFS = "widget_counts";
    private static final String SNAPSHOT = "snapshot";

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }
    static void saveSnapshot(Context context, String input) {
        try {
            JSONObject parsed = new JSONObject(input);
            JSONObject safe = new JSONObject();
            boolean privateMode = parsed.optBoolean("private", true);
            safe.put("private", privateMode);
            safe.put("goals", privateMode ? 0 : clamp(parsed.optInt("goals", 0)));
            JSONObject days = new JSONObject();
            if (!privateMode) {
                JSONObject given = parsed.optJSONObject("due");
                if (given != null) {
                    Iterator<String> keys = given.keys();
                    while (keys.hasNext() && days.length() < 3660) {
                        String day = keys.next();
                        if (day.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}"))
                            days.put(day, clamp(given.optInt(day, 0)));
                    }
                }
            }
            safe.put("due", days);
            String next = safe.toString();
            if (!next.equals(prefs(context).getString(SNAPSHOT, ""))) {
                prefs(context).edit().putString(SNAPSHOT,next).apply();
            }
            refresh(context);
        } catch (Exception ignored) {
            prefs(context).edit().remove(SNAPSHOT).apply();
            refresh(context);
        }
    }
    private static int clamp(int n) { return Math.min(99999, Math.max(0, n)); }
    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, TodayWidget.class));
        for (int id : ids) update(context, manager, id);
    }
    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) update(context, manager, id);
    }
    private static void update(Context context, AppWidgetManager manager, int id) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_today);
        Date now = new Date();
        views.setTextViewText(R.id.widget_date,
            new SimpleDateFormat("d MMM", new Locale("ru","RU")).format(now));
        String raw = prefs(context).getString(SNAPSHOT, "");
        String taskCount = "—", goalCount = "—", hint = "Открой m4self для обновления";
        try {
            JSONObject snapshot = new JSONObject(raw);
            if (snapshot.optBoolean("private", true)) {
                hint = "Данные скрыты · открой m4self";
            } else {
                String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now);
                JSONObject due = snapshot.optJSONObject("due");
                long tasks = 0;
                if (due != null) {
                    Iterator<String> keys = due.keys();
                    while (keys.hasNext()) {
                        String day = keys.next();
                        if (day.compareTo(today) <= 0) tasks += clamp(due.optInt(day,0));
                    }
                }
                taskCount = tasks > 999 ? "999+" : String.valueOf(tasks);
                int goals = clamp(snapshot.optInt("goals",0));
                goalCount = goals > 999 ? "999+" : String.valueOf(goals);
                hint = "Открыть m4self";
            }
        } catch (Exception ignored) {}
        views.setTextViewText(R.id.widget_tasks,taskCount);
        views.setTextViewText(R.id.widget_goals,goalCount);
        views.setTextViewText(R.id.widget_hint,hint);
        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent click = PendingIntent.getActivity(context,id,open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root,click);
        manager.updateAppWidget(id,views);
    }
}
