"""Run after `npx cap add android`. Makes the system splash a plain dark screen (no logo in a circle) so the
game's own intro animation is the first thing you see, and makes sure vibration is allowed."""
import re, pathlib
root = pathlib.Path('android/app/src/main')
st = root / 'res/values/styles.xml'
if st.exists():
    s = st.read_text()
    items = '<item name="windowSplashScreenBackground">#080d18</item><item name="windowSplashScreenAnimatedIcon">@android:color/transparent</item><item name="windowSplashScreenAnimationDuration">0</item><item name="android:windowBackground">#080d18</item>'
    s = re.sub(r'(<style name="AppTheme\.NoActionBarLaunch"[^>]*>)', lambda m: m.group(1) + items, s, count=1)
    s = s.replace('@drawable/splash', '@color/splash_bg') if False else re.sub(r'<item name="android:background">[^<]*</item>', '<item name="android:background">#080d18</item>', s)
    st.write_text(s)
for d in root.glob('res/values-v31'):
    pass
mf = root / 'AndroidManifest.xml'
if mf.exists():
    m = mf.read_text()
    if 'android.permission.VIBRATE' not in m:
        m = m.replace('<application', '<uses-permission android:name="android.permission.VIBRATE" />\n    <application', 1)
        mf.write_text(m)
for f in root.glob('res/drawable*/splash.png'):
    pass
print('patched android project')
