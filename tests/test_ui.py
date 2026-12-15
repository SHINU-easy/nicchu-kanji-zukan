"""漢字の日中ちがい図鑑の画面（Playwright）"""


def open_app(page, base_url, q=""):
    page.goto(base_url + q)
    page.wait_for_selector("body[data-ready='1']")


def fill(page, text):
    page.fill("#q", text)
    page.dispatch_event("#q", "input")


def test_title(page, base_url):
    open_app(page, base_url)
    assert page.title() == "漢字の日中ちがい図鑑｜中日汉字异同图鉴"
    h1 = page.inner_text("h1")
    assert "漢字の日中ちがい図鑑" in h1 and "中日汉字异同图鉴" in h1
