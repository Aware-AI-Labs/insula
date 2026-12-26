from pathlib import Path
from playwright.sync_api import sync_playwright
import fitz
with sync_playwright() as w:
    b=w.chromium.launch(channel='msedge',headless=True)
    page=b.new_page(viewport={'width':1200,'height':630})
    page.goto(Path('site/research/index.html').resolve().as_uri())
    page.pdf(path='site/research/insula.pdf',print_background=True,prefer_css_page_size=True)
    page.set_content('<style>body{background:#102953;color:white;font:32px Segoe UI;padding:74px}h1{font-size:148px;letter-spacing:-9px;line-height:1;margin:70px 0 35px}span{color:#a5c2ff;letter-spacing:4px;font-size:22px}</style><span>AWARE AI LABS &nbsp; / &nbsp; RESEARCH PREVIEW</span><h1>Insula</h1>Local language models and interactive data, in your browser.')
    page.screenshot(path='site/social.png')
    b.close()
doc=fitz.open('site/research/insula.pdf')
for i,p in enumerate(doc):
    p.get_pixmap(matrix=fitz.Matrix(.53,.53)).save(f'page{i}.png')
    print(i,len(p.get_text()))
