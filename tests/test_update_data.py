"""tools/update_data.py の確かめ（リポジトリの写しで動かす。本物にはコミットしない）"""
import os, shutil, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STUB = '''import json, os, shutil
def build(xlsx, kana, vocab, notes, out):
    os.makedirs(out, exist_ok=True)
    d = json.load(open(os.path.join(os.environ["DATA_DIR"], "zukan.json"), encoding="utf-8"))
    if os.environ.get("CHANGE"):
        d["jp_only"]["测"] = {"on": [], "kun": [], "strokes": 9, "kind": "テスト"}
    json.dump(d, open(os.path.join(out, "zukan.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    return {}
'''


def setup(tmp):
    repo = os.path.join(tmp, "repo")
    shutil.copytree(ROOT, repo, ignore=shutil.ignore_patterns("node_modules", "__pycache__", ".pytest_cache"))
    g = ["git", "-c", "user.name=t", "-c", "user.email=t@t"]
    subprocess.run(g + ["add", "-A"], cwd=repo, check=True)
    subprocess.run(g + ["commit", "-qm", "base", "--allow-empty"], cwd=repo, check=True)
    src = os.path.join(tmp, "src")
    os.makedirs(os.path.join(src, "スクリプト")); os.makedirs(os.path.join(src, "元データ"))
    open(os.path.join(src, "スクリプト", "build_zukan_json.py"), "w").write(STUB)
    kana = os.path.join(tmp, "kana.tsv"); open(kana, "w").write("pinyin\tkatakana\n")
    for f in ("vocab.json", "notes.json"):
        open(os.path.join(tmp, f), "w").write("{}")
    return repo, src, kana


def go(repo, src, kana, change):
    env = dict(os.environ, DATA_DIR=os.path.join(repo, "data"), CHANGE="1" if change else "")
    tmp = os.path.dirname(kana)
    return subprocess.run([sys.executable, "tools/update_data.py", "--src", src, "--kana", kana, "--skip-tests",
                           "--vocab", os.path.join(tmp, "vocab.json"), "--notes", os.path.join(tmp, "notes.json"),
                           "--message", "テスト"], cwd=repo, env=env, capture_output=True, text=True)


def test_no_change_no_commit(tmp_path):
    repo, src, kana = setup(str(tmp_path))
    r = go(repo, src, kana, False)
    assert r.returncode == 0, r.stderr
    assert "変更なし" in r.stdout


def test_change_commits_as_ueno(tmp_path):
    repo, src, kana = setup(str(tmp_path))
    r = go(repo, src, kana, True)
    assert r.returncode == 0, r.stderr
    log = subprocess.run(["git", "log", "-1", "--format=%an%n%B"], cwd=repo, capture_output=True, text=True).stdout
    assert log.startswith("上野振宇") and "Co-authored-by: Claude <noreply@anthropic.com>" in log
    assert "测" in open(os.path.join(repo, "dist", "nicchu-kanji-zukan_1ファイル版.html"), encoding="utf-8").read()
