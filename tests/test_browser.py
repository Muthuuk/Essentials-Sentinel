"""Opens the app in a real browser and uses every screen. Run: python tests/test_browser.py
Needs: pip install playwright && playwright install chromium"""
import functools, http.server, os, pathlib, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = os.environ.get("SHOTS")  # optional folder for screenshots


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{server.server_port}/"
TILES = ["scope", "check", "result", "plan", "frameworks", "tools", "feedback", "about"]

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for label, size in {"desktop": (1280, 900), "phone": (390, 844)}.items():
        page = browser.new_page(viewport={"width": size[0], "height": size[1]}, accept_downloads=True)
        errors, requests = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "ERR_" not in m.text else None)
        page.on("request", lambda r: requests.append(r.url + (r.post_data or "")))
        page.route("https://**", lambda r: r.abort())  # nothing outside is needed for the app to work
        page.goto(URL)
        assert page.locator("#consentGo").is_disabled()
        page.check("#consentOk")
        page.click("#consentGo")
        panel = lambda: page.locator("#panel").inner_text()

        def shot(name):
            # Nothing may be wider than the screen.
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), f"{label}: {name} is wider than the screen"
            if SHOTS:
                page.screenshot(path=f"{SHOTS}/{label}-{name}.png", full_page=True)

        # Before any answers every screen opens, and the result screens say what to do first.
        for tile in TILES:
            page.click(f'.tile[data-id="{tile}"]')
            assert page.locator("#panel .card").count() >= 1, tile
            shot("empty-" + tile)
        for tile in ["result", "plan"]:
            page.click(f'.tile[data-id="{tile}"]')
            assert "Answer the self-check first" in panel()

        # 1. Scope: ticking and unticking changes how many statements apply, and warns when no user device is in scope.
        page.click('.tile[data-id="scope"]')
        assert "19 statements apply" in page.locator("#scopeNotes").inner_text()  # computers and cloud are ticked to begin with
        page.uncheck("#scope_computers")
        assert "no user devices is not acceptable" in page.locator("#scopeNotes").inner_text()
        for k in ["computers", "mobiles", "home", "router"]:
            page.check("#scope_" + k)
        assert "24 statements apply" in page.locator("#scopeNotes").inner_text() and "cannot be left out" in page.locator("#scopeNotes").inner_text()
        page.uncheck("#scope_cloud")
        page.click("#btnToCheck")
        assert page.locator("#box_a3").count() == 0 and page.locator("fieldset.q").count() == 25  # 23 statements and 2 on backups
        page.click('.tile[data-id="scope"]')
        page.check("#scope_cloud")
        page.click("#btnToCheck")

        # 2. Self-check: five headed groups, three automatic-fail labels, and a running count.
        assert "null" not in panel() and page.locator("fieldset.q").count() == 26 and page.locator("#panel .pill.fail").count() == 3
        assert page.locator("#panel h3.control-head").count() == 6 and "0 of 24 answered" in page.locator("#progress").inner_text()
        ids = page.evaluate("ESKnowledge.CHECKS.map(c => c.id)")
        for i in ids:
            page.check(f"#q_{i}_yes")
        assert "24 of 24 answered" in page.locator("#progress").inner_text()
        shot("check")
        page.click("#btnResult")
        assert "No gaps found in this self-check" in panel() and "24 of 24 in place" in panel() and "not a certificate" in panel()
        assert page.locator("#panel .chart-row").count() == 5

        # 3. One automatic fail changes the result to "Not ready yet" and comes first in the plan.
        page.click('.tile[data-id="check"]')
        page.check("#q_a3_no")
        page.check("#q_s4_unsure")
        page.click("#btnResult")
        text = panel()
        assert "Not ready yet" in text and "22 of 24 in place" in text and "fails the whole assessment" in text and '"Not sure" counts as a gap' in text
        shot("result")
        page.click("#panel .chart summary")
        assert page.locator("#panel .chart details table tr").count() == 6
        page.click('.tile[data-id="plan"]')
        rows = page.locator("#panel table.data tr")
        assert rows.count() == 3 and "First" in rows.nth(1).inner_text() and "Two-step" not in rows.nth(2).inner_text() and "Find out" in rows.nth(2).inner_text()
        assert "Certification Body" in panel() and "Recommended: backups" in panel()
        shot("plan")

        # 3b. Other frameworks: the table follows the chosen framework and shows the user's own position.
        page.click('.tile[data-id="frameworks"]')
        table = lambda: page.locator("#frameworkTable").inner_text()
        assert "PR.AA" in table() and "5 of 6 in place" in table() and page.locator("#frameworkTable tr").count() == 7
        for key, words in {"cis": "10 Malware defences", "iso": "8.8 Management of technical vulnerabilities", "e8": "Patch operating systems", "caf": "B4.d Vulnerability management", "steps": "Identity and access management", "nis2": "Multi-factor authentication"}.items():
            page.select_option("#es_framework", key)
            assert words in table(), key
        assert "not an official mapping" in panel() and all(w in panel() for w in ["Govern", "Detect", "Respond", "Recover"])
        shot("frameworks")

        # 4. The report downloads with the result and the plan.
        with page.expect_download() as d:
            page.click("#btnReport")
        report = pathlib.Path(d.value.path()).read_text(encoding="utf-8")
        assert "Other frameworks" in report and "ISO/IEC 27001:2022" in report and "Not ready yet" in report and "Action plan" in report and "not a certificate" in report and "<script" not in report.lower()

        # 5. The example loads from the first screen.
        page.click('.tile[data-id="scope"]')
        page.click("#btnExample")
        assert "Harbour Street Surveyors (made-up)" in panel() and "17 of 24 in place" in panel() and "Not ready yet" in panel()
        page.click('.tile[data-id="scope"]')
        page.click("#btnReset")
        page.click('.tile[data-id="result"]')
        assert "Answer the self-check first" in panel()

        # 6. Quick tools. The date tool needs a date; the password tool never has a password box.
        page.click('.tile[data-id="tools"]')
        assert "Enter the date" in page.locator("#deadlineResult").inner_text()
        page.fill("#es_released", "2020-01-01")
        page.dispatch_event("#es_released", "change")
        assert "Install it now" in page.locator("#deadlineResult").inner_text() and "15 January 2020" in page.locator("#deadlineResult").inner_text()
        assert page.locator("input[type=password]").count() == 0
        assert "Does not meet" in page.locator("#passwordResult").inner_text()
        page.check("#es_mfa")
        assert "Meets the requirement" in page.locator("#passwordResult").inner_text()
        page.uncheck("#es_mfa")
        page.fill("#es_length", "12")
        assert "at least 12 characters" in page.locator("#passwordResult").inner_text()
        page.fill("#es_length", "7")
        page.check("#es_deny")
        assert "at least 8 characters in every case" in page.locator("#passwordResult").inner_text()
        shot("tools")

        # 7. About and both videos.
        page.click('.tile[data-id="about"]')
        assert "not connected to the National Cyber Security Centre or IASME" in panel() and page.locator("#panel a[href^='https://www.ncsc.gov.uk']").count() == 3 and page.locator("#panel a[href^='https://www.nist.gov']").count() == 1
        assert page.locator("video").count() == 2
        assert page.evaluate("[...document.querySelectorAll('video source')].every(s => s.getAttribute('src').startsWith('media/'))")

        # Guided tour runs to the end, and the self-check works by keyboard alone.
        page.click("#btnTour")
        for _ in range(6):
            page.click("#tour button:text-is(\"Next\")")
        assert "Certification Body" in page.locator("#tour").inner_text()
        page.click("#tour button:text-is(\"Close\")")
        page.click('.tile[data-id="scope"]')
        page.click("#btnReset")
        page.click('.tile[data-id="check"]')
        page.focus("#q_s1_yes")
        page.keyboard.press("Space")
        page.keyboard.press("ArrowRight")
        assert page.locator("#q_s1_no").is_checked() and "1 of 19 answered" in page.locator("#progress").inner_text()

        page.goto(URL + "guide.html")
        assert "The three automatic fails" in page.locator("body").inner_text()

        assert not errors, errors
        outside = [r for r in requests if not r.startswith(URL)]
        assert all(r.startswith("https://gc.zgo.at/") or r.startswith("https://muthu-ai-apps.goatcounter.com/") for r in outside), outside
        page.close()
        print(f"{label}: all screens work")
    browser.close()
server.shutdown()
print("All browser tests passed.")
