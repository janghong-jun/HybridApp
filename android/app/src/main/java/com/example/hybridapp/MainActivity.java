package com.example.hybridapp;

import android.app.Dialog;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.WindowManager;
import android.webkit.WebView;
import android.widget.TextView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  private static final long BACK_EXIT_TOAST_MS = 2_000L;
  private static final String BACK_EXIT_MESSAGE = "뒤로가기를 한 번 더 누르면 종료됩니다.";

  private volatile boolean activityDestroyed;

  @Override
  protected void onCreate(Bundle savedInstanceState) {
    registerPlugin(NotificationSettingsPlugin.class);
    WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
    super.onCreate(savedInstanceState);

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