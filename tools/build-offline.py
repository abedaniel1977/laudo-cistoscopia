#!/usr/bin/env python3
"""Gera a versão offline (arquivo único) a partir de index.html.

Embute i18n.js, jspdf.umd.min.js e o ícone, e remove o manifest e o service worker,
que só funcionam quando o app é servido por https.
Uso: python3 tools/build-offline.py [saida.html]
"""
import base64, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else root / "laudo-cistoscopia-offline.html"
html = (root / "index.html").read_text(encoding="utf-8")
jspdf = (root / "jspdf.umd.min.js").read_text(encoding="utf-8")
i18n = (root / "i18n.js").read_text(encoding="utf-8")
icon = base64.b64encode((root / "icons/favicon.svg").read_bytes()).decode()

html = html.replace('<link rel="manifest" href="manifest.webmanifest">\n', "")
html = html.replace('<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n', "")
html = html.replace('href="icons/favicon.svg"', f'href="data:image/svg+xml;base64,{icon}"')
html = html.replace('<script src="i18n.js"></script>', "<script>" + i18n.replace("</script", "<\\/script") + "</script>")
html = html.replace('<script src="jspdf.umd.min.js"></script>', "<script>" + jspdf.replace("</script", "<\\/script") + "</script>")
html = re.sub(r'<script>if\("serviceWorker" in navigator.*?</script>\n', "", html, flags=re.S)
out.write_text(html, encoding="utf-8")
print(f"{out} ({out.stat().st_size // 1024} KB)")
