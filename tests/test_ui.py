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


def test_fa_page(page, base_url):
    open_app(page, base_url)
    fill(page, "发")
    form = page.inner_text("#k-form")
    assert "発" in form and "髪" in form and "簡体字では同じ字になる" in form
    st = page.inner_text("#k-strokes")
    for n in ["5", "9", "14"]:
        assert n in st


def test_order_text(page, base_url):
    open_app(page, base_url)
    fill(page, "十")
    t = page.inner_text("#k-order")
    assert "横" in t and "竖" in t and "GF 0023-2020" in t


def test_jp_only_page(page, base_url):
    open_app(page, base_url)
    fill(page, "丼")
    t = page.inner_text("#result")
    assert "中国では使わない" in t and "丼" in t


def test_jp_only_with_cn(page, base_url):
    # 日本だけの字は中国の字に直さずに出し、中国の字のカードから日本の字へ移れる（2026-12-17）
    open_app(page, base_url)
    fill(page, "彫")
    t = page.inner_text("#result")
    assert "“雕”の字を使います" in t and "雕刻" in t
    fill(page, "雕")
    assert "日本では“彫”（常用漢字）を使います" in page.inner_text("#k-form")
    page.click("#k-form button.alt")
    assert "雕刻" in page.inner_text("#result")
    fill(page, "动")
    assert "日本の“働”（常用漢字）も、中国ではこの字にあたります" in page.inner_text("#k-form")
    fill(page, "勤")
    assert "日本の" not in page.inner_text("#k-form").split("中国ではこの字")[0][-30:] and "中国ではこの字にあたります" not in page.inner_text("#k-form")


def test_kawari_ji(page, base_url):
    # 代わりの字（同じ字の別の形。2026-12-17）：沉→沈。睿→叡は日本だけの字の注意と重ねない
    open_app(page, base_url)
    fill(page, "沉")
    assert "日本の戸籍には、同じ字の別の形“沈”（常用漢字）を使えます" in page.inner_text("#k-form")
    fill(page, "睿")
    t = page.inner_text("#k-form")
    assert "日本では“叡”（人名用漢字）を使います" in t and "同じ字の別の形" not in t


def test_links(page, base_url):
    open_app(page, base_url)
    fill(page, "张")
    hrefs = page.eval_on_selector_all("#k-links a", "as => as.map(a => a.href)")
    assert "https://shinu-easy.github.io/kanji-hanzi-drill/?k=%E5%BC%B5" in hrefs or "https://shinu-easy.github.io/kanji-hanzi-drill/?k=張" in hrefs
    assert any(h.startswith("https://shinu-easy.github.io/shimei-chunichi-kanji-navi/?k=") for h in hrefs)
    fill(page, "这")
    hrefs = page.eval_on_selector_all("#k-links a", "as => as.map(a => a.href)")
    assert not any("kanji-hanzi-drill" in h for h in hrefs)


def test_query_param(page, base_url):
    open_app(page, base_url, "?k=发")
    assert "髪" in page.inner_text("#k-form")
    open_app(page, base_url, "#张")
    assert "張" in page.inner_text("#k-form")


def test_bilingual(page, base_url):
    open_app(page, base_url)
    fill(page, "本")
    assert page.locator("#k-form h2 [lang='zh-CN']").count() == 1
    assert "量詞" in page.inner_text("#k-mean")


def test_not_found(page, base_url):
    open_app(page, base_url)
    fill(page, "𪚥")
    assert "この図鑑にない字です" in page.inner_text("#result")
    fill(page, "a")
    assert "漢字を1字入れてください" in page.inner_text("#result")


def test_daiji(page, base_url):
    open_app(page, base_url)
    fill(page, "一")
    t = page.inner_text("#k-daiji")
    assert "壹" in t and "壱" in t


def test_jp_only_reading_as_written(page, base_url):
    open_app(page, base_url)
    fill(page, "丼")
    assert "どんぶり、（どん）" in page.inner_text("#k-read")


def test_badge_key(page, base_url):
    open_app(page, base_url)
    fill(page, "发")
    assert "意味の一部が重なる" in page.inner_text("#k-mean")


def test_yomi_not_koseki(page, base_url):
    # 戸籍に使えない字：日本での字形と、上野先生が確かめた読み（2026-12-16）
    open_app(page, base_url)
    fill(page, "邓")
    assert "鄧" in page.inner_text("#k-form") and "戸籍には使えない" in page.inner_text("#k-form")
    rd = page.inner_text("#k-read")
    assert "トウ" in rd and "ドウ" in rd and "参考" in rd
    # 読みの確認は 2026-12-17 に全字が終わった。“圾”は「ふだんの読みなし」で採用し、Unihan の読みは参考として出す
    fill(page, "圾")
    rd = page.inner_text("#k-read")
    assert "日本でふつうに使う読みはありません" in rd and "参考" in rd and "ギュウ" in rd
    # 日本での字形と違う字で読みを引いた字は、その字を出す（2026-12-17）
    fill(page, "巅")
    rd = page.inner_text("#k-read")
    assert "テン" in rd and "いただき" in rd and "“巓”の読み" in rd


def test_plate_glyph_align(page, base_url):
    # 字形：3つの枠で字の高さ・大きさをそろえ、補助線をつける（2026-12-17 上野先生指示）
    for w in (390, 1000):
        page.set_viewport_size({"width": w, "height": 900})
        open_app(page, base_url)
        for c in ("欧", "发"):
            fill(page, c)
            boxes = page.eval_on_selector_all(".plate .glyphs span", "ss => ss.map(s => { const r = s.getBoundingClientRect(); return [r.top, r.height]; })")
            two_rows = w < 640 and c == "发"  # スマホで字が3つの欄は2段（上の段の高さはそろう）
            assert (two_rows or len({round(t) for t, h in boxes}) == 1) and len({round(h) for t, h in boxes}) == 1, (w, c, boxes)
            bg = page.eval_on_selector(".plate .glyphs span", "s => getComputedStyle(s).backgroundImage")
            assert "svg" in bg


def test_plate_two_rows_on_phone(page, base_url):
    # スマホでは字が3つ以上の欄を2段にして、1段のときより大きくする（2026-12-17）
    page.set_viewport_size({"width": 390, "height": 900})
    open_app(page, base_url)
    fill(page, "发")
    tops = page.eval_on_selector_all(".tile.jp .glyphs span", "ss => ss.map(s => Math.round(s.getBoundingClientRect().top))")
    assert len(tops) == 3 and len(set(tops)) == 2
    h = page.eval_on_selector(".tile.jp .glyphs span", "s => s.getBoundingClientRect().height")
    assert h > 38, h  # 1段のとき（約28px）より大きい


def test_plate_label_kantaiji(page, base_url):
    # 字形の枠の見出しは「簡体字」（2026-12-17 上野先生指示。もとは「中国（簡体字）」）
    open_app(page, base_url)
    fill(page, "欧")
    t = page.inner_text(".tile.cn figcaption")
    assert t.startswith("簡体字") and "中国" not in t


def test_jitenon_link(page, base_url):
    # 日本の字に漢字辞典オンラインへのリンク（2026-12-17）
    open_app(page, base_url)
    fill(page, "张")
    hrefs = page.eval_on_selector_all("#k-links a.jitenon", "as => as.map(a => decodeURIComponent(a.href))")
    assert hrefs == ["https://kanji.jitenon.jp/cat/search?getdata=5F35&search=match&how=漢字"]
    fill(page, "働")   # 日本だけの字
    hrefs = page.eval_on_selector_all("#k-links a.jitenon", "as => as.map(a => decodeURIComponent(a.href))")
    assert hrefs == ["https://kanji.jitenon.jp/cat/search?getdata=50CD&search=match&how=漢字"]
