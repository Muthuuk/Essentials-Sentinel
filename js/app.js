/* app.js - the screens of Essentials-Sentinel.
 *   1 What you have   2 Self-check   3 Result   4 Action plan   5 Other frameworks   6 Quick tools
 *   7 Give feedback   8 About and sources
 * All judging happens in agents.js. This file only draws screens and collects answers.
 */
(function () {
  "use strict";
  const { h, $, esc } = Core;
  const K = window.ESKnowledge, A = window.ESAgents, CFG = window.APP_CONFIG;
  const state = { scope: { computers: true, cloud: true }, answers: {}, name: "Your organisation" };

  const pill = (x) => `<span class="pill ${x.colour}">${esc(x.label)}</span>`;
  const FAIL = '<span class="pill fail">Automatic fail if not met</span>';
  const wrap = (html) => h("div", { class: "scroll", html });
  const go = (id) => { Core.open(id); window.scrollTo({ top: $("#panel").offsetTop - 10, behavior: "smooth" }); };
  const result = () => A.assess(state.scope, state.answers);
  const started = () => Object.keys(state.answers).length > 0;
  function loadExample() { state.scope = Object.assign({}, K.EXAMPLE.scope); state.answers = Object.assign({}, K.EXAMPLE.answers); state.name = K.EXAMPLE.name; Core.trace("Plan", `Loaded the example: ${K.EXAMPLE.name}.`); }
  const needCheck = (title) => h("div", { class: "card" }, h("h2", {}, title), h("p", {}, "Answer the self-check first, or load an example."),
    h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", onclick: () => go("check") }, "Go to the self-check"),
      h("button", { class: "btn3d light", type: "button", id: "btnExampleHere", onclick: () => { loadExample(); Core.open(Core.current); } }, "Load an example")));

  /* ---------- 1. What you have ---------- */
  function renderScope(p) {
    const notes = h("div", { id: "scopeNotes", "aria-live": "polite" });
    const draw = () => { const s = A.scopeAgent(state.scope); notes.innerHTML = "";
      notes.append(h("p", { class: "result" + (s.noUser ? " amber" : "") }, h("b", {}, `${s.asked.length} statements apply to you. `), s.skipped.length ? `${s.skipped.length} are left out because of what you ticked.` : ""), ...s.notes.map((n) => h("p", { class: "hint" }, n))); };
    const boxes = Object.entries(K.SCOPE).map(([id, x]) => {
      const input = h("input", { type: "checkbox", id: "scope_" + id, onchange: (e) => { state.scope[id] = e.target.checked; draw(); } });
      input.checked = !!state.scope[id];
      return h("label", { class: "check scope", for: "scope_" + id }, input, x.label);
    });
    p.append(h("div", { class: "card" }, h("h2", {}, "Check the basics before you apply for Cyber Essentials"),
      h("p", {}, "Cyber Essentials is the UK government-backed certificate for basic cyber security. It asks for five things: firewalls, secure settings, up-to-date software, controlled access, and protection against harmful software. This self-check tells you in plain words where you stand."),
      h("p", { class: "hint" }, "It takes about 10 minutes. It is unofficial, and the result is not a certificate."),
      h("h3", {}, "First, tick what your organisation has"), ...boxes, notes,
      h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", id: "btnToCheck", "data-count": "start-check", onclick: () => { Core.trace("Perceive", `Scope agent: ${A.scopeAgent(state.scope).asked.length} statement(s) apply.`); go("check"); } }, "Start the self-check"),
        h("button", { class: "btn3d light", type: "button", id: "btnExample", "data-count": "load-example", onclick: () => { loadExample(); go("result"); } }, "See an example result"),
        started() ? h("button", { class: "btn3d small light", type: "button", id: "btnReset", "data-count": "reset", onclick: () => { state.answers = {}; state.scope = { computers: true, cloud: true }; state.name = "Your organisation"; Core.open("scope"); } }, "Start again") : null)));
    draw();
  }

  /* ---------- 2. Self-check ---------- */
  function question(c, onchange) {
    const box = h("fieldset", { class: "q" + (state.answers[c.id] === "yes" ? " done" : state.answers[c.id] ? " gap" : ""), id: "box_" + c.id }, h("legend", {}, c.text, c.autofail ? h("span", { html: " " + FAIL }) : null));
    const answers = h("div", { class: "answers" });
    Object.entries(K.ANSWERS).forEach(([v, t]) => {
      const id = `q_${c.id}_${v}`, input = h("input", { type: "radio", name: "q_" + c.id, id, value: v, onchange: () => { state.answers[c.id] = v; box.className = "q" + (v === "yes" ? " done" : " gap"); onchange(); } });
      input.checked = state.answers[c.id] === v;
      answers.append(h("label", { class: "check", for: id }, input, t));
    });
    box.append(answers);
    if (c.why) box.append(h("p", { class: "hint why" }, "Why it matters: " + c.why));
    return box;
  }
  function renderCheck(p) {
    const s = A.scopeAgent(state.scope), progress = h("p", { class: "result", id: "progress", role: "status" });
    const draw = () => { const r = result(); progress.textContent = `${r.answered} of ${r.total} answered.` + (r.complete ? " You can see the result." : " \"Not sure\" is a useful answer."); };
    const card = h("div", { class: "card" }, h("h2", {}, "Self-check"),
      h("p", {}, "Answer \"Yes\" only if it is true for every device and every person, and you could show it to someone else."));
    Object.entries(K.CONTROLS).forEach(([id, c], i) => {
      const mine = s.asked.filter((x) => x.control === id);
      if (!mine.length) return;
      card.append(h("h3", { class: "control-head" }, `${i + 1}. ${c.label}`), h("p", { class: "hint" }, c.plain + "."), ...mine.map((x) => question(x, draw)));
    });
    card.append(h("h3", { class: "control-head" }, "Backups (recommended)"), h("p", { class: "hint" }, "Backups are strongly recommended but are not part of the certificate, so these two do not change the result."),
      ...K.BACKUPS.map((b) => question(b, draw)));
    if (s.skipped.length) card.append(h("p", { class: "hint" }, `${s.skipped.length} statement(s) are not shown because of what you ticked under "What you have".`));
    card.append(progress, h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", id: "btnResult", "data-count": "see-result", onclick: () => go("result") }, "See the result")));
    p.append(card);
    draw();
  }

  /* ---------- 3. Result ---------- */
  function renderResult(p) {
    if (!started()) { p.append(needCheck("Result")); return; }
    const r = result();
    p.append(h("div", { class: "card" }, h("h2", {}, "Result: " + state.name),
      h("div", { class: "result " + r.colour, role: "status" }, h("div", { html: pill(r) }),
        h("p", { class: "says" }, h("b", {}, `${r.yes} of ${r.total} in place. `), r.says), ...r.rules.map((x) => h("p", {}, x)),
        r.complete ? null : h("p", {}, h("b", {}, `${r.total - r.answered} statement(s) have no answer yet and are counted as gaps.`))),
      ...r.notes.map((n) => h("p", { class: "hint" }, n)),
      Charts.bars({ title: "In place, for each of the five controls", series: [{ name: "In place" }], max: 100, format: (n) => n + "%",
        rows: r.controls.map((c) => ({ label: `${c.label} (${c.yes} of ${c.total})`, values: [Math.round((100 * c.yes) / c.total)] })) }),
      r.backups.length ? h("p", { class: "result amber" }, h("b", {}, "Backups: "), `${r.backups.length} of 2 recommended steps are missing. They are not part of the certificate, but they are what gets you back after an attack.`) : null,
      h("p", { class: "hint" }, "This is an unofficial self-check from your own answers. Only a Certification Body can assess you for Cyber Essentials."),
      h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", "data-count": "next-plan", onclick: () => go("plan") }, "See the action plan"),
        h("button", { class: "btn3d", type: "button", "data-count": "report-result", onclick: () => Core.exportReport() }, "Download report"),
        h("button", { class: "btn3d light", type: "button", "data-count": "back-check", onclick: () => go("check") }, "Change answers"))));
    r.trace.forEach(([step, text]) => Core.trace(step, text, step === "Check" ? (r.rules.length ? "alert" : "check") : ""));
    Core.addReport("Result: " + state.name, `<p><b>${esc(r.label)}.</b> ${r.yes} of ${r.total} in place. ${esc(r.says)}</p>${r.rules.map((x) => `<p>${esc(x)}</p>`).join("")}
      <table><tr><th>Control</th><th>In place</th></tr>${r.controls.map((c) => `<tr><td>${esc(c.label)}</td><td>${c.yes} of ${c.total}</td></tr>`).join("")}</table>
      <p>Checked against ${esc(K.VERSION_OF_RULES)}. Unofficial self-check; not a certificate.</p>`);
  }

  /* ---------- 4. Action plan ---------- */
  function renderPlan(p) {
    if (!started()) { p.append(needCheck("Action plan")); return; }
    const r = result(), card = h("div", { class: "card" }, h("h2", {}, "Action plan: " + state.name));
    let html = "";
    if (!r.plan.length) card.append(h("p", { class: "result green" }, "No gaps were found. Keep it that way: the certificate lasts a year, and the requirements must be met all year."));
    else {
      const t = `<table class="data stack"><tr><th>When</th><th>Control</th><th>What to do</th><th>Why</th></tr>${r.plan.map((x) =>
        `<tr><td><b>${esc(x.priority)}</b>${x.autofail ? "<br>" + FAIL : ""}</td><td>${esc(x.control)}</td><td>${esc(x.action)}</td><td>${esc(x.why)}</td></tr>`).join("")}</table>`;
      card.append(h("p", {}, `${r.plan.length} gap(s) to close. Every requirement has to be met, so the order is about urgency, not about what can be skipped.`), wrap(t));
      html += t.replace(/ class="[^"]*"/g, "");
    }
    if (r.backups.length) { const b = `<ul>${r.backups.map((x) => `<li>${esc(x.fix)}</li>`).join("")}</ul>`; card.append(h("h3", {}, "Recommended: backups"), h("div", { html: b })); html += "<h3>Recommended: backups</h3>" + b; }
    card.append(h("h3", {}, "When the gaps are closed"),
      h("ol", { class: "steps" }, h("li", {}, "Read the official requirements document, which is free on the National Cyber Security Centre's website."),
        h("li", {}, "Choose a Certification Body from the official list and complete the verified self-assessment."), h("li", {}, "A director or equivalent signs a declaration that the answers are true and that the requirements will be kept up all year.")),
      h("p", { class: "hint" }, "\"First\" means the gap fails the whole assessment. Give each line an owner and a date."),
      h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", "data-count": "next-frameworks", onclick: () => go("frameworks") }, "See other frameworks"),
        h("button", { class: "btn3d", type: "button", "data-count": "report-plan", onclick: () => Core.exportReport() }, "Download report"),
        h("button", { class: "btn3d light", type: "button", "data-count": "print-plan", onclick: () => window.print() }, "Print this page")));
    p.append(card);
    if (html) Core.addReport("Action plan", html);
    Core.trace("Explain", `Planner agent: wrote an action plan with ${r.plan.length} action(s).`, "check");
  }

  /* ---------- 5. Other frameworks ---------- */
  function renderFrameworks(p) {
    const r = started() ? result() : null, rows = A.frameworkAgent(r), keys = Object.keys(K.FRAMEWORKS);
    const select = h("select", { id: "es_framework" }, ...keys.map((k) => h("option", { value: k }, `${K.FRAMEWORKS[k].label} (${K.FRAMEWORKS[k].where})`)));
    select.value = state.framework || "nist";
    const out = h("div", { id: "frameworkTable", "aria-live": "polite" });
    const status = (x) => (x.status === "none" ? '<span class="hint">Not in your scope</span>' : `<span class="pill ${x.status === "full" ? "green" : "amber"}">${x.yes} of ${x.total} in place</span>`);
    const draw = () => { const f = select.value; state.framework = f;
      out.innerHTML = `<p class="hint">${esc(K.FRAMEWORKS[f].note)}</p><div class="scroll"><table class="data stack"><tr><th>Cyber Essentials control</th><th>Where it sits in ${esc(K.FRAMEWORKS[f].label)}</th>${r ? "<th>Your self-check</th>" : ""}</tr>${rows.map((x) =>
        `<tr><td><b>${esc(x.label)}</b></td><td>${esc(x.map[f])}</td>${r ? `<td>${status(x)}</td>` : ""}</tr>`).join("")}</table></div>`; };
    select.addEventListener("change", draw);
    p.append(h("div", { class: "card" }, h("h2", {}, "How Cyber Essentials lines up with other frameworks"),
      h("p", {}, "Cyber Essentials is the UK's starting point. Customers and regulators in other countries often ask about a different framework. The five controls appear in all of them, so the work you do here counts there too."),
      h("div", { class: "tool-grid" }, h("label", { for: "es_framework" }, "Choose a framework", select)), out,
      h("p", { class: "hint" }, "This is an indicative guide written for this app. It is not an official mapping from any of the bodies named, and meeting Cyber Essentials does not mean you meet the other framework. The names and numbers were checked against published lists of each framework on " + K.FRAMEWORKS_CHECKED + "."),
      r ? null : h("p", { class: "hint" }, "Answer the self-check to see how much of each line you have in place.")));
    draw();
    p.append(h("div", { class: "card" }, h("h2", {}, "What the wider frameworks add"),
      h("p", {}, "The US NIST framework sorts cyber security into six jobs. Cyber Essentials sits mainly in one of them, \"Protect\". This table shows what you would still need for the others."),
      wrap(`<table class="data stack"><tr><th>Job</th><th>Covered by Cyber Essentials?</th><th>What the wider frameworks ask for</th></tr>${K.BEYOND.map((b) =>
        `<tr><td><b>${esc(b.fn)}</b></td><td><span class="pill ${b.colour}">${esc(b.covered)}</span></td><td>${esc(b.text)}</td></tr>`).join("")}</table>`),
      h("div", { class: "row" }, h("button", { class: "btn3d", type: "button", "data-count": "report-frameworks", onclick: () => Core.exportReport() }, "Download report"))));
    const all = `<table><tr><th>Control</th>${keys.map((k) => `<th>${esc(K.FRAMEWORKS[k].label)}</th>`).join("")}</tr>${rows.map((x) => `<tr><td>${esc(x.label)}${r && x.total ? ` (${x.yes} of ${x.total})` : ""}</td>${keys.map((k) => `<td>${esc(x.map[k])}</td>`).join("")}</tr>`).join("")}</table>`;
    Core.addReport("Other frameworks", all + "<p>Indicative guide only; not an official mapping. Meeting Cyber Essentials does not mean meeting another framework.</p>");
    Core.trace("Explain", `Framework agent: lined up the five controls and backups with ${keys.length} other frameworks.`, "check");
  }

  /* ---------- 6. Quick tools ---------- */
  function renderTools(p) {
    const today = new Date(), iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const out1 = h("div", { id: "deadlineResult", "aria-live": "polite" }), date = h("input", { type: "date", id: "es_released", max: iso });
    const draw1 = () => { const r = A.deadlineAgent(date.value, iso); out1.innerHTML = "";
      out1.append(r.ok ? h("p", { class: "result " + r.colour, role: "status" }, h("b", {}, r.says)) : h("p", { class: "result" }, r.says));
      if (r.ok) Core.trace("Act", `Deadline agent: an update released on ${date.value} must be installed by ${r.due}.`, r.late ? "alert" : ""); };
    date.addEventListener("change", draw1);
    p.append(h("div", { class: "card" }, h("h2", {}, "The 14-day update date"),
      h("p", {}, "High-risk and critical security updates must be installed within 14 days of release. Enter the release date to see the last day."),
      h("div", { class: "tool-grid" }, h("label", { for: "es_released" }, "Date the update was released", date)), out1));

    const out2 = h("div", { id: "passwordResult", "aria-live": "polite" });
    const length = h("input", { type: "number", id: "es_length", min: "0", max: "200", value: "8", inputmode: "numeric" }), mfa = h("input", { type: "checkbox", id: "es_mfa" }), deny = h("input", { type: "checkbox", id: "es_deny" });
    const draw2 = () => { const r = A.passwordAgent({ length: length.value, mfa: mfa.checked, denyList: deny.checked }); out2.innerHTML = "";
      out2.append(h("div", { class: "result " + r.colour, role: "status" }, h("div", { html: pill(r) }), h("p", {}, r.says))); };
    [length, mfa, deny].forEach((x) => x.addEventListener("input", draw2));
    p.append(h("div", { class: "card" }, h("h2", {}, "Does your password rule meet the requirement?"),
      h("p", {}, "This checks the rule you set for a service, not a password. Never type a real password here or into any checking website."),
      h("div", { class: "tool-grid" }, h("label", { for: "es_length" }, "Minimum password length the service enforces", length),
        h("label", { class: "check", for: "es_mfa" }, mfa, "Two-step sign-in is switched on"), h("label", { class: "check", for: "es_deny" }, deny, "Common passwords are blocked")), out2,
      h("p", { class: "hint" }, "Good practice from the requirements: three random words, a password manager, and no forced regular changes.")));
    draw1(); draw2();
  }

  /* ---------- 7. Give feedback ---------- */
  function renderFeedback(p) {
    p.append(h("div", { class: "card" }, h("h2", {}, "Help to improve Essentials-Sentinel"),
      h("p", {}, "The short form opens in a new tab. It is anonymous unless you choose to leave an email address. Please do not describe your organisation's weaknesses in the form."),
      h("div", { class: "row" }, h("a", { class: "btn3d gold", href: CFG.msFormsUrl, target: "_blank", rel: "noopener", "data-count": "feedback-form" }, "Open the feedback form"))));
  }

  /* ---------- 8. About ---------- */
  function renderAbout(p) {
    p.append(h("div", { class: "card" }, h("h2", {}, "About Essentials-Sentinel"),
      h("p", {}, "Essentials-Sentinel helps a small organisation see, in plain words, whether the basics asked for by Cyber Essentials are in place, and what to fix first. It was made by Prof Muthu Ramachandran to accompany his Springer books on AI for cybersecurity."),
      h("h3", {}, "What it cannot do"),
      h("ul", {}, h("li", {}, "It is not a Cyber Essentials certificate, and it is not the official question set. Only a Certification Body can assess you."),
        h("li", {}, "It is not connected to the National Cyber Security Centre or IASME."),
        h("li", {}, "It does not look at, scan or connect to any device. It works only from your answers."),
        h("li", {}, `It follows the ${K.VERSION_OF_RULES}. The requirements are updated every April, so check the official document.`),
        h("li", {}, "The statements are a plain-language summary. The official document has more detail, and it always takes priority."),
        h("li", {}, "The \"Other frameworks\" screen is an indicative guide, not an official mapping. Meeting Cyber Essentials does not mean you meet NIST, ISO 27001 or any other framework.")),
      h("h3", {}, "How the result is worked out"),
      wrap(`<table class="data stack"><tr><th>Result</th><th>When it appears</th></tr>
        <tr><td><span class="pill green">No gaps found in this self-check</span></td><td>Every statement that applies was answered "Yes"</td></tr>
        <tr><td><span class="pill amber">Gaps to close</span></td><td>At least half are in place, and no gap is an automatic fail</td></tr>
        <tr><td><span class="pill red">Not ready yet</span></td><td>Fewer than half are in place, or a gap is an automatic fail</td></tr></table>`),
      h("p", {}, "Three fixed rules can lower a result but never raise it:"),
      h("ol", {}, ...Object.values(A.RULES).map((t) => h("li", {}, t.replace("Fixed rule: ", "").replace(/^./, (x) => x.toUpperCase())))),
      h("p", { class: "hint" }, "The statements were written from the published requirements. They have not been reviewed or approved by the scheme's owners.")));
    p.append(h("div", { class: "card" }, h("h2", {}, "Your privacy"),
      h("p", {}, "Your answers stay in this browser tab and disappear when you close or refresh it. The app sends only an anonymous count of visits and button presses. Reports are made on your own device."),
      h("h3", {}, "Sources"), wrap(`<table class="data stack"><tr><th>Source</th><th>Used for</th></tr>${K.SOURCES.map(([n, u, w]) => `<tr><td><a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a></td><td>${esc(w)}</td></tr>`).join("")}</table>`),
      h("p", { class: "hint" }, `Requirements last checked on ${K.LAST_CHECKED}. Version ${CFG.version}.`)));
  }

  /* ---------- start ---------- */
  const tour = [
    { module: "scope", title: "Tick what you have", text: "Computers, phones, home workers, cloud services, a router. This decides which statements apply.", action: () => { state.answers = {}; Core.open("scope"); } },
    { module: "check", title: "The self-check", text: "Plain statements under the five controls. Answer Yes, No or Not sure. Three are marked as an automatic fail." },
    { module: "result", title: "The result", text: "A result, the reason, and a chart of the five controls. This example has a gap in two-step sign-in.", action: () => { loadExample(); Core.open("result"); } },
    { module: "plan", title: "Action plan", text: "Every gap becomes an action, with the automatic fails first.", action: () => { loadExample(); Core.open("plan"); } },
    { module: "frameworks", title: "Other frameworks", text: "See where each control sits in the UK, US, global, Australian and EU frameworks, and what those add.", action: () => { loadExample(); Core.open("frameworks"); } },
    { module: "tools", title: "Quick tools", text: "Work out the 14-day date for an update, and check a password rule without typing a password." },
    { module: "about", title: "Limits and sources", text: "This is an unofficial self-check. Only a Certification Body can assess you." },
  ];
  Core.init({ tour, modules: [
    { id: "scope", icon: "🏢", label: "1. What you have", desc: "Decides which statements apply", render: renderScope, color: "#1F2A44" },
    { id: "check", icon: "☑️", label: "2. Self-check", desc: "The five controls in plain words", render: renderCheck, color: "#2C5282" },
    { id: "result", icon: "🚦", label: "3. Result", desc: "Where you stand, and why", render: renderResult, color: "#A93226" },
    { id: "plan", icon: "✅", label: "4. Action plan", desc: "What to fix first", render: renderPlan, color: "#1E6B3A" },
    { id: "frameworks", icon: "🌍", label: "5. Other frameworks", desc: "UK NCSC, US NIST, CIS, ISO 27001, EU", render: renderFrameworks, color: "#5B3A8C" },
    { id: "tools", icon: "🧮", label: "6. Quick tools", desc: "14-day date and password rule", render: renderTools, color: "#1B6F7A" },
    { id: "feedback", icon: "💬", label: "7. Give feedback", desc: "Help to improve the app", render: renderFeedback, color: "#8A5A00" },
    { id: "about", icon: "ℹ️", label: "8. About and sources", desc: "Limits, rules and privacy", render: renderAbout, color: "#475569" },
  ] });
})();
