"""Films the guided-tour video of Essentials-Sentinel: screens of the real app, a spoken script and captions.

Run:    python tools/make_tour_video.py VOICE.onnx [--stills]
Needs:  ffmpeg, pip install playwright piper-tts, and a Piper voice (the tour uses en-gb-alan-low).
Output: media/essentials-sentinel-tour.mp4 and its cover picture. --stills only takes the pictures, for checking.
Run it again after changing the screens, so that the video always matches the app.
"""
import functools, html, http.server, pathlib, subprocess, sys, threading, wave
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORK = pathlib.Path("/tmp/essentials-tour"); WORK.mkdir(exist_ok=True)
VOICE, STILLS = sys.argv[1], "--stills" in sys.argv
LINK = "github.com/Muthuuk/Essentials-Sentinel"
W, H, BAR = 1280, 720, 104  # filmed at 1.5x, which gives 1920 x 1080

# Each shot: (step number, heading, words spoken and shown, part of the page to show, part to outline in red)
# A step number of None is a title card. "do" steps are carried out before the picture is taken.
SHOTS = [
    dict(card=("Essentials-Sentinel", "Check the Cyber Essentials basics in plain words before you apply"), say="Welcome to Essentials-Sentinel, a plain-language self-check for small organisations."),
    dict(step=1, head="Before you start", say="Cyber Essentials is the U.K. government-backed certificate for basic cyber security. This unofficial self-check shows where you stand before you apply."),
    dict(step=1, head="Before you start", say="Read the notice, tick the box, and press Continue. Your answers stay in your browser.", do=[("check", "#consentOk")], box="#consentGo"),
    dict(step=2, head="What you have", say="First, tick what your organisation has. Computers, phones, home workers, cloud services, and a router. This decides which statements apply.", do=[("click", "#consentGo"), ("check", "#scope_mobiles"), ("check", "#scope_home"), ("check", "#scope_router")], top="#panel h3", box="#panel label.scope"),
    dict(step=3, head="Self-check", say="Next, answer each statement under the five controls. Say yes only if it is true for every device and every person.", do=[("click", "#btnToCheck"), ("check", "#q_f1_yes"), ("check", "#q_f2_yes"), ("check", "#q_f3_unsure")], top="#panel", box="#box_f1"),
    dict(step=3, head="Self-check", say="Three statements are marked as an automatic fail. Two are about installing updates within fourteen days. One is about two-step sign-in for cloud services.", top="#box_u1", box="#box_u2, #box_u3"),
    dict(step=4, head="Result", say="This made-up firm has seventeen of twenty-four in place. But two-step sign-in is missing on a cloud service, so a fixed rule gives the result, not ready yet.", do=[("click", ".tile[data-id=scope]"), ("click", "#btnExample")], top="#panel", box="#panel .result >> nth=0"),
    dict(step=4, head="Result", say="The chart shows how much is in place for each of the five controls.", top="#panel figure.chart"),
    dict(step=5, head="Action plan", say="Every gap becomes an action. Automatic fails come first, and each line says what to do, and why.", do=[("click", ".tile[data-id=plan]")], top="#panel"),
    dict(step=6, head="Other frameworks", say="Working with customers abroad? This screen shows where each control sits in other frameworks, such as the U.S. NIST framework, I.S.O. twenty-seven thousand and one, and the E.U. rules.", do=[("click", ".tile[data-id=frameworks]")], top="#panel", box="#frameworkTable"),
    dict(step=6, head="Other frameworks", say="It also shows what those frameworks add. Cyber Essentials is mainly about protection. The others also ask you to detect, respond, and recover.", top="#panel .card >> nth=1"),
    dict(step=7, head="Quick tools", say="Two quick tools. One works out the fourteen day date for an update. The other checks a password rule, and never asks for a password.", do=[("click", ".tile[data-id=tools]"), ("fill", "#es_released", "2026-12-15"), ("fill", "#es_length", "12")], top="#panel"),
    dict(step=8, head="Limits", say="Remember, this is not a certificate. Only a Certification Body can assess you. When the gaps are closed, you are ready to apply.", do=[("click", ".tile[data-id=about]")], top="#panel"),
    dict(card=("Thank you", "Try Essentials-Sentinel for your own organisation, and share your feedback"), say="Thank you for watching. Please try it for your own organisation, and share your feedback."),
]
STEPS = max(s.get("step", 0) for s in SHOTS)
FONT = "font-family:'Liberation Sans',Arial,sans-serif"


def card_html(title, sub):
    return f"""<body style="margin:0;height:{H}px;background:#1B2E4B;color:#fff;{FONT};text-align:center;box-sizing:border-box;border-bottom:8px solid #EA580C;position:relative">
    <div style="position:absolute;top:220px;width:100%"><div style="font-size:62px;font-weight:700">{title}</div><div style="font-size:30px;color:#DCE4EE;margin:26px auto;max-width:860px;line-height:1.4;text-wrap:balance">{sub}</div></div>
    <div style="position:absolute;bottom:100px;width:100%;font-size:21px;color:#B8C5D6">{LINK} &nbsp;·&nbsp; Research prototype</div></body>"""


def bar_html(s):
    return f"""<body style="margin:0;height:{BAR}px;background:#1B2E4B;color:#fff;{FONT};display:flex;align-items:center;gap:24px;padding:0 24px;box-sizing:border-box">
    <div style="flex:none;width:215px"><span style="background:#EA580C;border-radius:16px;padding:4px 13px;font-weight:700;font-size:16px">Step {s['step']} of {STEPS}</span><div style="font-size:17px;font-weight:700;margin-top:9px">{s['head']}</div></div>
    <div style="font-size:25px;line-height:1.32">{html.escape(s['say'])}</div></body>"""


def run(*cmd):
    subprocess.run(cmd, check=True)


def take_pictures():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        app = b.new_page(viewport={"width": W, "height": H - BAR}, device_scale_factor=1.5, locale="en-GB")
        extra = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=1.5)
        app.route("https://**", lambda r: r.abort())
        app.goto(f"http://127.0.0.1:{server.server_port}/")
        # Hide the video player itself, and stop movement so that every picture is sharp.
        app.add_style_tag(content=".tour-video{display:none!important}*{animation-play-state:paused!important;transition:none!important}html{scroll-behavior:auto!important}")
        app.evaluate("window.scrollTo=(o)=>{}")
        for i, s in enumerate(SHOTS):
            out = WORK / f"{i:02d}.png"
            if "card" in s:
                extra.set_viewport_size({"width": W, "height": H}); extra.set_content(card_html(*s["card"])); extra.screenshot(path=out)
                continue
            for act, sel, *v in s.get("do", []):
                {"check": app.check, "click": lambda x: app.locator(x).first.click(), "event": lambda x: app.dispatch_event(x, "change")}[act](sel) if act in ("check", "click", "event") else app.select_option(sel, v[0]) if act == "select" else app.fill(sel, v[0])
            app.mouse.move(2, 2)  # so that no pop-up from the last click is left in the picture
            app.evaluate("""([top, bottom]) => { const Q = (s) => { const [c, n] = s.split(' >> nth='); return document.querySelectorAll(c)[+n || 0]; }; document.activeElement && document.activeElement.blur(); const d = document.scrollingElement;
              d.scrollTop = top ? Q(top).getBoundingClientRect().top + d.scrollTop - 14 : 0;
              if (bottom) d.scrollTop = Q(bottom).getBoundingClientRect().bottom + d.scrollTop - innerHeight + 60; }""", [s.get("top"), s.get("bottom")])
            app.evaluate("""(sel) => { document.querySelectorAll('.tourbox').forEach((x) => x.remove()); if (!sel) return;
              const [c, n] = sel.split(' >> nth='); const r = (n === undefined ? [...document.querySelectorAll(c)] : [document.querySelectorAll(c)[+n]]).map((e) => e.getBoundingClientRect()), l = Math.min(...r.map((x) => x.left)), t = Math.min(...r.map((x) => x.top)), R = Math.max(...r.map((x) => x.right)), B = Math.max(...r.map((x) => x.bottom));
              const d = document.createElement('div'); d.className = 'tourbox'; d.style.cssText = `position:fixed;z-index:99;left:${l - 6}px;top:${t - 6}px;width:${R - l + 12}px;height:${B - t + 12}px;border:4px solid #DC2626;border-radius:10px;box-sizing:border-box;pointer-events:none`; document.body.append(d);
              if (t < 0 || B > innerHeight) console.warn('box is partly off the picture: ' + sel); }""", s.get("box"))
            app.screenshot(path=WORK / "app.png")
            extra.set_viewport_size({"width": W, "height": BAR}); extra.set_content(bar_html(s)); extra.screenshot(path=WORK / "bar.png")
            run("ffmpeg", "-v", "error", "-y", "-i", str(WORK / "app.png"), "-i", str(WORK / "bar.png"), "-filter_complex", "vstack", str(out))
        b.close()


def speak(i, text):
    """Returns the length in seconds of one spoken line, saved as a wav file."""
    f = WORK / f"{i:02d}.wav"
    # Spelling changes that help the voice; the captions keep the normal spelling.
    for a, b in (("Essentials-Sentinel", "Essentials Sentinel"),):
        text = text.replace(a, b)
    subprocess.run([sys.executable, "-W", "ignore", "-m", "piper", "-m", VOICE, "-f", str(f), "--length-scale", "1.05"], input=text.encode(), check=True, capture_output=True)
    with wave.open(str(f)) as w:
        return w.getnframes() / w.getframerate()


def main():
    take_pictures()
    if STILLS:
        return
    parts, sounds = [], []
    for i, s in enumerate(SHOTS):
        frames = round((speak(i, s["say"]) + (1.4 if "card" in s else 0.8)) * 30)
        d, tmp, out = frames / 30, WORK / f"{i:02d}.tmp.mp4", WORK / f"{i:02d}.mp4"
        fade = f",fade=t=in:d=0.5" if i == 0 else f",fade=t=out:st={d - 0.6:.3f}:d=0.6" if i == len(SHOTS) - 1 else ""
        run("ffmpeg", "-v", "error", "-y", "-framerate", "30", "-i", str(WORK / f"{i:02d}.png"), "-vf", f"format=yuv420p,loop=-1:1,trim=end_frame={frames}{fade}", "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-pix_fmt", "yuv420p", str(tmp))
        tmp.rename(out); parts.append(out)
        run("ffmpeg", "-v", "error", "-y", "-i", str(WORK / f"{i:02d}.wav"), "-af", f"aresample=44100,adelay=300,apad,atrim=0:{d:.4f}", "-ac", "1", str(WORK / f"{i:02d}.a.wav"))
        sounds.append(WORK / f"{i:02d}.a.wav")
    (WORK / "v.txt").write_text("".join(f"file '{p}'\n" for p in parts)); (WORK / "a.txt").write_text("".join(f"file '{p}'\n" for p in sounds))
    media = ROOT / "media"; media.mkdir(exist_ok=True)
    tmp, out = WORK / "tour.tmp.mp4", media / "essentials-sentinel-tour.mp4"
    run("ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(WORK / "v.txt"), "-f", "concat", "-safe", "0", "-i", str(WORK / "a.txt"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "loudnorm=I=-17:TP=-1.5:LRA=11", "-ar", "44100", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", str(tmp))
    out.write_bytes(tmp.read_bytes())
    run("ffmpeg", "-v", "error", "-y", "-i", str(WORK / "00.png"), "-vf", "scale=1280:720", "-q:v", "4", str(media / "essentials-sentinel-tour-poster.jpg"))


main()
