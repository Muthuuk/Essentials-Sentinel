# Essentials-Sentinel

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25626257.svg)](https://doi.org/10.5281/zenodo.25626257)

**Live app:** https://essentials-sentinel.onrender.com

**Check the Cyber Essentials basics in plain words before you apply.**

Cyber Essentials is the UK government-backed certificate for basic cyber security. Essentials-Sentinel is a free self-check for small organisations: tick what you have, answer plain statements under the five controls, and get a result and an action plan.

> Research prototype for teaching and evaluation. It is unofficial: it is not the official question set, its result is not a Cyber Essentials certificate, and it is not connected to the National Cyber Security Centre or IASME. Only a Certification Body can assess you.

## What it does

| Screen | What you get |
|---|---|
| 1. What you have | Tick computers, phones, home workers, cloud services, router, servers. This decides which statements apply |
| 2. Self-check | Up to 24 statements under the five controls, each with why it matters, plus two about backups |
| 3. Result | Where you stand on each control, with a chart |
| 4. Action plan | Every gap as an action, automatic fails first |
| 5. Other frameworks | Where each control sits in the NCSC 10 Steps and CAF (UK), NIST CSF 2.0 (US), CIS Controls, ISO/IEC 27001, Essential Eight (Australia) and NIS2 (EU), and what those add |
| 6. Quick tools | The 14-day date for a security update, and a password rule check that never asks for a password |
| 7. Give feedback | The shared evaluation form |
| 8. About and sources | Limits, rules and privacy |

## How the result is worked out

| Result | When it appears |
|---|---|
| No gaps found in this self-check | Every statement that applies was answered "Yes" |
| Gaps to close | At least half are in place, and no gap is an automatic fail |
| Not ready yet | Fewer than half are in place, or a gap is an automatic fail |

Three fixed rules can lower a result but never raise it:

1. A gap in two-step sign-in for cloud services, or in installing high-risk updates within 14 days, fails the whole assessment, so the result is "Not ready yet".
2. A scope with no user devices is not acceptable, so the result cannot be better than "Gaps to close".
3. "Not sure" counts as a gap, because an assessor needs a clear "Yes".

The statements are a plain-language summary of the *Requirements for IT Infrastructure v3.3* (April 2026). They have not been reviewed or approved by the scheme's owners, and the official document always takes priority.

The "Other frameworks" screen is an indicative guide written for this app. It is not an official mapping, and meeting Cyber Essentials does not mean meeting another framework.

## Privacy

Answers stay in the browser tab and are not saved or sent. The only thing that leaves the device is an anonymous count of visits and button presses.

## Run it and test it

Open `index.html` in a browser. No installation is needed.

```
node tests/test_agents.js      # scope, the five controls, the fixed rules and the two tools
python tests/test_browser.py   # every screen, in a real browser, at desktop and phone sizes
```

## Based on

Ramachandran, M. (2026) *Guide to AI for Cybersecurity*, Volumes 1 and 2. Springer. The shared screen code comes from [Trust-Sentinel](https://github.com/Muthuuk/Trust-Sentinel).

MIT licence.
