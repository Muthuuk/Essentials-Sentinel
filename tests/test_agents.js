/* Tests for the agents inside Essentials-Sentinel. Run: node tests/test_agents.js */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const K = require("../js/knowledge.js");
const A = require("../js/agents.js");

const ALL = Object.fromEntries(Object.keys(K.SCOPE).map((k) => [k, true]));
const IDS = K.CHECKS.map((c) => c.id), every = (v) => Object.fromEntries(IDS.map((id) => [id, v]));
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Knowledge file: five controls, every statement complete, ids unique, and exactly the three automatic fails.
assert.deepStrictEqual(Object.keys(K.CONTROLS), ["firewalls", "config", "updates", "access", "malware"]);
assert.strictEqual(new Set(IDS.concat(K.BACKUPS.map((b) => b.id))).size, IDS.length + K.BACKUPS.length);
K.CHECKS.forEach((c) => { assert.ok(K.CONTROLS[c.control] && c.text.length > 30 && c.why.length > 20 && c.fix.length > 20, c.id); if (c.needs) assert.ok(K.SCOPE[c.needs], c.id); });
Object.keys(K.CONTROLS).forEach((c) => assert.ok(K.CHECKS.filter((x) => x.control === c).length >= 3, c));
assert.deepStrictEqual(K.CHECKS.filter((c) => c.autofail).map((c) => c.id), ["u2", "u3", "a3"]);
// The numbers in the statements are the published ones.
const text = (id) => K.CHECKS.find((c) => c.id === id).text;
assert.ok(/14 days/.test(text("u2")) && /14 days/.test(text("u3")) && /at least 6 characters/.test(text("s5")) && /limited to 10/.test(text("s5")));
assert.ok(/at least 12 characters/.test(text("a6")) && /at least 8 characters/.test(text("a6")) && /every cloud service that offers it/.test(text("a3")));

// Scope agent.
assert.strictEqual(A.scopeAgent(ALL).asked.length, K.CHECKS.length);
const bare = A.scopeAgent({});
assert.ok(bare.noUser && bare.asked.every((c) => !c.needs) && bare.notes[0] === K.SCOPE_NOTES.nouser);
assert.ok(!A.scopeAgent({ cloud: true }).skipped.some((c) => c.id === "a3") && A.scopeAgent({ computers: true }).skipped.some((c) => c.id === "a3"));
assert.ok(A.scopeAgent({ computers: "yes" }).noUser, "only true counts as ticked");
assert.ok(A.scopeAgent(null).noUser && A.scopeAgent("x").noUser);

// The three results.
const perfect = A.assess(ALL, every("yes"));
assert.ok(perfect.level === "green" && perfect.plan.length === 0 && perfect.rules.length === 0 && perfect.complete && perfect.percent === 100);
assert.strictEqual(A.assess(ALL, every("no")).level, "red");
assert.strictEqual(A.assess(ALL, Object.assign(every("yes"), { s1: "no" })).level, "amber");
// Fixed rule 1: each automatic fail alone gives "Not ready yet", even with everything else in place.
["u2", "u3", "a3"].forEach((id) => ["no", "unsure"].forEach((v) => { const r = A.assess(ALL, Object.assign(every("yes"), { [id]: v })); assert.ok(r.level === "red" && r.base === "amber" && r.capped && r.plan[0].id === id && r.plan[0].priority === "First", id); }));
// ...but a3 is not asked, and cannot fail anyone, when no cloud services are used.
assert.strictEqual(A.assess({ computers: true }, Object.assign(every("yes"), { a3: "no" })).level, "green");
// Fixed rule 2: no user devices in scope.
const noUser = A.assess({ cloud: true, router: true }, every("yes"));
assert.ok(noUser.level === "amber" && noUser.base === "green" && noUser.rules.includes(A.RULES.scope));
// Fixed rule 3: "Not sure" is a gap; an unanswered statement is a gap too.
assert.strictEqual(A.assess(ALL, Object.assign(every("yes"), { f1: "unsure" })).level, "amber");
const half = A.assess(ALL, { f1: "yes" });
assert.ok(half.level === "red" && !half.complete && half.answered === 1 && half.gaps.length === K.CHECKS.length - 1);
assert.strictEqual(A.assess(ALL, {}).level, "red");
assert.strictEqual(A.assess(ALL, Object.assign(every("yes"), { f1: "maybe" })).level, "amber", "an unknown answer is not a yes");
// Backups never change the result.
assert.strictEqual(A.assess(ALL, Object.assign(every("yes"), { b1: "no", b2: "no" })).level, "green");
assert.strictEqual(A.assess(ALL, Object.assign(every("yes"), { b1: "no" })).backups.length, 2);

// Properties on 2,000 random sets of answers.
for (let n = 0; n < 2000; n++) {
  const scope = Object.fromEntries(Object.keys(K.SCOPE).map((k) => [k, Math.random() < 0.6]));
  const answers = Object.fromEntries(IDS.filter(() => Math.random() < 0.9).map((id) => [id, pick(["yes", "yes", "yes", "no", "unsure"])]));
  const r = A.assess(scope, answers);
  // The fixed rules never raise a result.
  assert.ok(A.RANK[r.level] <= A.RANK[r.base]);
  assert.strictEqual(r.yes + r.gaps.length, r.total);
  assert.strictEqual(r.controls.reduce((a, c) => a + c.total, 0), r.total);
  assert.strictEqual(r.plan.length, r.gaps.length);
  // Green only when every applicable statement is "Yes" and a user device is in scope.
  assert.strictEqual(r.level === "green", r.gaps.length === 0 && r.total > 0 && !r.noUser);
  if (r.gaps.some((g) => g.autofail)) assert.strictEqual(r.level, "red");
  // Automatic fails come first in the plan, and "Find out" lines come last.
  const order = r.plan.map((p) => ["First", "Next", "Find out"].indexOf(p.priority));
  order.forEach((v, i) => { if (i) assert.ok(order[i - 1] <= v); });
  // Changing one answer to "Yes" never makes the result worse.
  if (r.gaps.length) { const better = A.assess(scope, Object.assign({}, answers, { [r.gaps[0].id]: "yes" })); assert.ok(A.RANK[better.level] >= A.RANK[r.level]); }
  // Statements outside the scope are never asked and never in the plan.
  r.plan.forEach((p) => { const c = K.CHECKS.find((x) => x.id === p.id); assert.ok(!c.needs || scope[c.needs]); });
}

// The example gives the result described in the tour.
const ex = A.assess(K.EXAMPLE.scope, K.EXAMPLE.answers);
assert.ok(ex.level === "red" && ex.base === "amber" && ex.yes === 17 && ex.total === 24 && ex.plan[0].id === "a3" && ex.backups.length === 1);

// Other frameworks: every control and backups has an entry for every framework, and the six NIST jobs are all listed.
const FW = Object.keys(K.FRAMEWORKS);
assert.deepStrictEqual(FW, ["steps", "caf", "nist", "cis", "iso", "e8", "nis2"]);
Object.keys(K.CONTROLS).concat("backups").forEach((c) => FW.forEach((f) => assert.ok(typeof K.MAP[c][f] === "string" && K.MAP[c][f].length > 5, c + " " + f)));
assert.deepStrictEqual(K.BEYOND.map((b) => b.fn), ["Govern", "Identify", "Protect", "Detect", "Respond", "Recover"]);
assert.ok(/^PR\.AA/.test(K.MAP.access.nist) && /^PR\.PS/.test(K.MAP.config.nist) && /PR\.DS-11/.test(K.MAP.backups.nist) && /^8\.7/.test(K.MAP.malware.iso) && /^8\.8/.test(K.MAP.updates.iso) && /^10 /.test(K.MAP.malware.cis));
assert.ok(/Restrict Microsoft Office macros/.test(K.MAP.config.e8) && /4\.4 and 4\.5/.test(K.MAP.firewalls.cis) && /^\(c\)/.test(K.MAP.backups.nis2) && /\(j\) Multi-factor/.test(K.MAP.access.nis2) && K.MAP.firewalls.e8 === "No direct match");
const fwNone = A.frameworkAgent(null), fwEx = A.frameworkAgent(ex), fwGood = A.frameworkAgent(A.assess(ALL, Object.assign(every("yes"), { b1: "yes", b2: "yes" })));
assert.ok(fwNone.length === 6 && fwNone.slice(0, 5).every((x) => x.status === "none") && fwNone[5].status === "gaps");
assert.ok(fwEx.find((x) => x.id === "updates").status === "full" && fwEx.find((x) => x.id === "access").status === "gaps" && fwEx.find((x) => x.id === "access").yes === 3 && fwEx[5].yes === 1);
assert.ok(fwGood.every((x) => x.status === "full"));
assert.strictEqual(A.frameworkAgent(A.assess({ mobiles: true }, {})).find((x) => x.id === "firewalls").status, "none", "no firewall statements apply without computers or a router");

// Deadline agent: 14 days, across month and year ends and a leap day.
const d = (a, b) => A.deadlineAgent(a, b);
assert.strictEqual(d("2026-12-15", "2026-12-25").due, "2026-12-29");
assert.strictEqual(d("2026-12-25", "2026-12-25").due, "2027-01-08");
assert.strictEqual(d("2028-02-20", "2028-02-21").due, "2028-03-05");
assert.ok(d("2026-12-15", "2026-12-25").left === 4 && d("2026-12-11", "2026-12-25").left === 0 && /today/.test(d("2026-12-11", "2026-12-25").says));
assert.ok(d("2026-12-01", "2026-12-25").late && d("2026-12-01", "2026-12-25").colour === "red" && /10 day/.test(d("2026-12-01", "2026-12-25").says));
["", "yesterday", "2026-13-01", "2026-02-30", null, "<b>"].forEach((x) => assert.strictEqual(d(x, "2026-12-25").ok, false, String(x)));
assert.ok(!d("2027-01-01", "2026-12-25").ok && /future/.test(d("2027-01-01", "2026-12-25").says));

// Password agent: the three permitted ways, checked for every length from 0 to 30.
for (let length = 0; length <= 30; length++) [true, false].forEach((mfa) => [true, false].forEach((denyList) =>
  assert.strictEqual(A.passwordAgent({ length, mfa, denyList }).ok, length >= 12 || (length >= 8 && (mfa || denyList)), `${length} ${mfa} ${denyList}`)));
assert.ok(!A.passwordAgent({ length: 7, mfa: true, denyList: true }).ok && !A.passwordAgent(null).ok && !A.passwordAgent({ length: "abc" }).ok && !A.passwordAgent({ length: -5 }).ok);
assert.ok(A.passwordAgent({ length: "12" }).ok && !A.passwordAgent({ length: 8, mfa: "yes" }).ok);

// Wording: no result claims a pass, a certificate or safety; the app says it is unofficial.
Object.values(A.LEVELS).forEach((l) => assert.ok(!/\b(pass|passed|certified|compliant|safe|secure)\b/i.test(l.label), l.label));
assert.ok(/not a certificate/.test(A.LEVELS.green.says));
const app = fs.readFileSync(path.join(__dirname, "../js/app.js"), "utf8");
assert.ok(/not an official mapping/.test(app) && /does not mean you meet the other framework/.test(app));
assert.ok(/not connected to the National Cyber Security Centre or IASME/.test(app) && /Only a Certification Body can assess you/.test(app));
assert.ok(!/type="password"/.test(app), "the app never asks for a password");

// Privacy: the app's own code has no way to send data, and both pages carry the security policy.
fs.readdirSync(path.join(__dirname, "../js")).forEach((f) => assert.ok(!/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage/.test(fs.readFileSync(path.join(__dirname, "../js", f), "utf8")), f));
["index.html", "guide.html"].forEach((f) => assert.ok(fs.readFileSync(path.join(__dirname, "..", f), "utf8").includes("Content-Security-Policy"), f));

// Both videos and their cover pictures are stored in the app.
const page = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const media = [...page.matchAll(/(?:<source src|poster)="([^"]+)"/g)].map((m) => m[1]);
assert.strictEqual(media.length, 4);
media.forEach((f) => assert.ok(fs.existsSync(path.join(__dirname, "..", f)), f));

// The version is the same everywhere it is written.
const v = /version: "([\d.]+)"/.exec(fs.readFileSync(path.join(__dirname, "../js/config.js"), "utf8"))[1];
assert.ok(fs.readFileSync(path.join(__dirname, "../CITATION.cff"), "utf8").includes("\nversion: " + v));
assert.ok(page.includes("v" + v));
assert.strictEqual(JSON.parse(fs.readFileSync(path.join(__dirname, "../.zenodo.json"), "utf8")).version, v);

console.log("All Essentials-Sentinel tests passed.");
