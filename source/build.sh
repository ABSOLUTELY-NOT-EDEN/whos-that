#!/bin/sh
# Builds dist/index.html (minified) from src/
set -e
cd "$(dirname "$0")"
mkdir -p dist
{ printf 'const SCHED="%s";\n' "$(node src/schedule.js)"; cat src/engine.js src/net.js src/sky.js src/sfx.js src/ui.js; } > /tmp/wt.js
terser src/db.js -c -m --ecma 2020 -o dist/db.js
terser /tmp/wt.js -c passes=2,ecma=2020 -m toplevel --ecma 2020 --name-cache tools/namecache.json -o /tmp/wt.min.js
python3 - <<'PY'
import re
h=open('src/shell.html').read()
css=re.search(r'<style>(.*?)</style>',h,re.S).group(1)
css=re.sub(r'\s+',' ',css);css=re.sub(r'\s*([{};:,>])\s*',r'\1',css).replace(';}','}')
h=h.replace(re.search(r'<style>(.*?)</style>',h,re.S).group(1),css)
h=re.sub(r'>\s+<','><',h)
js=open('/tmp/wt.min.js').read()
h=h.replace('/*JS*/',js.replace('</script','<\\/script'))
open('dist/index.html','w').write(h)
import shutil,os
os.makedirs('site',exist_ok=True);shutil.copy('dist/index.html','site/index.html');shutil.copy('dist/db.js','site/db.js')
if os.path.exists('src/ex.js'):shutil.copy('src/ex.js','site/ex.js')
PY
