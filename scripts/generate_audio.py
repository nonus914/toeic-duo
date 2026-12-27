#!/usr/bin/env python3
"""Generate natural neural MP3 audio for all TOEIC Listening items (Parts 1-4).

Uses `edge-tts` exclusively with the 8 official neural voices covering the 4 TOEIC accents:
  - US: en-US-AndrewMultilingualNeural, en-US-EmmaMultilingualNeural
  - UK: en-GB-RyanNeural, en-GB-SoniaNeural
  - CA: en-CA-LiamNeural, en-CA-ClaraNeural
  - AU: en-AU-WilliamNeural, en-AU-NatashaNeural

Multi-speaker Part 3 dialogues are synthesized line-by-line with distinct voices per speaker
and concatenated with 400ms of silence between turns using `ffmpeg` CLI (no pydub needed).

Outputs MP3 files to `public/audio/<id>.mp3` and updates both `audio.audioUrl` and
`audio.mp3Url` to `/audio/<id>.mp3` inside every JSON file in `public/data/toeic/`.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

try:
    import edge_tts
except ImportError:
    edge_tts = None  # type: ignore[assignment]

# Strict canonical mapping for the 4 main TOEIC cast characters:
#   - claire-uk (female, UK) -> en-GB-SoniaNeural (fallback en-GB-LibbyNeural)
#   - maya-au   (female, AU) -> en-AU-NatashaNeural
#   - alex-us   (male,   US) -> en-US-AndrewNeural (fallback en-US-GuyNeural)
#   - liam-ca   (male,   CA) -> en-CA-LiamNeural
CANONICAL_ACCENT_VOICES: dict[str, str] = {
    "US": "en-US-AndrewNeural",
    "UK": "en-GB-SoniaNeural",
    "CA": "en-CA-LiamNeural",
    "AU": "en-AU-NatashaNeural",
}

CANONICAL_CHARACTER_VOICES: dict[str, tuple[str, str]] = {
    "alex-us": ("US", "en-US-AndrewNeural"),
    "kenji-us": ("US", "en-US-ChristopherNeural"),
    "claire-uk": ("UK", "en-GB-SoniaNeural"),
    "sofia-uk": ("UK", "en-GB-LibbyNeural"),
    "liam-ca": ("CA", "en-CA-LiamNeural"),
    "maya-au": ("AU", "en-AU-NatashaNeural"),
}

CANONICAL_SPEAKER_ACCENT: dict[str, str] = {
    "alex": "US",
    "kenji": "US",
    "claire": "UK",
    "sofia": "UK",
    "liam": "CA",
    "maya": "AU",
}

VOICE_BY_ACCENT_GENDER: dict[tuple[str, str], list[str]] = {
    ("US", "M"): ["en-US-AndrewNeural", "en-US-ChristopherNeural", "en-US-GuyNeural"],
    ("US", "F"): ["en-US-EmmaMultilingualNeural", "en-US-JennyNeural"],
    ("UK", "M"): ["en-GB-RyanNeural", "en-GB-ThomasNeural"],
    ("UK", "F"): ["en-GB-SoniaNeural", "en-GB-LibbyNeural"],
    ("CA", "M"): ["en-CA-LiamNeural"],
    ("CA", "F"): ["en-CA-ClaraNeural"],
    ("AU", "M"): ["en-AU-WilliamNeural"],
    ("AU", "F"): ["en-AU-NatashaNeural"],
}

FEMALE_NAMES: set[str] = {
    "claire", "maya", "elena", "priya", "nadia", "rachel", "grace", "zoe",
    "sofia", "hannah", "mei", "aria", "emma", "sarah", "laura", "anna",
    "maria", "lisa", "julia", "chloe", "emily", "olivia", "sophie", "woman",
    "speaker 2", "ms.", "mrs.", "dr. chen", "dr. patel",
}

MALE_NAMES: set[str] = {
    "alex", "liam", "kenji", "owen", "sam", "arjun", "ben", "marcus",
    "david", "tom", "carlos", "victor", "daniel", "james", "michael", "paul",
    "mark", "john", "ryan", "eric", "lucas", "marco", "man", "mr.",
}

NEURAL_VOICES: dict[str, list[str]] = {
    "US": ["en-US-AndrewNeural", "en-US-EmmaMultilingualNeural"],
    "UK": ["en-GB-SoniaNeural", "en-GB-RyanNeural"],
    "CA": ["en-CA-LiamNeural", "en-CA-ClaraNeural"],
    "AU": ["en-AU-NatashaNeural", "en-AU-WilliamNeural"],
}

VOICE_FALLBACKS: dict[str, list[str]] = {
    "en-US-AndrewNeural": ["en-US-ChristopherNeural", "en-US-GuyNeural"],
    "en-US-ChristopherNeural": ["en-US-AndrewNeural", "en-US-GuyNeural"],
    "en-US-AndrewMultilingualNeural": ["en-US-AndrewNeural", "en-US-GuyNeural"],
    "en-GB-SoniaNeural": ["en-GB-LibbyNeural"],
    "en-GB-LibbyNeural": ["en-GB-SoniaNeural"],
    "en-GB-RyanNeural": ["en-GB-ThomasNeural"],
    "en-CA-LiamNeural": ["en-US-GuyNeural"],
    "en-AU-NatashaNeural": ["en-GB-SoniaNeural", "en-GB-LibbyNeural"],
}

ACCENT_CYCLE: list[str] = ["US", "UK", "CA", "AU"]
ALL_VOICES: list[str] = [
    voice for accent in ACCENT_CYCLE for voice in NEURAL_VOICES[accent]
]
CHOICE_LABELS: tuple[str, ...] = ("A", "B", "C", "D")


def _clean_text(text: str) -> str:
    """Normalize whitespace and collapse excessive dots for clean neural TTS delivery."""
    cleaned = re.sub(r"\.{3,}", " ", text)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def _ensure_audio_dict(item: dict[str, Any]) -> dict[str, Any]:
    audio = item.get("audio")
    if not isinstance(audio, dict):
        audio = {}
        item["audio"] = audio
    return audio


def _infer_gender(name: str) -> str | None:
    low = name.strip().lower()
    if low in FEMALE_NAMES or low.startswith("ms ") or low.startswith("ms.") or low.startswith("mrs"):
        return "F"
    if low in MALE_NAMES or low.startswith("mr ") or low.startswith("mr."):
        return "M"
    first = low.split()[0] if low else ""
    if first in FEMALE_NAMES:
        return "F"
    if first in MALE_NAMES:
        return "M"
    return None


def _pick_accent_voice(
    accent: str | None,
    cursor: int,
    exclude: set[str] | None = None,
    speaker_name: str | None = None,
) -> str:
    """Pick a neural voice matching both accent and speaker gender when known."""
    norm_accent = (accent or "").upper()
    if speaker_name:
        canon_acc = CANONICAL_SPEAKER_ACCENT.get(speaker_name.strip().lower())
        if canon_acc:
            return CANONICAL_ACCENT_VOICES[canon_acc]

    if norm_accent not in NEURAL_VOICES:
        norm_accent = ACCENT_CYCLE[cursor % len(ACCENT_CYCLE)]

    excluded = exclude or set()
    gender = _infer_gender(speaker_name) if speaker_name else None
    if gender and (norm_accent, gender) in VOICE_BY_ACCENT_GENDER:
        g_pool = VOICE_BY_ACCENT_GENDER[(norm_accent, gender)]
        for candidate in g_pool:
            if candidate not in excluded:
                return candidate
        return g_pool[0]

    pool = NEURAL_VOICES[norm_accent]
    for offset in range(len(pool)):
        candidate = pool[(cursor + offset) % len(pool)]
        if candidate not in excluded:
            return candidate

    for offset in range(len(ALL_VOICES)):
        candidate = ALL_VOICES[(cursor + offset) % len(ALL_VOICES)]
        if candidate not in excluded:
            return candidate

    return pool[cursor % len(pool)]


def _generate_silence_mp3(duration_ms: int, out_path: Path) -> None:
    """Create a silent mono 24kHz MP3 segment of exact duration_ms using ffmpeg."""
    seconds = f"{duration_ms / 1000.0:.3f}"
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-f",
        "lavfi",
        "-i",
        "anullsrc=r=24000:cl=mono",
        "-t",
        seconds,
        "-c:a",
        "libmp3lame",
        "-b:a",
        "96k",
        str(out_path),
    ]
    subprocess.run(cmd, check=True)


def _concat_mp3_segments(segment_paths: list[Path], out_path: Path, tmp_dir: Path) -> None:
    """Concatenate MP3 segments into one normalized MP3 using ffmpeg concat demuxer."""
    list_file = tmp_dir / f"concat-{out_path.stem}.txt"
    lines: list[str] = []
    for seg in segment_paths:
        escaped = str(seg.resolve()).replace("\\", "/").replace("'", "'\\''")
        lines.append(f"file '{escaped}'")
    list_file.write_text("\n".join(lines) + "\n", encoding="utf-8")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        str(list_file),
        "-ar",
        "24000",
        "-ac",
        "1",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "96k",
        str(out_path),
    ]
    subprocess.run(cmd, check=True)


def _normalize_single_mp3(in_path: Path, out_path: Path) -> None:
    """Normalize a single edge-tts MP3 file into public/audio."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    shutil.move(str(in_path), str(out_path))


async def _tts_save(text: str, voice: str, out_path: Path, retries: int = 3) -> None:
    """Synthesize text to out_path via edge-tts with retry, backoff & voice fallback."""
    assert edge_tts is not None
    clean = _clean_text(text)
    if not clean:
        raise ValueError(f"Empty TTS text for {out_path.name}")

    candidate_voices = [voice] + VOICE_FALLBACKS.get(voice, [])

    last_err: Exception | None = None
    for idx, v in enumerate(candidate_voices):
        for attempt in range(1, (retries if idx == 0 else 2) + 1):
            try:
                out_path.parent.mkdir(parents=True, exist_ok=True)
                communicator = edge_tts.Communicate(clean, v)
                await communicator.save(str(out_path))
                if out_path.exists() and out_path.stat().st_size > 256:
                    return
                raise RuntimeError(f"Generated audio file too small: {out_path}")
            except Exception as exc:  # pragma: no cover - network retry path
                last_err = exc
                if attempt < retries:
                    await asyncio.sleep(0.8 * attempt)
    raise RuntimeError(f"edge-tts failed for {out_path.name} ({voice}): {last_err}") from last_err


def _extract_part1_segments(item: dict[str, Any], idx: int) -> tuple[list[tuple[str, str]], int]:
    """Return (segments, pause_ms) for a Part 1 photograph item."""
    accent = ACCENT_CYCLE[idx % len(ACCENT_CYCLE)]
    voice = _pick_accent_voice(accent, idx)
    choices = item.get("choices") or []
    segments: list[tuple[str, str]] = []
    for c_idx, choice_text in enumerate(choices[:4]):
        label = CHOICE_LABELS[c_idx]
        segments.append((f"{label}. {_clean_text(str(choice_text))}", voice))
    return segments, 500


def _extract_part2_segments(item: dict[str, Any], idx: int) -> tuple[list[tuple[str, str]], list[int]]:
    """Return (segments, pauses_after_each_ms) for a Part 2 question-response item."""
    q_accent = ACCENT_CYCLE[idx % len(ACCENT_CYCLE)]
    a_accent = ACCENT_CYCLE[(idx + 1) % len(ACCENT_CYCLE)]
    q_voice = _pick_accent_voice(q_accent, idx)
    a_voice = _pick_accent_voice(a_accent, idx + 1, exclude={q_voice})

    prompt = _clean_text(str(item.get("prompt") or ""))
    if not prompt:
        transcript = str((item.get("audio") or {}).get("transcript") or "")
        first_line = transcript.splitlines()[0] if transcript else ""
        prompt = _clean_text(first_line)

    choices = item.get("choices") or []
    segments: list[tuple[str, str]] = [(prompt, q_voice)]
    pauses: list[int] = [450]
    for c_idx, choice_text in enumerate(choices[:3]):
        label = CHOICE_LABELS[c_idx]
        segments.append((f"{label}. {_clean_text(str(choice_text))}", a_voice))
        pauses.append(400 if c_idx < 2 else 0)
    return segments, pauses


def _extract_part3_segments(group: dict[str, Any], idx: int) -> tuple[list[tuple[str, str]], int]:
    """Return (segments, pause_ms=400) for a multi-speaker Part 3 conversation."""
    audio = group.get("audio") or {}
    speakers_data = audio.get("speakers") or []

    parsed_lines: list[tuple[str, str | None, str]] = []
    if isinstance(speakers_data, list) and speakers_data:
        for line in speakers_data:
            if not isinstance(line, dict):
                continue
            name = str(line.get("name") or "Speaker").strip()
            accent = str(line.get("accent") or "").strip().upper() or None
            text = _clean_text(str(line.get("text") or ""))
            if text:
                parsed_lines.append((name, accent, text))

    if not parsed_lines:
        transcript = str(audio.get("transcript") or "")
        for raw_line in transcript.splitlines():
            m = re.match(r"^\s*([^:]{1,32}):\s*(.+)$", raw_line)
            if m:
                parsed_lines.append((m.group(1).strip(), None, _clean_text(m.group(2))))

    voice_by_speaker: dict[str, str] = {}
    used_voices: set[str] = set()
    segments: list[tuple[str, str]] = []
    speaker_counter = 0

    for name, accent, text in parsed_lines:
        if name not in voice_by_speaker:
            chosen = _pick_accent_voice(
                accent, idx + speaker_counter, exclude=used_voices, speaker_name=name
            )
            voice_by_speaker[name] = chosen
            used_voices.add(chosen)
            speaker_counter += 1
        segments.append((text, voice_by_speaker[name]))

    return segments, 400


def _extract_part4_text_and_voice(group: dict[str, Any], idx: int) -> tuple[str, str]:
    """Return (monologue_text, neural_voice) for a Part 4 short talk."""
    audio = group.get("audio") or {}
    speakers_data = audio.get("speakers") or []
    accent: str | None = None
    first_speaker: str | None = None
    text_parts: list[str] = []

    if isinstance(speakers_data, list) and speakers_data:
        for line in speakers_data:
            if not isinstance(line, dict):
                continue
            if not first_speaker and line.get("name"):
                first_speaker = str(line.get("name")).strip()
            if not accent and line.get("accent"):
                accent = str(line.get("accent")).strip().upper()
            part_text = _clean_text(str(line.get("text") or ""))
            if part_text:
                text_parts.append(part_text)

    if not text_parts:
        transcript = _clean_text(str(audio.get("transcript") or ""))
        if transcript:
            text_parts.append(transcript)

    voice = _pick_accent_voice(accent, idx, speaker_name=first_speaker)
    return " ".join(text_parts), voice


async def _synthesize_task(
    task: dict[str, Any],
    semaphore: asyncio.Semaphore,
    silence_cache: dict[int, Path],
    tmp_root: Path,
    force: bool,
) -> tuple[str, str, bool]:
    """Run one Listening synthesis task. Returns (item_id, status, audio_ready)."""
    item_id: str = task["id"]
    out_path: Path = task["out_path"]
    part: int = task["part"]
    idx: int = task["idx"]
    item: dict[str, Any] = task["item"]

    if not force and out_path.exists() and out_path.stat().st_size > 1024:
        return (item_id, "skipped", True)

    async with semaphore:
        task_tmp = tmp_root / item_id
        task_tmp.mkdir(parents=True, exist_ok=True)
        try:
            if part == 1:
                segments, pause_ms = _extract_part1_segments(item, idx)
                seg_files: list[Path] = []
                for s_idx, (text, voice) in enumerate(segments):
                    seg_path = task_tmp / f"seg-{s_idx}.mp3"
                    await _tts_save(text, voice, seg_path)
                    seg_files.append(seg_path)
                    if s_idx < len(segments) - 1:
                        seg_files.append(silence_cache[pause_ms])
                await asyncio.to_thread(_concat_mp3_segments, seg_files, out_path, task_tmp)

            elif part == 2:
                segments, pauses = _extract_part2_segments(item, idx)
                seg_files = []
                for s_idx, (text, voice) in enumerate(segments):
                    seg_path = task_tmp / f"seg-{s_idx}.mp3"
                    await _tts_save(text, voice, seg_path)
                    seg_files.append(seg_path)
                    pause_ms = pauses[s_idx] if s_idx < len(pauses) else 0
                    if pause_ms > 0 and s_idx < len(segments) - 1:
                        seg_files.append(silence_cache[pause_ms])
                await asyncio.to_thread(_concat_mp3_segments, seg_files, out_path, task_tmp)

            elif part == 3:
                segments, pause_ms = _extract_part3_segments(item, idx)
                if not segments:
                    return (item_id, "error: empty Part 3 dialogue", False)
                seg_files = []
                for s_idx, (text, voice) in enumerate(segments):
                    seg_path = task_tmp / f"seg-{s_idx}.mp3"
                    await _tts_save(text, voice, seg_path)
                    seg_files.append(seg_path)
                    if s_idx < len(segments) - 1:
                        seg_files.append(silence_cache[pause_ms])
                await asyncio.to_thread(_concat_mp3_segments, seg_files, out_path, task_tmp)

            elif part == 4:
                monologue, voice = _extract_part4_text_and_voice(item, idx)
                if not monologue:
                    return (item_id, "error: empty Part 4 talk", False)
                raw_path = task_tmp / "talk.mp3"
                await _tts_save(monologue, voice, raw_path)
                await asyncio.to_thread(_normalize_single_mp3, raw_path, out_path)

            elif part == 0:
                text = _clean_text(str(task.get("text") or ""))
                char_id = str(item.get("characterId") or item.get("speakerId") or "").strip().lower()
                speaker_name = str(item.get("speaker") or "").strip() or None
                accent = str(task.get("accent") or "").upper() or None
                if char_id in CANONICAL_CHARACTER_VOICES:
                    accent, voice = CANONICAL_CHARACTER_VOICES[char_id]
                else:
                    if speaker_name and speaker_name.lower() in CANONICAL_SPEAKER_ACCENT:
                        accent = CANONICAL_SPEAKER_ACCENT[speaker_name.lower()]
                    voice = CANONICAL_ACCENT_VOICES.get(accent or "US", "en-US-AndrewNeural")
                if not text:
                    return (item_id, "error: empty interactive text", False)
                item["accent"] = accent or item.get("accent") or "US"
                item["voice"] = voice
                raw_path = task_tmp / "interactive.mp3"
                await _tts_save(text, voice, raw_path)
                await asyncio.to_thread(_normalize_single_mp3, raw_path, out_path)

            else:
                return (item_id, f"skipped: unsupported part {part}", False)

            return (item_id, "generated", out_path.exists() and out_path.stat().st_size > 256)
        except Exception as exc:
            return (item_id, f"error: {exc}", False)
        finally:
            shutil.rmtree(task_tmp, ignore_errors=True)


def _collect_tasks(
    data_dirs: list[Path],
    audio_dir: Path,
) -> tuple[list[tuple[Path, dict[str, Any]]], list[dict[str, Any]]]:
    """Load all TOEIC, Exam, and Interactive JSON files and collect Listening tasks."""
    loaded_files: list[tuple[Path, dict[str, Any]]] = []
    tasks: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    counters: dict[int, int] = {0: 0, 1: 0, 2: 0, 3: 0, 4: 0}

    def add_listening_container(container: dict[str, Any], file_name: str) -> None:
        for q in container.get("questions") or []:
            if not isinstance(q, dict):
                continue
            part = q.get("part")
            q_id = q.get("id")
            if part in (1, 2) and isinstance(q_id, str) and q_id not in seen_ids:
                seen_ids.add(q_id)
                tasks.append(
                    {
                        "id": q_id,
                        "part": part,
                        "idx": counters[part],
                        "item": q,
                        "out_path": audio_dir / f"{q_id}.mp3",
                        "public_url": f"/audio/{q_id}.mp3",
                        "file_name": file_name,
                    }
                )
                counters[part] += 1

        for g in container.get("groups") or []:
            if not isinstance(g, dict):
                continue
            part = g.get("part")
            g_id = g.get("groupId")
            if part in (3, 4) and isinstance(g_id, str) and g_id not in seen_ids:
                seen_ids.add(g_id)
                tasks.append(
                    {
                        "id": g_id,
                        "part": part,
                        "idx": counters[part],
                        "item": g,
                        "out_path": audio_dir / f"{g_id}.mp3",
                        "public_url": f"/audio/{g_id}.mp3",
                        "file_name": file_name,
                    }
                )
                counters[part] += 1

    for data_dir in data_dirs:
        if not data_dir.exists():
            continue
        for json_path in sorted(data_dir.glob("*.json")):
            if json_path.name in ("path-units.json", "unit-0-foundations.json"):
                continue
            payload = json.loads(json_path.read_text(encoding="utf-8"))
            if not isinstance(payload, dict):
                continue
            loaded_files.append((json_path, payload))

            add_listening_container(payload, json_path.name)

            if isinstance(payload.get("listening"), dict):
                add_listening_container(payload["listening"], json_path.name)

            for ex in payload.get("exercises") or []:
                if not isinstance(ex, dict):
                    continue
                ex_id = ex.get("id")
                ex_type = ex.get("exerciseType")
                if not isinstance(ex_id, str) or ex_id in seen_ids:
                    continue
                text = ""
                if ex_type == "tap-what-you-hear":
                    text = str(ex.get("sentence") or "").strip()
                elif ex_type == "complete-conversation":
                    text = str(ex.get("incomingText") or "").strip()
                elif ex_type == "translate-sentence" and ex.get("direction") == "en-to-fr":
                    text = str(ex.get("sourceSentence") or "").strip()
                elif ex_type == "tap-to-speak":
                    text = str(ex.get("sentence") or "").strip()
                elif ex_type == "visual-match":
                    text = str(ex.get("targetWord") or "").strip()
                if text:
                    seen_ids.add(ex_id)
                    tasks.append(
                        {
                            "id": ex_id,
                            "part": 0,
                            "idx": counters[0],
                            "item": ex,
                            "text": text,
                            "accent": ex.get("accent") or ACCENT_CYCLE[counters[0] % 4],
                            "out_path": audio_dir / "interactive" / f"{ex_id}.mp3",
                            "public_url": f"/audio/interactive/{ex_id}.mp3",
                            "file_name": json_path.name,
                        }
                    )
                    counters[0] += 1

            for story in payload.get("stories") or []:
                if not isinstance(story, dict):
                    continue
                for line in story.get("lines") or []:
                    if not isinstance(line, dict):
                        continue
                    l_id = line.get("id")
                    l_text = str(line.get("text") or "").strip()
                    if not isinstance(l_id, str) or not l_text or l_id in seen_ids:
                        continue
                    seen_ids.add(l_id)
                    tasks.append(
                        {
                            "id": l_id,
                            "part": 0,
                            "idx": counters[0],
                            "item": line,
                            "text": l_text,
                            "accent": line.get("accent") or "US",
                            "out_path": audio_dir / "stories" / f"{l_id}.mp3",
                            "public_url": f"/audio/stories/{l_id}.mp3",
                            "file_name": json_path.name,
                        }
                    )
                    counters[0] += 1

    return loaded_files, tasks


async def _run_async(args: argparse.Namespace) -> int:
    if edge_tts is None:
        print(
            "ERROR: edge-tts is not installed. Run: py -m pip install edge-tts",
            file=sys.stderr,
        )
        return 1

    if shutil.which("ffmpeg") is None:
        print(
            "ERROR: ffmpeg not found on PATH. Install ffmpeg before running generate_audio.py.",
            file=sys.stderr,
        )
        return 1

    if args.data_dir:
        data_dirs = [Path(args.data_dir)]
    else:
        data_dirs = [
            Path("public/data/toeic"),
            Path("public/data/exams"),
            Path("public/data/interactive"),
            Path("public/data/stories"),
        ]
    audio_dir = Path(args.audio_dir)
    if not any(d.exists() for d in data_dirs):
        print(f"ERROR: No data directories found: {data_dirs}", file=sys.stderr)
        return 1

    audio_dir.mkdir(parents=True, exist_ok=True)
    (audio_dir / "interactive").mkdir(parents=True, exist_ok=True)
    (audio_dir / "stories").mkdir(parents=True, exist_ok=True)
    loaded_files, tasks = _collect_tasks(data_dirs, audio_dir)

    print(f"Found {len(tasks)} audio items across {len(loaded_files)} JSON file(s).")
    if not tasks:
        return 0

    by_part = {p: sum(1 for t in tasks if t["part"] == p) for p in (0, 1, 2, 3, 4)}
    print(
        f"Breakdown: Interactive={by_part[0]}, P1={by_part[1]}, P2={by_part[2]}, "
        f"P3={by_part[3]} dialogues, P4={by_part[4]} talks"
    )

    if getattr(args, "dry_run", False):
        existing_cnt = sum(
            1 for t in tasks if Path(t["out_path"]).exists() and Path(t["out_path"]).stat().st_size > 1000
        )
        print(f"DRY RUN: {existing_cnt} already exist (will skip), {len(tasks) - existing_cnt} to generate.")
        return 0

    with tempfile.TemporaryDirectory(prefix="toeic_audio_") as tmp_str:
        tmp_root = Path(tmp_str)
        silence_cache: dict[int, Path] = {}
        for ms in (400, 450, 500):
            s_path = tmp_root / f"silence-{ms}ms.mp3"
            _generate_silence_mp3(ms, s_path)
            silence_cache[ms] = s_path

        semaphore = asyncio.Semaphore(max(1, args.concurrency))
        coros = [
            _synthesize_task(task, semaphore, silence_cache, tmp_root, args.force)
            for task in tasks
        ]
        results = await asyncio.gather(*coros)

    generated = 0
    skipped = 0
    errors: list[tuple[str, str]] = []
    ready_urls: dict[str, str] = {}

    for task, (item_id, status, audio_ready) in zip(tasks, results):
        if status == "generated":
            generated += 1
        elif status == "skipped":
            skipped += 1
        else:
            errors.append((item_id, status))

        if audio_ready:
            ready_urls[item_id] = task["public_url"]
            if task["part"] == 0:
                task["item"]["audioUrl"] = task["public_url"]
            else:
                audio_dict = _ensure_audio_dict(task["item"])
                audio_dict["audioUrl"] = task["public_url"]
                audio_dict["mp3Url"] = task["public_url"]

    # Write updated JSON files back to disk
    for json_path, payload in loaded_files:
        changed = False
        for q in payload.get("questions") or []:
            if isinstance(q, dict) and q.get("id") in ready_urls:
                changed = True
        for g in payload.get("groups") or []:
            if isinstance(g, dict) and g.get("groupId") in ready_urls:
                changed = True
        if isinstance(payload.get("listening"), dict):
            for q in payload["listening"].get("questions") or []:
                if isinstance(q, dict) and q.get("id") in ready_urls:
                    changed = True
            for g in payload["listening"].get("groups") or []:
                if isinstance(g, dict) and g.get("groupId") in ready_urls:
                    changed = True
        for ex in payload.get("exercises") or []:
            if isinstance(ex, dict) and ex.get("id") in ready_urls:
                changed = True
        if changed:
            json_path.write_text(
                json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )
            print(f"Updated JSON: {json_path}")

    print(
        f"\nAudio synthesis summary: generated={generated}, skipped={skipped}, errors={len(errors)}, total_ready={len(ready_urls)}/{len(tasks)}"
    )
    if errors:
        print("Errors:", file=sys.stderr)
        for item_id, msg in errors:
            print(f"  - {item_id}: {msg}", file=sys.stderr)
        return 1
    return 0


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Generate neural MP3 audio for TOEIC Listening (Parts 1-4) using edge-tts."
    )
    parser.add_argument(
        "--data-dir",
        default=None,
        help="Optional single directory to scan (default: toeic, exams, interactive).",
    )
    parser.add_argument(
        "--audio-dir",
        default="public/audio",
        help="Output directory for generated MP3 files (default: public/audio).",
    )
    parser.add_argument(
        "--concurrency",
        type=int,
        default=5,
        help="Maximum concurrent edge-tts syntheses (default: 5).",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Regenerate MP3 files even if they already exist.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Report how many MP3 files exist vs would be generated without calling edge-tts.",
    )
    return parser.parse_args()


def main() -> int:
    os.environ.setdefault("PYTHONUTF8", "1")
    args = parse_args()
    return asyncio.run(_run_async(args))


if __name__ == "__main__":
    raise SystemExit(main())
