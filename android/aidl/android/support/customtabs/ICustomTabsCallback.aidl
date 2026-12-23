package android.support.customtabs;
// 크롬이 부르는 알림. 이 앱은 쓰지 않으므로 이름만 맞춘다(원본: androidx.browser).
interface ICustomTabsCallback { oneway void onNavigationEvent(int navigationEvent, in Bundle extras) = 1; }
