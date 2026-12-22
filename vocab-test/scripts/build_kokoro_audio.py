"""Build compact multi-host Kokoro-82M static MP3 test packs for VocabTest."""

from __future__ import annotations

import hashlib
import html
import json
import pathlib
import re
import subprocess
import tempfile
import time

import imageio_ffmpeg
import soundfile as sf
from kokoro_onnx import Kokoro

APP_DIR = pathlib.Path(__file__).resolve().parents[1]
DATA_DIR = APP_DIR / "data"
PACKS_DIR = APP_DIR / "audio" / "packs"
MODEL_DIR = pathlib.Path(r"F:\antigravity\tools\kokoro-tts\models")

PACK_SPECS = [
    {
        "id": "kokoro-warm",
        "voice": "af_heart",
        "lang": "en-us",
        "speed": 0.96,
        "labelZh": "Kokoro · 温暖女主播 (Heart)",
        "labelEn": "Kokoro · Warm Host (Heart)",
    },
    {
        "id": "kokoro-uk",
        "voice": "bf_emma",
        "lang": "en-gb",
        "speed": 0.96,
        "labelZh": "Kokoro · 英伦知性主播 (Emma)",
        "labelEn": "Kokoro · Crisp UK Host (Emma)",
    },
    {
        "id": "kokoro-bright",
        "voice": "af_sky",
        "lang": "en-us",
        "speed": 0.98,
        "labelZh": "Kokoro · 元气轻快女声 (Sky)",
        "labelEn": "Kokoro · Bright Youth (Sky)",
    },
    {
        "id": "kokoro-bella",
        "voice": "af_bella",
        "lang": "en-us",
        "speed": 0.98,
        "labelZh": "Kokoro · 清亮女声 (Bella)",
        "labelEn": "Kokoro · Clear Female (Bella)",
    },
]

TEST_SUBSET_WORDS = {
    # Neuro & Dreaming showcase (entities + acronyms + clinical terms)
    "Episodic Memory",
    "Feedback Loop",
    "Glutamatergic",
    "dlPFC",
    "vmPFC",
    "PGO Waves",
    "REM Sleep",
    "Acetylcholine",
    # Claude supplemented verbs
    "gitify",
    "mosey",
    "skedaddle",
    "recombobulate",
    # LaTeX & Greek edge cases
    "alpha",
    "gamma",
    "xi",
    "universal quantifier",
    # Astronomy & Regions showcase
    "Andromeda",
    "Betelgeuse",
    "Paraguay",
}

TERM_SPEECH_ALIASES = {
    "xi": "sigh",
    "capital xi": "capital sigh",
    "varphi": "phi",
    "varepsilon": "epsilon",
    "dlpfc": "D L P F C",
    "vmpfc": "V M P F C",
    "pgo waves": "P G O waves",
    "rem sleep": "R E M sleep",
    "gabaergic": "gamma-aminobutyric acid-ergic",
}


def canonical_key(raw: str) -> str:
    txt = str(raw or "")
    for _ in range(2):
        if "&" not in txt:
            break
        txt = html.unescape(txt)
    txt = re.sub(r"[\u00a0\u2009\u202f]", " ", txt)
    txt = re.sub(r"\*$", "", txt)
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt


def key_hash(raw: str) -> str:
    return hashlib.sha1(canonical_key(raw).encode("utf-8")).hexdigest()[:12]


def normalize_for_kokoro(raw: str, is_headword: bool = False) -> str:
    txt = canonical_key(raw)
    if is_headword:
        alias = TERM_SPEECH_ALIASES.get(txt.lower())
        if alias:
            return alias

    txt = re.sub(r"<\s*(\d)", r" less than \1", txt)
    txt = re.sub(r">\s*(\d)", r" greater than \1", txt)
    txt = re.sub(r"≤\s*(\d)", r" less than or equal to \1", txt)
    txt = re.sub(r"≥\s*(\d)", r" greater than or equal to \1", txt)
    txt = re.sub(r"(\d)\s*°", r"\1 degrees", txt)
    txt = (
        txt.replace("β-", "beta ")
        .replace("β", " beta ")
        .replace("α-", "alpha ")
        .replace("α", " alpha ")
        .replace("γ", " gamma ")
        .replace("≡", " identical to ")
    )
    txt = re.sub(r"\bdlPFC\b", "D L P F C", txt)
    txt = re.sub(r"\bvmPFC\b", "V M P F C", txt)
    txt = re.sub(r"\bPGO\b", "P G O", txt)
    txt = re.sub(r"\bxi\b", "sigh", txt, flags=re.IGNORECASE)
    txt = re.sub(r"\bvarphi\b", "phi", txt, flags=re.IGNORECASE)
    txt = re.sub(r"\bvarepsilon\b", "epsilon", txt, flags=re.IGNORECASE)
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt


def collect_test_items() -> list[tuple[str, bool]]:
    deck_files = [
        "astronomy_deck.json",
        "claude_deck.json",
        "lunar_deck.json",
        "regions_deck.json",
        "neuro_deck.json",
        "latex_deck.json",
    ]
    cards = []
    for name in deck_files:
        p = DATA_DIR / name
        if p.exists():
            cards.extend(json.loads(p.read_text(encoding="utf-8")))
    lex = json.loads((DATA_DIR / "lexicon_enriched.json").read_text(encoding="utf-8"))

    by_hash: dict[str, tuple[str, bool]] = {}
    matched_words = set()
    for card in cards:
        w = card.get("word", "")
        if w not in TEST_SUBSET_WORDS:
            continue
        matched_words.add(w)
        hw = canonical_key(w)
        if hw:
            by_hash.setdefault(key_hash(hw), (hw, True))
        exs = ((lex.get(w) or {}).get("examples") or [])[:1]
        for ex in exs:
            en = canonical_key(ex.get("en", ""))
            if en:
                by_hash.setdefault(key_hash(en), (en, False))

    missing = sorted(TEST_SUBSET_WORDS - matched_words)
    if missing:
        print("Warning: unmatched subset words:", missing)
    return [(k, v[0], v[1]) for k, v in by_hash.items()]


def main() -> None:
    items = collect_test_items()
    print(f"Collected {len(items)} unique audio clips across {len(TEST_SUBSET_WORDS)} test words.")

    kokoro = Kokoro(
        str(MODEL_DIR / "kokoro-v1.0.int8.onnx"),
        str(MODEL_DIR / "voices-v1.0.bin"),
    )
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    manifest = {"packs": {p["id"]: {k: v for k, v in p.items() if k != "id"} for p in PACK_SPECS}, "hashes": {}}

    t_start = time.perf_counter()
    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp_wav = pathlib.Path(tmp_dir) / "clip.wav"
        for spec in PACK_SPECS:
            pack_id = spec["id"]
            out_dir = PACKS_DIR / pack_id
            out_dir.mkdir(parents=True, exist_ok=True)
            built = 0
            skipped = 0
            hashes = []
            for h, canon_txt, is_hw in items:
                out_mp3 = out_dir / f"{h}.mp3"
                hashes.append(h)
                if out_mp3.exists() and out_mp3.stat().st_size > 200:
                    skipped += 1
                    continue
                spoken = normalize_for_kokoro(canon_txt, is_headword=is_hw)
                samples, sr = kokoro.create(
                    spoken,
                    voice=spec["voice"],
                    speed=spec["speed"],
                    lang=spec["lang"],
                )
                sf.write(tmp_wav, samples, sr)
                subprocess.run(
                    [
                        ffmpeg_exe,
                        "-y",
                        "-i",
                        str(tmp_wav),
                        "-c:a",
                        "libmp3lame",
                        "-b:a",
                        "48k",
                        "-ac",
                        "1",
                        str(out_mp3),
                    ],
                    check=True,
                    capture_output=True,
                )
                built += 1
                if built % 5 == 0:
                    elapsed = time.perf_counter() - t_start
                    print(f"[{pack_id}] synthesized {built} (skipped {skipped}), elapsed {elapsed:.1f}s", flush=True)
            manifest["hashes"][pack_id] = sorted(hashes)
            print(f"[{pack_id}] done: built={built}, cached={skipped}, total={len(hashes)}", flush=True)

    (DATA_DIR / "kokoro_manifest.js").write_text(
        "// Auto-generated by scripts/build_kokoro_audio.py\n"
        f"export const KOKORO_MANIFEST = {json.dumps(manifest, ensure_ascii=False)};\n",
        encoding="utf-8",
    )
    total_kb = sum(p.stat().st_size for p in PACKS_DIR.rglob("*.mp3")) // 1024
    print(f"Kokoro packs complete! Total size across packs: {total_kb} KB")


if __name__ == "__main__":
    main()
