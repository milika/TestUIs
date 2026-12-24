"""Run with Python and Playwright from the project root."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

docs = Path(__file__).resolve().parents[1] / 'docs'
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(docs))) as server, sync_playwright() as p:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=p.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
    tab=browser.new_page(viewport={"width":1280,"height":720})
    errors=[]
    tab.on("pageerror",lambda error:errors.append(str(error)))
    tab.goto(f"http://127.0.0.1:{server.server_port}/")
    tab.wait_for_function("loaded.slice(0,12).every(Boolean) && hero.naturalWidth && art.naturalWidth")
    assert tab.evaluate("item().ep === 3")
    for key in ['Enter','ArrowDown','Enter','Home','4']:
        tab.keyboard.press(key)
    assert tab.evaluate("state().id === 'youtube'")
    assert not errors,errors
    browser.close()
    server.shutdown()
    print("Cinematic v9 passed")
