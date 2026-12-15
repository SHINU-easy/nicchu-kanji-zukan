"""Obsidian の表を直したあとの手順を1回で行う（2026-12-16 上野先生選択「2」）。

使い方：
    python3 tools/update_data.py --src <日中漢字データのフォルダー> [--kana <片仮名表.tsv>] [--vocab <語彙表.json>] [--notes <learner-notes.json>] [--push]

行うこと（どこかで失敗したら止まり、コミットしない）：
 1. <src>/スクリプト/build_zukan_json.py で zukan.json を作る（入力：<src>/元データ/ の表、語彙表の JSON、learner-notes.json）
 2. できたものを data/ に写す
 4. tools/build_single.py で1ファイル版を作り直す
 5. node --test と python3 -m pytest tests を流す
 6. 変わったファイルを表示し、作者「上野振宇」・共同作者 Claude でコミットする（変わっていなければ何もしない）
 7. --push があれば GitHub に送る
"""
import argparse, os, shutil, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUTHOR = ["-c", "user.name=上野振宇", "-c", "user.email=222090213+SHINU-easy@users.noreply.github.com"]
TRAILER = "Co-authored-by: Claude <noreply@anthropic.com>"
REF = "/home/claude/chugokugo-nihongo-reference-data"
DEFAULT_KANA = REF + "/kanji/pinyin-katakana/heibonsha-media-alpha.tsv"
DEFAULT_VOCAB = REF + "/vocab/hsk-chuken-vocab.json"
DEFAULT_NOTES = REF + "/vocab/learner-notes.json"


def run(cmd, **kw):
    print("$", " ".join(cmd), flush=True)
    return subprocess.run(cmd, cwd=ROOT, check=True, **kw)


def main(argv=None):
    ap = argparse.ArgumentParser(description="日中漢字データから図鑑のデータを作り直し、テストしてコミットする")
    ap.add_argument("--src", required=True, help="日中漢字データのフォルダー（元データ/ と スクリプト/ がある所）")
    ap.add_argument("--kana", default=DEFAULT_KANA, help="平凡社（α）の片仮名表（参照データベースの tsv）")
    ap.add_argument("--vocab", default=DEFAULT_VOCAB, help="語彙表（HSK・中検）の JSON（参照データベース）")
    ap.add_argument("--notes", default=DEFAULT_NOTES, help="learner-notes.json（参照データベース。大字を使う）")
    ap.add_argument("--message", default="日中漢字データからデータを作り直す", help="コミットの1行目")
    ap.add_argument("--push", action="store_true", help="コミットしたあと GitHub に送る")
    ap.add_argument("--skip-tests", action="store_true", help=argparse.SUPPRESS)  # このスクリプト自身のテスト用
    a = ap.parse_args(argv)

    script = os.path.join(a.src, "スクリプト", "build_zukan_json.py")
    xlsx = os.path.join(a.src, "元データ", "nichuu-kanji.xlsx")
    for p in (script, a.kana, a.vocab, a.notes):
        if not os.path.exists(p):
            sys.exit(f"見つかりません：{p}")

    with tempfile.TemporaryDirectory() as out:
        run([sys.executable, "-c", "import sys; sys.path.insert(0, sys.argv[1]); import build_zukan_json as b; "
             "print(b.build(*sys.argv[2:7]))",
             os.path.dirname(script), xlsx, a.kana, a.vocab, a.notes, out])
        shutil.copyfile(os.path.join(out, "zukan.json"), os.path.join(ROOT, "data", "zukan.json"))
    run([sys.executable, "tools/build_single.py"])
    if not a.skip_tests:
        run(["node", "--test"])
        run([sys.executable, "-m", "pytest", "tests", "-q"])

    run(["git", "add", "-A"])
    if subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=ROOT).returncode == 0:
        print("変更なし：コミットしません")
        return 0
    run(["git", "diff", "--cached", "--stat"])
    run(["git", *AUTHOR, "commit", "-q", "-m", f"{a.message}\n\n{TRAILER}"])
    if a.push:
        run(["git", "-c", "push.negotiate=true", "push", "origin", "HEAD:main"])
    print("できました")
    return 0


if __name__ == "__main__":
    sys.exit(main())
