package app.vercel.feasibility;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.ServiceConnection;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.RemoteException;
import android.support.customtabs.ICustomTabsCallback;
import android.support.customtabs.ICustomTabsService;
import android.widget.Toast;

/** 웹앱을 크롬 엔진으로 전체 화면에 연다(Trusted Web Activity). 구글 로그인과 파일 저장은 크롬이 맡는다. */
public class MainActivity extends Activity {
  private static final Uri HOME = Uri.parse("https://feasibility-simulator.vercel.app/");
  private static final String SERVICE = "android.support.customtabs.action.CustomTabsService";
  private static final String TWA = "androidx.browser.trusted.category.TrustedWebActivities";

  private final ICustomTabsCallback.Stub session = new ICustomTabsCallback.Stub() {
    @Override public void onNavigationEvent(int event, Bundle extras) { }
  };
  private final Handler main = new Handler(Looper.getMainLooper());
  private ServiceConnection link;
  private boolean opened;

  @Override protected void onCreate(Bundle saved) {
    super.onCreate(saved);
    if (saved != null && saved.getBoolean("opened")) { finish(); return; }
    String browser = pickBrowser();
    if (browser == null) { open(null, false); return; }
    link = new ServiceConnection() {
      @Override public void onServiceConnected(ComponentName name, IBinder binder) {
        boolean ok = false;
        try {
          ICustomTabsService service = ICustomTabsService.Stub.asInterface(binder);
          service.warmup(0);
          ok = service.newSession(session);
        } catch (RemoteException | RuntimeException e) { /* 아래에서 일반 브라우저 화면으로 연다 */ }
        open(browser, ok);
      }
      @Override public void onServiceDisconnected(ComponentName name) { }
    };
    boolean bound = false;
    try { bound = bindService(new Intent(SERVICE).setPackage(browser), link, Context.BIND_AUTO_CREATE | Context.BIND_WAIVE_PRIORITY); } catch (SecurityException e) { /* 아래에서 처리 */ }
    if (bound) main.postDelayed(() -> open(browser, false), 5000); else open(browser, false);
  }

  /** 전체 화면을 지원하는 브라우저. 크롬이 있으면 크롬을 쓴다. */
  private String pickBrowser() {
    String found = null;
    for (ResolveInfo r : getPackageManager().queryIntentServices(new Intent(SERVICE).addCategory(TWA), 0)) {
      if ("com.android.chrome".equals(r.serviceInfo.packageName)) return r.serviceInfo.packageName;
      if (found == null) found = r.serviceInfo.packageName;
    }
    return found;
  }

  private void open(String browser, boolean trusted) {
    if (opened || isFinishing()) return;
    opened = true;
    main.removeCallbacksAndMessages(null);
    Uri asked = getIntent().getData();
    boolean mine = asked != null && "https".equals(asked.getScheme()) && HOME.getHost().equals(asked.getHost());
    Intent view = new Intent(Intent.ACTION_VIEW, mine ? asked : HOME);
    if (browser != null) {
      Bundle extras = new Bundle();
      extras.putBinder("android.support.customtabs.extra.SESSION", trusted ? session.asBinder() : null);
      view.setPackage(browser).putExtras(extras);
      if (trusted) view.putExtra("android.support.customtabs.extra.LAUNCH_AS_TRUSTED_WEB_ACTIVITY", true);
    } else {
      // 이 앱도 같은 주소를 받으므로, 다시 자신을 부르지 않게 브라우저만 고른다.
      view = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_BROWSER).setData(view.getData());
    }
    try { startActivity(view); } catch (ActivityNotFoundException e) { Toast.makeText(this, "크롬을 설치한 뒤 다시 열어 주세요.", Toast.LENGTH_LONG).show(); finish(); }
  }

  /** 웹 화면에서 뒤로 나오면 앱을 닫는다. */
  @Override protected void onRestart() { super.onRestart(); if (opened) finish(); }
  @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); out.putBoolean("opened", opened); }
  @Override protected void onDestroy() { main.removeCallbacksAndMessages(null); if (link != null) try { unbindService(link); } catch (IllegalArgumentException e) { /* 연결된 적 없음 */ } super.onDestroy(); }
}
