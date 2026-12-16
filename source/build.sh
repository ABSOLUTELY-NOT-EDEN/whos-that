#!/bin/sh
# Builds dist/index.html (minified) from src/
set -eo pipefail
cd "$(dirname "$0")"
mkdir -p dist
# Hidden gems: each daily question's secret answer is drawn from its Veteran examples (God if none).
GEMS=$(node -e "global.self={};require('./src/ex.js');const E=self.WT_EX,o={},easy=new Set(Object.values(E).flat().filter(x=>x.p<=30).map(x=>x.n)),dull=n=>/^(the )?[a-z]{1,4}$/i.test(n)||/^(the )?(colonel|giant|nanny|doctor|captain|king|queen|president|ambassador|father|mother|shapeshifter|robot|puppet)\b/i.test(n)||/[/]| of /.test(n);for(const k in E){let l=E[k].filter(x=>x.t=='Veteran'&&/^Q/.test(x.i)&&!easy.has(x.n)&&!dull(x.n));if(!l.length)l=E[k].filter(x=>x.t=='God'&&/^Q/.test(x.i)&&!easy.has(x.n)&&!dull(x.n));if(l.length)o[k]=l.map(x=>(+x.i.slice(1)).toString(36)).join(',')}console.log(JSON.stringify(o))")
{ printf 'const SCHED="%s";\n' "$(node src/schedule.js)"; printf 'const GEMS=%s;\n' "$GEMS"; printf 'const EXV="%s";\n' "$(md5sum src/ex.js | cut -c1-8)"; cat src/engine.js src/net.js src/sky.js src/sfx.js src/ui.js; } | perl -0pe 's#/\*LIVE\{\*/.*?/\*\}LIVE\*/##gs; s#/\*CLIENT:(.*?)\*/#\1#gs' > /tmp/wt.js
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
os.makedirs('site',exist_ok=True);import hashlib
dv=hashlib.md5(open('dist/db.js','rb').read()).hexdigest()[:8] # a new db.js is fetched as soon as it changes, not when the browser's copy expires
open('site/index.html','w').write(open('dist/index.html').read().replace('<script src="db.js" async>',f'<script src="db.js?v={dv}" async>'));shutil.copy('dist/db.js','site/db.js')
if os.path.exists('src/ex.js'):
  shutil.copy('src/ex.js','site/ex.js') # (kept for pages opened before this build; the game now reads ex/<question>.json)
  import json,subprocess
  E=json.loads(subprocess.run(['node','-e',"global.self={};require('./src/ex.js');process.stdout.write(JSON.stringify(self.WT_EX))"],capture_output=True,text=True,check=True).stdout)
  shutil.rmtree('site/ex',ignore_errors=True);os.makedirs('site/ex')
  for k,v in E.items():open(f'site/ex/{k}.json','w').write(json.dumps(v,ensure_ascii=False,separators=(',',':')))
PY
