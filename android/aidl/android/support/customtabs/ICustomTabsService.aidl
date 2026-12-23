package android.support.customtabs;
import android.support.customtabs.ICustomTabsCallback;
// androidx.browser의 정의 중 쓰는 것만 옮겼다. 번호가 규약이므로 바꾸지 않는다.
interface ICustomTabsService {
  boolean warmup(long flags) = 1;
  boolean newSession(in ICustomTabsCallback callback) = 2;
}
