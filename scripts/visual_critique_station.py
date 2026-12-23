"""Webapp Testing Visual Critique Agent for StationShort inside Remotion Studio.
Launched via:
  python skills/anthropics-skills/skills/webapp-testing/scripts/with_server.py --server "npx remotion studio --port 3000" --port 3000 --timeout 60 -- python scripts/visual_critique_station.py
"""
import os
import sys
from playwright.sync_api import sync_playwright

OUT_DIR = os.path.abspath("out/station/critique")
os.makedirs(OUT_DIR, exist_ok=True)
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"

def main():
    console_errors = []
    page_errors = []
    with sync_playwright() as p:
        launch_opts = {"headless": True, "args": ["--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist"]}
        if os.path.exists(CHROME):
            launch_opts["executable_path"] = CHROME
        browser = p.chromium.launch(**launch_opts)
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: page_errors.append(str(err)))

        # Open StationShort directly in Remotion Studio
        page.goto("http://localhost:3000/StationShort", wait_until="networkidle", timeout=60000)
        page.wait_for_timeout(3500)

        title = page.title()
        canvases = page.locator("canvas").count()
        audio_els = page.locator("audio").count()
        shot_info = page.evaluate("""() => {
            const cvs = [...document.querySelectorAll('canvas')];
            return {
                canvasCount: cvs.length,
                sizes: cvs.map(c => ({w: c.width, h: c.height, rect: c.getBoundingClientRect()})),
                bodyLen: document.body.innerText.length
            };
        }""")
        page.screenshot(path=os.path.join(OUT_DIR, "studio_f0.png"), full_page=False)

        # Jump via URL query / Studio controls to key beat frames (fruit closeup, dusk nametag, cabin dawn)
        for f in [210, 920, 1235]:
            page.goto(f"http://localhost:3000/StationShort?frame={f}", wait_until="networkidle", timeout=45000)
            page.wait_for_timeout(3000)
            page.screenshot(path=os.path.join(OUT_DIR, f"studio_f{f}.png"), full_page=False)

        browser.close()

    print(f"Studio title: {title}")
    print(f"Canvases: {canvases}, Audio elements: {audio_els}, Info: {shot_info}")
    print(f"Console errors ({len(console_errors)}):", console_errors[:5])
    print(f"Page errors ({len(page_errors)}):", page_errors[:5])
    if page_errors:
        sys.exit(1)

if __name__ == "__main__":
    main()
