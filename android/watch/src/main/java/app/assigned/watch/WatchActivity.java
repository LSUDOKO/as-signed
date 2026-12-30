package app.assigned.watch;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioAttributes;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Scanner;
import org.json.JSONException;
import org.json.JSONObject;

/** Shows a code to type on the live page. During a session it stays dark, and turns gold when a word was said and not seen signed. */
public class WatchActivity extends Activity {
    private static final int NIGHT = Color.rgb(5, 7, 13), INK = Color.rgb(23, 16, 3), CHROME = Color.rgb(238, 241, 251), GOLD = Color.rgb(255, 197, 61);
    /** The same three pulses as on the phone. */
    private static final long[] PULSES = { 0, 400, 150, 400, 150, 800 };

    private LinearLayout face;
    private TextView about, title, text, hint;
    private String code, key;
    private long after;
    /** The thread that listens. Another value, or null, tells the old one to stop. */
    private volatile Thread listener;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        // The person is watching someone sign. A watch that falls asleep would look like "nothing was missed".
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        face = new LinearLayout(this);
        face.setOrientation(LinearLayout.VERTICAL);
        face.setGravity(Gravity.CENTER);
        int side = getResources().getDisplayMetrics().widthPixels / 8;
        face.setPadding(side, side / 2, side, side / 2);
        about = line(13, 500, 2);
        title = line(40, 700, 2);
        title.setLetterSpacing(-0.03f);
        title.setAutoSizeTextTypeUniformWithConfiguration(16, 44, 1, TypedValue.COMPLEX_UNIT_SP);
        title.getLayoutParams().height = px(62);
        text = line(14, 400, 3);
        hint = line(12, 500, 1);
        ((LinearLayout.LayoutParams) hint.getLayoutParams()).topMargin = px(6);
        setContentView(face);
        quiet("Connecting", "", "");
    }

    private int px(int dp) { return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, dp, getResources().getDisplayMetrics())); }

    private TextView line(int size, int weight, int lines) {
        TextView v = new TextView(this);
        v.setTextSize(size);
        v.setTypeface(getResources().getFont(R.font.outfit));
        v.setFontVariationSettings("'wght' " + weight);
        v.setGravity(Gravity.CENTER);
        v.setMaxLines(lines);
        v.setEllipsize(TextUtils.TruncateAt.END);
        face.addView(v, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        return v;
    }

    private void show(int ink, String small, String big, String sentence, String below) {
        about.setText(small);
        title.setText(big);
        text.setText(sentence);
        hint.setText(below);
        for (TextView v : new TextView[] { about, title, text, hint }) {
            v.setTextColor(ink);
            v.setVisibility(v.length() == 0 ? View.GONE : View.VISIBLE);
        }
    }

    private void quiet(String small, String big, String sentence) {
        face.setBackgroundColor(NIGHT);
        face.setOnClickListener(null);
        face.setClickable(false);
        show(CHROME, small, big, sentence, "");
    }

    /** No word means that no session runs. Saying so matters: a dark watch must not look like "nothing was missed". */
    private void news(JSONObject word) {
        if (word == null) quiet("Linked", "Not live", "Go live on the page. Then alerts come here.");
        else if (word.optBoolean("quiet")) quiet(word.optString("about"), word.optString("title"), word.optString("text"));
        else alert(word);
    }

    private void alert(JSONObject word) {
        GradientDrawable gold = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[] { Color.rgb(255, 222, 128), GOLD, Color.rgb(247, 176, 36) });
        face.setBackground(gold);
        show(INK, word.optString("about"), word.optString("title"), word.optString("text"), "Tap when you saw it");
        // The page keeps its own copy, so a tap here only clears the watch.
        face.setOnClickListener(v -> quiet("", "Seen", "The page keeps it until you press “I saw it” there."));
        // As an alarm, so that a silenced watch still buzzes.
        getSystemService(Vibrator.class).vibrate(VibrationEffect.createWaveform(PULSES, -1),
            new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
    }

    @Override protected void onStart() {
        super.onStart();
        listener = new Thread(this::listen);
        listener.start();
    }

    @Override protected void onStop() {
        listener = null;
        super.onStop();
    }

    /** Runs on the listener thread. */
    private void ui(Runnable change) {
        Thread from = Thread.currentThread();
        runOnUiThread(() -> { if (listener == from) change.run(); });
    }

    private void listen() {
        boolean lost = false;
        int failed = 0;
        while (listener == Thread.currentThread()) {
            try {
                if (code == null) {
                    JSONObject made = ask("POST", "/api/watch");
                    key = made.getString("key");
                    after = 0;
                    code = made.getString("code");
                    lost = true;
                }
                if (lost && after == 0) ui(() -> quiet("Open As Signed, press Go live, and type", code, "under “Show alerts on a watch too”"));
                lost = false;
                JSONObject news = ask("GET", "/api/watch/" + code + "?after=" + after);
                failed = 0;
                long seq = news.getLong("seq");
                if (seq == after) continue;
                after = seq;
                JSONObject word = news.optJSONObject("word");
                ui(() -> news(word));
            } catch (Ended e) {
                code = null;
            } catch (IOException | JSONException e) {
                // Networks cut a request that waits. That is normal, so the first time it only asks again.
                if (++failed == 1) continue;
                lost = true;
                after = Math.min(after, 1); // Ask for the current word again, whatever it is.
                ui(() -> quiet("No connection. Trying again.", "", "Nothing can reach this watch now."));
                try { Thread.sleep(3000); } catch (InterruptedException stop) { return; }
            }
        }
    }

    /** The code is no longer valid. The watch asks for a new one. */
    private static class Ended extends IOException { }

    private JSONObject ask(String method, String path) throws IOException, JSONException {
        HttpURLConnection c = (HttpURLConnection) new URL(BuildConfig.HOME + path).openConnection();
        try {
            c.setRequestMethod(method);
            c.setConnectTimeout(10_000);
            c.setReadTimeout(40_000); // The server answers after 15 seconds at the latest.
            if (key != null) c.setRequestProperty("x-watch-key", key);
            int status = c.getResponseCode();
            if (status == 404) throw new Ended();
            if (status >= 300) throw new IOException("status " + status);
            try (Scanner in = new Scanner(c.getInputStream(), "UTF-8").useDelimiter("\\A")) { return new JSONObject(in.hasNext() ? in.next() : ""); }
        } finally {
            c.disconnect();
        }
    }
}
