from pathlib import Path
root = Path(__file__).resolve().parent.parent
tpl = (root / 'tests/index.template.html').read_text(encoding='utf-8')
js = (root / 'tests/app.source.js').read_text(encoding='utf-8')
assert '/* __APP_SCRIPT__ */' in tpl
assert '</script>' not in js.lower()
out = tpl.replace('/* __APP_SCRIPT__ */', js)
(root / 'index.html').write_text(out, encoding='utf-8')
print(f'built index.html: {len(out.encode("utf-8"))} bytes')
