package com.wosov.app;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;

import org.json.JSONArray;

import java.util.ArrayList;
import java.util.Locale;

public class MainActivity extends AppCompatActivity {

    private WebView webView;
    private TextToSpeech tts;
    private ActivityResultLauncher<Intent> speechLauncher;
    private final int REQ_AUDIO = 101;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        webView = findViewById(R.id.wosovWeb);
        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setAllowFileAccess(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient());

        webView.addJavascriptInterface(new WosovBridge(), "AndroidBridge");

        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                tts.setLanguage(new Locale("en", "IN"));
            }
        });

        speechLauncher = registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(),
            result -> {
                if (result.getResultCode() == RESULT_OK && result.getData() != null) {
                    ArrayList<String> matches = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
                    String text = "";
                    if (matches != null && !matches.isEmpty()) {
                        text = matches.get(0);
                    }
                    String js = "javascript:window.onAndroidSpeechResult && window.onAndroidSpeechResult(" + jsonEscape(text) + ")";
                    webView.evaluateJavascript(js, null);
                } else {
                    webView.evaluateJavascript("javascript:window.onAndroidSpeechError && window.onAndroidSpeechError('cancelled')", null);
                }
            }
        );

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_AUDIO);
            }
        }

        webView.loadUrl("file:///android_asset/index.html");
    }

    private String jsonEscape(String s) {
        if (s == null) return "\"\"";
        String out = s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "\\r");
        return "\"" + out + "\"";
    }

    class WosovBridge {
        @JavascriptInterface
        public void speak(String text, String langTag) {
            if (text == null) return;
            runOnUiThread(() -> {
                try {
                    Locale loc = Locale.forLanguageTag(langTag != null && !langTag.isEmpty() ? langTag.replace('_', '-') : "en-IN");
                    tts.setLanguage(loc);
                    tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "wosov_tts");
                } catch (Exception e) {
                    tts.setLanguage(new Locale("en", "IN"));
                    tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "wosov_tts");
                }
            });
        }

        @JavascriptInterface
        public void startListening(String langTag) {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_AUDIO);
                        return;
                    }
                }
                try {
                    Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                    intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                    intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, langTag != null ? langTag : "en-IN");
                    intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "WOSOV (tap mic in Wispr Flow Bubble for best accent) — or speak here");
                    speechLauncher.launch(intent);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Speech not available", Toast.LENGTH_SHORT).show();
                    webView.evaluateJavascript("javascript:window.onAndroidSpeechError && window.onAndroidSpeechError('no_stt')", null);
                }
            });
        }

        @JavascriptInterface
        public void openWisprFlow() {
            runOnUiThread(() -> {
                try {
                    Intent launchIntent = getPackageManager().getLaunchIntentForPackage("com.wispr.flowapp");
                    if (launchIntent != null) {
                        startActivity(launchIntent);
                    } else {
                        Intent view = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("https://play.google.com/store/apps/details?id=com.wispr.flowapp"));
                        startActivity(view);
                    }
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Could not open Wispr Flow", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public boolean isWisprFlowInstalled() {
            try {
                getPackageManager().getPackageInfo("com.wispr.flowapp", 0);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void toast(String msg) {
            runOnUiThread(() -> Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show());
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions, @NonNull int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_AUDIO && grantResults.length > 0 && grantResults[0] != PackageManager.PERMISSION_GRANTED) {
            Toast.makeText(this, "Microphone permission needed for voice", Toast.LENGTH_LONG).show();
        }
    }

    @Override
    protected void onDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }
}
