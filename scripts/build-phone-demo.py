"""Bundle the Expo web export (built without a baseUrl) into one self-contained page for the phone demo link."""
import base64, glob, os, re, sys

web, out = sys.argv[1], sys.argv[2]
js = open(glob.glob(os.path.join(web, '_expo/static/js/web/entry-*.js'))[0], encoding='utf-8').read()

USED = ['Inter_400Regular.', 'Inter_500Medium.', 'Inter_600SemiBold.', 'Inter_700Bold.',
        'Fraunces_600SemiBold.', 'Fraunces_600SemiBold_Italic.', '/Ionicons.']
n = 0
for url in sorted(set(re.findall(r'"(/assets/[^"]+\.ttf)"', js))):
    if any(u in url for u in USED):
        data = base64.b64encode(open(os.path.join(web, url.lstrip('/')), 'rb').read()).decode()
        js = js.replace('"%s"' % url, '"data:font/ttf;base64,%s"' % data)
        n += 1
js = js.replace('</script', '<\\/script')

page = f"""<title>Coveredly</title>
<style>
  html, body {{ height: 100%; background: #F7E3D0; color: #141414; }}
  body {{ overflow: hidden; }}
  #root {{ display: flex; height: 100%; flex: 1; }}
</style>
<div id="root"></div>
<script>
  // The app routes on the URL path; start it at the welcome screen wherever this page is hosted.
  try {{ if (location.pathname !== '/') history.replaceState(null, '', '/'); }} catch (e) {{}}
</script>
<script>
{js}
</script>
"""
open(out, 'w', encoding='utf-8').write(page)
print('phone demo: fonts inlined:', n, ' size MB:', round(len(page.encode()) / 1e6, 2))
