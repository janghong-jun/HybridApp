package com.example.hybridapp;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NotificationSettings")
public class NotificationSettingsPlugin extends Plugin {
  @PluginMethod
  public void openAppNotificationSettings(PluginCall call) {
    Intent intent;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
      intent.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
    } else {
      intent = new Intent(
        Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
        Uri.fromParts("package", getContext().getPackageName(), null)
      );
    }

    try {
      getActivity().startActivity(intent);
      call.resolve();
    } catch (ActivityNotFoundException error) {
      Intent fallbackIntent = new Intent(
        Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
        Uri.fromParts("package", getContext().getPackageName(), null)
      );
      try {
        getActivity().startActivity(fallbackIntent);
        call.resolve();
      } catch (ActivityNotFoundException fallbackError) {
        call.reject("Android 알림 설정 화면을 열 수 없습니다.", fallbackError);
      }
    }
  }
}