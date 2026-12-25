/* agents.js - the agents inside Essentials-Sentinel. No screens here, so every function can be tested by itself.
 *
 *   scopeAgent     decides which statements apply, from what the organisation has
 *   controlAgent   counts the answers for one of the five controls
 *   ruleGuard      three fixed rules. They can lower a result but never raise it
 *   plannerAgent   turns every gap into an action, most serious first
 *   coordinator    (assess) runs them in order
 *   frameworkAgent shows where each control sits in other frameworks (NIST, CIS, ISO 27001 and others)
 *   deadlineAgent  the 14-day date for installing an update
 *   passwordAgent  whether a password rule meets the requirement (it never sees a password)
 *
 * The app works from the answers given. It does not look at any device, and its result is not a certificate.
 */
(function (global) {
  "use strict";
  const K = global.ESKnowledge || require("./knowledge.js");
  const RANK = { red: 0, amber: 1, green: 2 };
  const LEVELS = {
    green: { level: "green", colour: "green", label: "No gaps found in this self-check", says: "Every statement that applies was answered \"Yes\". This is not a certificate: the next step is to apply through a Certification Body, which will ask for more detail." },
    amber: { level: "amber", colour: "amber", label: "Gaps to close", says: "Most of the basics are in place. Close the gaps in the action plan before you apply, because every requirement has to be met." },
    red: { level: "red", colour: "red", label: "Not ready yet", says: "There are serious gaps. Work through the action plan, starting at the top, before you apply." },
  };
  const RULES = {
    autofail: "Fixed rule: a gap in two-step sign-in for cloud services, or in installing high-risk updates within 14 days, fails the whole assessment, so the result is \"Not ready yet\".",
    scope: "Fixed rule: a scope with no user devices is not acceptable, so the result cannot be better than \"Gaps to close\".",
    unsure: "Fixed rule: \"Not sure\" counts as a gap, because an assessor needs a clear \"Yes\".",
  };

  /* ---------- scope agent ---------- */
  /** Returns the statements that apply, the ones left out and why, and notes about the scope. */
  function scopeAgent(scope) {
    const s = {}; Object.keys(K.SCOPE).forEach((k) => { s[k] = !!(scope && scope[k] === true); });
    const asked = K.CHECKS.filter((c) => !c.needs || s[c.needs]), skipped = K.CHECKS.filter((c) => c.needs && !s[c.needs]);
    const noUser = !Object.keys(K.SCOPE).some((k) => K.SCOPE[k].user && s[k]);
    const notes = ["cloud", "home", "mobiles"].filter((k) => s[k]).map((k) => K.SCOPE_NOTES[k]);
    if (noUser) notes.unshift(K.SCOPE_NOTES.nouser);
    return { scope: s, asked, skipped, noUser, notes };
  }

  const answerOf = (answers, id) => (answers && ["yes", "no", "unsure"].includes(answers[id]) ? answers[id] : null);

  /* ---------- control agent ---------- */
  function controlAgent(control, asked, answers) {
    const mine = asked.filter((c) => c.control === control), yes = mine.filter((c) => answerOf(answers, c.id) === "yes").length;
    return { control, label: K.CONTROLS[control].label, plain: K.CONTROLS[control].plain, total: mine.length, yes, gaps: mine.length - yes };
  }

  /* ---------- rule guard ---------- */
  function ruleGuard(base, gaps, noUser) {
    let level = base; const rules = [];
    const cap = (to, why) => { rules.push(why); if (RANK[to] < RANK[level]) level = to; };
    if (gaps.some((g) => g.autofail)) cap("red", RULES.autofail);
    if (noUser) cap("amber", RULES.scope);
    if (gaps.some((g) => g.answer === "unsure")) cap("amber", RULES.unsure);
    return { level, rules };
  }

  /* ---------- planner agent ---------- */
  /** Every gap as one action. Order: automatic fails, then "No", then "Not sure", keeping the order of the controls. */
  function plannerAgent(gaps) {
    const weight = (g) => (g.autofail ? 0 : g.answer === "no" ? 1 : 2);
    return gaps.map((g, i) => ({ g, i })).sort((a, b) => weight(a.g) - weight(b.g) || a.i - b.i).map(({ g }) => ({
      id: g.id, control: K.CONTROLS[g.control].label, priority: g.autofail ? "First" : g.answer === "no" ? "Next" : "Find out",
      autofail: !!g.autofail, statement: g.text, action: g.answer === "unsure" ? "Find out the answer. If it is \"No\": " + g.fix : g.fix, why: g.why }));
  }

  /* ---------- coordinator ---------- */
  function assess(scope, answers) {
    const sc = scopeAgent(scope), answered = sc.asked.filter((c) => answerOf(answers, c.id)).length, complete = sc.asked.length > 0 && answered === sc.asked.length;
    const controls = Object.keys(K.CONTROLS).map((c) => controlAgent(c, sc.asked, answers)).filter((c) => c.total);
    // An unanswered statement is treated as a gap, so a half-finished check can never look good.
    const gaps = sc.asked.filter((c) => answerOf(answers, c.id) !== "yes").map((c) => Object.assign({}, c, { answer: answerOf(answers, c.id) || "unsure" }));
    const yes = sc.asked.length - gaps.length, percent = sc.asked.length ? Math.round((100 * yes) / sc.asked.length) : 0;
    const base = gaps.length === 0 && sc.asked.length ? "green" : percent >= 50 ? "amber" : "red";
    const guard = ruleGuard(base, gaps, sc.noUser), level = LEVELS[guard.level];
    const backups = K.BACKUPS.filter((b) => answerOf(answers, b.id) !== "yes");
    const trace = [
      ["Perceive", `Scope agent: ${sc.asked.length} statement(s) apply, ${sc.skipped.length} left out because of the scope.`],
      ["Act", "Control agents: " + controls.map((c) => `${c.label} ${c.yes} of ${c.total}`).join("; ") + "."],
      ["Check", `Rule guard: ${guard.rules.length ? guard.rules.length + " fixed rule(s) applied." : "no fixed rule applied."}`],
      ["Explain", `Planner agent: ${gaps.length} gap(s), ${gaps.filter((g) => g.autofail).length} of them an automatic fail. Result: ${level.label.toLowerCase()}.`],
    ];
    return Object.assign({}, level, { base, rules: guard.rules, capped: guard.level !== base, complete, answered, total: sc.asked.length, yes, percent, controls, gaps,
      plan: plannerAgent(gaps), backups, skipped: sc.skipped, notes: sc.notes, noUser: sc.noUser, scope: sc.scope, trace });
  }

  /* ---------- framework agent ---------- */
  /** For each control (and backups): where it sits in the other frameworks, and how much of it is in place.
   *  A full control here does NOT mean the other framework is met; it only shows where your work counts. */
  function frameworkAgent(result) {
    const rows = Object.keys(K.CONTROLS).map((id) => {
      const c = result && result.controls ? result.controls.find((x) => x.control === id) : null;
      return { id, label: K.CONTROLS[id].label, map: K.MAP[id], total: c ? c.total : 0, yes: c ? c.yes : 0, status: !c || !c.total ? "none" : c.gaps === 0 ? "full" : "gaps" };
    });
    const missing = result && result.backups ? result.backups.length : K.BACKUPS.length;
    rows.push({ id: "backups", label: "Backups (recommended)", map: K.MAP.backups, total: K.BACKUPS.length, yes: K.BACKUPS.length - missing, status: missing ? "gaps" : "full" });
    return rows;
  }

  /* ---------- deadline agent ---------- */
  /** released and today are "YYYY-MM-DD". Returns the last day for installing a high-risk update, and the days left. */
  function deadlineAgent(released, today) {
    const parse = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "")); if (!m) return null; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? d : null; };
    const r = parse(released), t = parse(today);
    if (!r || !t) return { ok: false, says: "Enter the date the update was released." };
    if (r > t) return { ok: false, says: "That date is in the future. Enter the date the update was released." };
    const due = new Date(r.getTime() + 14 * 86400000), left = Math.round((due - t) / 86400000);
    const date = due.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    return { ok: true, due: due.toISOString().slice(0, 10), date, left, late: left < 0, colour: left < 0 ? "red" : left <= 3 ? "amber" : "green",
      says: left < 0 ? `Install it now. The 14 days ended on ${date}, ${-left} day(s) ago.` : left === 0 ? `Install it today. The 14 days end today, ${date}.` : `Install it by ${date}. ${left} day(s) left.` };
  }

  /* ---------- password agent ---------- */
  /** Judges a password RULE, never a password. rule: { mfa, length, denyList } */
  function passwordAgent(rule) {
    const r = rule || {}, length = Math.max(0, Math.min(200, Math.floor(Number(r.length) || 0))), mfa = r.mfa === true, deny = r.denyList === true;
    const ok = (mfa && length >= 8) || length >= 12 || (length >= 8 && deny);
    const says = ok ? (mfa ? "This meets the requirement: two-step sign-in with a password of at least 8 characters." : length >= 12 ? "This meets the requirement: at least 12 characters." : "This meets the requirement: at least 8 characters with common passwords blocked.")
      : length < 8 ? "This does not meet the requirement. The minimum length must be at least 8 characters in every case." : "This does not meet the requirement. With 8 to 11 characters you also need two-step sign-in, or a block on common passwords. Or raise the minimum to 12.";
    return { ok, colour: ok ? "green" : "red", label: ok ? "Meets the requirement" : "Does not meet the requirement", says, length, mfa, denyList: deny };
  }

  const A = { LEVELS, RULES, RANK, scopeAgent, controlAgent, ruleGuard, plannerAgent, assess, frameworkAgent, deadlineAgent, passwordAgent };
  if (typeof module !== "undefined" && module.exports) module.exports = A;
  global.ESAgents = A;
})(typeof window !== "undefined" ? window : globalThis);
