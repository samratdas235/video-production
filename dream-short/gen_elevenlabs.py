"""Optional ElevenLabs TTS drop-in for Unfinished Dream.
Run with ELEVENLABS_API_KEY set in your environment to synthesize an ElevenLabs voiceover MP3:
    ELEVENLABS_API_KEY=... python3 dream-short/gen_elevenlabs.py [voice_id]
Default voice_id uses ElevenLabs' warm calm male narrator voice ("Brian" / override with arg).
"""
import json
import os
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "dream-short" / "voice" / "elevenlabs_voice.mp3"
OUT.parent.mkdir(parents=True, exist_ok=True)

API_KEY = os.environ.get("ELEVENLABS_API_KEY")
if not API_KEY:
    raise SystemExit("Missing ELEVENLABS_API_KEY environment variable.")

VOICE_ID = sys.argv[1] if len(sys.argv) > 1 else "nPczCjzI2devNBz1zQrb"  # Brian (deep, calm, warm)

TEXT = (
    "I think I found you... in a place I had never been. "
    "Perhaps, we were always there... in some unfinished dream. "
    "And if tomorrow forgets us, I hope the stars remember... "
    "we happened. "
    "And for a little while... the universe felt like home."
)

req = urllib.request.Request(
    f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}",
    data=json.dumps({
        "text": TEXT,
        "model_id": "eleven_multilingual_v2",
        "voice_settings": {
            "stability": 0.42,
            "similarity_boost": 0.78,
            "style": 0.55,
            "use_speaker_boost": True,
        },
    }).encode("utf-8"),
    headers={
        "xi-api-key": API_KEY,
        "Content-Type": "application/json",
        "Accept": "audio/mpeg",
    },
    method="POST",
)

with urllib.request.urlopen(req, timeout=60) as resp:
    OUT.write_bytes(resp.read())

print(f"Saved ElevenLabs voiceover -> {OUT} ({OUT.stat().st_size} bytes)")
