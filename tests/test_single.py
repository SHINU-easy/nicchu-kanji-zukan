import os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "dist", "nicchu-kanji-zukan_1ファイル版.html")


def build():
    subprocess.run([sys.executable, os.path.join(ROOT, "tools", "build_single.py")], check=True, cwd=ROOT)
    return open(OUT, encoding="utf-8").read()


def test_no_external_loads():
    html = build()
    assert "fetch(" not in html and "<script src=" not in html and 'src="js/' not in html
    assert "window.__ZUKAN_DATA__" in html


def test_works_from_file(browser):
    build()
    pg = browser.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto("file://" + OUT)
    pg.wait_for_selector("body[data-ready='1']", timeout=15000)
    pg.fill("#q", "发"); pg.dispatch_event("#q", "input")
    t = pg.inner_text("#result")
    assert "髪" in t and "簡体字では同じ字になる" in t
    assert not errors, errors
    pg.close()


def test_dist_has_current_data():
    html = build()
    cur = open(os.path.join(ROOT, "data", "zukan.json"), encoding="utf-8").read().strip().replace("</", "<\\/")
    assert cur in html
