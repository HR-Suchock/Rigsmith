package com.suchock.rigsmith;

import android.os.Bundle;
import android.view.View;
import com.getcapacitor.BridgeActivity;

/** Behaves like an app, not a web page: no long-press selection, no long-press buzz. */
public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
  }

  @Override
  public void onStart() {
    super.onStart();
    View web = getBridge().getWebView();
    web.setLongClickable(false);
    web.setHapticFeedbackEnabled(false);
    web.setOnLongClickListener(v -> true);
  }
}
