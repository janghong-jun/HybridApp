package com.example.hybridapp;

import android.app.Dialog;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.view.animation.AccelerateDecelerateInterpolator;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.widget.TextView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.content.ContextCompat;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.util.concurrent.atomic.AtomicBoolean;

public class MainActivity extends BridgeActivity {
  private static final long MIN_SPLASH_MS = 3_000L;
  private static final long MAX_SPLASH_MS = 12_000L;
  private static final long SPLASH_EXIT_FADE_MS = 450L;
  private static final String TAG = "HybridApp";

  private static final long BACK_EXIT_TOAST_MS = 2_000L;
  private static final String BACK_EXIT_MESSAGE = "뒤로가기를 한 번 더 누르면 종료됩니다.";

  private volatile boolean activityDestroyed;

  @Override
  protected void onCreate(Bundle savedInstanceState) {
    long launchTime = System.currentTimeMillis();
    SplashScreen splashScreen = SplashScreen.installSplashScreen(this);
    AtomicBoolean keepSplash = new AtomicBoolean(true);
    splashScreen.setKeepOnScreenCondition(keepSplash::get);
    splashScreen.setOnExitAnimationListener(splashViewProvider -> {
      Runnable finish = splashViewProvider::remove;
      View splashView;
      try {
        splashView = splashViewProvider.getView();
      } catch (RuntimeException e) {
        Log.w(TAG, "Failed to get splash view; removing it without animation.", e);
        finish.run();
        return;
      }

      if (splashView != null) {
        splashView
          .animate()
          .alpha(0f)
          .setDuration(SPLASH_EXIT_FADE_MS)
          .setInterpolator(new AccelerateDecelerateInterpolator())
          .withEndAction(finish)
          .start();
      } else {
        finish.run();
      }
    });

    registerPlugin(NotificationSettingsPlugin.class);
    WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
    super.onCreate(savedInstanceState);

    int appBg = ContextCompat.getColor(this, R.color.app_background);
    if (getBridge() != null && getBridge().getWebView() != null) {
      getBridge().getWebView().setBackgroundColor(appBg);
    }

    new Handler(Looper.getMainLooper()).postDelayed(() -> {
      if (keepSplash.get()) {
        Log.e(TAG, "WebView did not finish loading before the splash timeout.");
        keepSplash.set(false);
      }
    }, MAX_SPLASH_MS);

    if (getBridge() != null && getBridge().getWebView() != null) {
      getBridge().setWebViewClient(
        new BridgeWebViewClient(getBridge()) {
          @Override
          public void onPageFinished(WebView view, String url) {
            super.onPageFinished(view, url);
            long elapsedTime = System.currentTimeMillis() - launchTime;
            long remainingTime = Math.max(0L, MIN_SPLASH_MS - elapsedTime);
            new Handler(Looper.getMainLooper())
              .postDelayed(() -> keepSplash.set(false), remainingTime);
          }

          @Override
          public void onReceivedError(
            WebView view,
            WebResourceRequest request,
            WebResourceError error
          ) {
            super.onReceivedError(view, request, error);
            if (request.isForMainFrame()) {
              long elapsedTime = System.currentTimeMillis() - launchTime;
              long remainingTime = Math.max(0L, MIN_SPLASH_MS - elapsedTime);
              new Handler(Looper.getMainLooper())
                .postDelayed(() -> keepSplash.set(false), remainingTime);
            }
          }
        }
      );
    }

    getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
      private final Handler handler = new Handler(Looper.getMainLooper());
      private Dialog customPopup = null;
      private boolean exitArmed = false;
      private final Runnable disarm = () -> {
        exitArmed = false;
        dismissPopup();
      };

      @Override
      public void handleOnBackPressed() {
        if (exitArmed) {
          handler.removeCallbacks(disarm);
          exitArmed = false;
          dismissPopup();
          setEnabled(false);
          finish();
          return;
        }

        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView == null) {
          showExitToast();
          return;
        }

        webView.evaluateJavascript(
          "(function(){try{if(typeof window.__hybridNativeBack==='function'){return window.__hybridNativeBack();}}catch(e){}return false;})()",
          value -> {
            if (activityDestroyed) {
              return;
            }
            if ("true".equals(value)) {
              handler.removeCallbacks(disarm);
              exitArmed = false;
              dismissPopup();
              return;
            }

            if (webView.canGoBack()) {
              handler.removeCallbacks(disarm);
              exitArmed = false;
              dismissPopup();
              webView.goBack();
              return;
            }

            showExitToast();
          }
        );
      }

      private void showExitToast() {
        exitArmed = true;
        handler.removeCallbacks(disarm);
        dismissPopup();

        TextView textView = new TextView(MainActivity.this);
        textView.setText(BACK_EXIT_MESSAGE);
        textView.setTextColor(Color.WHITE);
        textView.setPadding(48, 32, 48, 32);
        textView.setTextSize(14f);

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#CC000000"));
        bg.setCornerRadius(24f);
        textView.setBackground(bg);

        Dialog dialog = new Dialog(MainActivity.this);
        dialog.requestWindowFeature(android.view.Window.FEATURE_NO_TITLE);
        dialog.setContentView(textView);
        if (dialog.getWindow() != null) {
          dialog.getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
          WindowManager.LayoutParams params = dialog.getWindow().getAttributes();
          params.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
          params.y = (int) (24 * getResources().getDisplayMetrics().density);
          dialog.getWindow().setAttributes(params);
          dialog.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND);
          dialog
            .getWindow()
            .addFlags(
              WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
            );
        }
        dialog.setCancelable(false);
        customPopup = dialog;
        customPopup.show();
        textView.announceForAccessibility(BACK_EXIT_MESSAGE);
        handler.postDelayed(disarm, BACK_EXIT_TOAST_MS);
      }

      private void dismissPopup() {
        if (customPopup != null && customPopup.isShowing()) {
          customPopup.dismiss();
        }
      }
    });
  }

  @Override
  public void onDestroy() {
    activityDestroyed = true;
    super.onDestroy();
  }
}