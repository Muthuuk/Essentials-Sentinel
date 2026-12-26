/* knowledge.js - everything Essentials-Sentinel "knows". No logic here: only lists that a person can read and correct.
 *
 * Source: Cyber Essentials: Requirements for IT Infrastructure v3.3 (National Cyber Security Centre, in force from
 * 27 April 2026) and IASME's notice of the April 2026 changes. The statements below are the author's plain-language
 * summary. They are not the official question set, and the official documents always take priority.
 *
 *   SCOPE      what the organisation has; this decides which statements apply
 *   CONTROLS   the five technical controls
 *   CHECKS     the statements, each with why it matters and how to fix it
 *   BACKUPS    two recommended statements that are not part of the certificate
 *   FRAMEWORKS, MAP, BEYOND   how the five controls line up with other frameworks, and what those add
 *   EXAMPLE    a made-up small firm for trying the app
 */
(function (global) {
  "use strict";
  const K = {};
  K.LAST_CHECKED = "25 December 2026";
  K.VERSION_OF_RULES = "Requirements for IT Infrastructure v3.3 (April 2026)";

  K.SCOPE = {
    computers: { label: "Laptops and desktop computers", user: true },
    mobiles: { label: "Phones and tablets used for work email or files, including personal ones", user: true },
    home: { label: "People who work from home" },
    cloud: { label: "Cloud services: online email, file storage, accounts, or any online service that holds your data" },
    router: { label: "An office router or firewall that you provide" },
    servers: { label: "Servers of your own" },
  };
  K.SCOPE_NOTES = {
    cloud: "Cloud services that hold your data are always in scope. They cannot be left out.",
    home: "Devices used for work at home are in scope. A home router supplied by the internet provider is not, so each device needs its own firewall switched on.",
    mobiles: "Personal phones and tablets are in scope if they reach work email or files. A phone used only for calls, texts or a sign-in code app is not.",
    nouser: "A scope with no user devices is not acceptable. Add the computers or phones that people work on.",
  };

  K.CONTROLS = {
    firewalls: { label: "Firewalls", plain: "A barrier between your devices and the internet" },
    config: { label: "Secure configuration", plain: "Devices set up so that only what is needed is switched on" },
    updates: { label: "Security update management", plain: "Software kept up to date" },
    access: { label: "User access control", plain: "The right people, with the right access, signing in safely" },
    malware: { label: "Malware protection", plain: "Protection against harmful software" },
  };

  /* needs:    a SCOPE item; the statement is asked only when that item is ticked.
   * autofail: true where IASME's April 2026 notice says that not meeting it fails the whole assessment. */
  K.CHECKS = [
    { id: "f1", control: "firewalls", needs: "router", text: "Every office internet connection goes through a router or firewall that is switched on.",
      why: "The firewall blocks unwanted connections from the internet before they reach your devices.", fix: "Check that the firewall in your router is switched on. Ask your internet provider or IT supplier if you are not sure." },
    { id: "f2", control: "firewalls", needs: "router", text: "The router's default administrator password has been changed to a strong one that is used nowhere else.",
      why: "Default passwords are published on the internet and are the first thing an attacker tries.", fix: "Sign in to the router's settings page and change the administrator password. Keep it in a password manager." },
    { id: "f3", control: "firewalls", needs: "router", text: "The router's settings page cannot be reached from the internet. If it must be, it is protected by two-step sign-in, or by a list of approved addresses with a well-managed password.",
      why: "A settings page open to the internet lets anyone try to take over your network.", fix: "Switch off \"remote administration\" on the router unless there is a written business reason to keep it." },
    { id: "f4", control: "firewalls", needs: "router", text: "Incoming connections are blocked unless an authorised person has approved each one and written down why. Rules that are no longer needed are removed.",
      why: "Every opening in the firewall is a way in. Old openings are often forgotten.", fix: "List the router's \"port forwarding\" or inbound rules. Remove any that nobody can explain, and record who approved the rest." },
    { id: "f5", control: "firewalls", needs: "computers", text: "Every laptop and computer has its own built-in firewall switched on.",
      why: "At home, in a café or in a hotel, the device's own firewall is the only one protecting it.", fix: "Switch on the firewall in Windows Security or in macOS Network settings on every computer." },

    { id: "s1", control: "config", text: "Accounts that are not needed, such as guest accounts and old administrator accounts, have been removed or switched off.",
      why: "Forgotten accounts are not watched by anyone, so misuse goes unnoticed.", fix: "Review the accounts on every device and service. Remove or disable any that nobody uses." },
    { id: "s2", control: "config", text: "Default or easily guessed passwords have been changed on every device and account.",
      why: "New devices often arrive with a password such as \"admin\".", fix: "Change the password on each new device before it is used, including printers and cameras." },
    { id: "s3", control: "config", text: "Software and services that are not needed have been removed or switched off.",
      why: "Every extra program is something else that can have a weakness.", fix: "Uninstall programs nobody uses, and switch off features such as file sharing where they are not needed." },
    { id: "s4", control: "config", text: "Files do not run automatically when a USB stick is plugged in or a file is downloaded.",
      why: "Auto-run lets harmful software start without anyone choosing to open it.", fix: "Switch off AutoPlay and AutoRun in the device settings." },
    { id: "s5", control: "config", text: "Every device locks when left, and needs a PIN of at least 6 characters, a password, or a fingerprint or face to unlock. Wrong guesses are limited to 10.",
      why: "A lost or stolen device that opens without a PIN gives away everything on it.", fix: "Set a screen lock on every device. Leave the maker's limit on wrong guesses switched on." },

    { id: "u1", control: "updates", text: "All software is licensed and still supported by its maker. This includes operating systems, apps, phones and the router.",
      why: "Unsupported software no longer receives fixes, so known weaknesses stay open for good.", fix: "List the operating system version on every device and check each maker's support dates." },
    { id: "u2", control: "updates", autofail: true, text: "High-risk and critical updates to operating systems, and to router or firewall firmware, are installed within 14 days of release.",
      why: "Attackers start using a published weakness within days.", fix: "Switch on automatic updates for Windows, macOS, phones and tablets. Check the router for firmware updates every month." },
    { id: "u3", control: "updates", autofail: true, text: "High-risk and critical updates to apps, including web browsers and their extensions, are installed within 14 days of release.",
      why: "Browsers and office apps handle files from strangers, so they are attacked most.", fix: "Switch on automatic updates in every app and browser. Remove extensions nobody needs." },
    { id: "u4", control: "updates", text: "Automatic updates are switched on wherever the software offers them.",
      why: "People forget. Automatic updates do not.", fix: "Check the update setting on each device and in each main app." },
    { id: "u5", control: "updates", text: "Software that is no longer supported has been removed, or the device running it has been cut off from the internet.",
      why: "One old computer can be the way in to everything else.", fix: "Replace or upgrade unsupported devices. If one must stay, put it on a separate network with no internet." },

    { id: "a1", control: "access", text: "There is a process to approve new user accounts, and each person signs in with their own account.",
      why: "Shared accounts make it impossible to know who did what, or to remove one person's access.", fix: "Give every person their own account, and decide who approves new ones." },
    { id: "a2", control: "access", text: "Accounts are switched off promptly when someone leaves or no longer needs them.",
      why: "A leaver's account that still works is an open door.", fix: "Add \"switch off accounts\" to your leaver checklist, and review all accounts every few months." },
    { id: "a3", control: "access", needs: "cloud", autofail: true, text: "Two-step sign-in (multi-factor authentication) is switched on for every cloud service that offers it, for every user.",
      why: "A stolen password alone is then not enough to get in. Most account take-overs are stopped by this one step.", fix: "List every cloud service you use. Switch on two-step sign-in in each one, for all users, whether it is free or paid for." },
    { id: "a4", control: "access", text: "Two-step sign-in is used on all administrator accounts and on any account that can be reached from the internet.",
      why: "Administrator accounts can change everything, so they are the main target.", fix: "Switch on two-step sign-in for every administrator account first." },
    { id: "a5", control: "access", text: "Administrator accounts are used only for administrator work, never for email or browsing the web.",
      why: "If harmful software runs while you are signed in as an administrator, it gets full control.", fix: "Give each administrator a second, ordinary account for daily work." },
    { id: "a6", control: "access", text: "Passwords are protected in one of three ways: two-step sign-in, or at least 12 characters, or at least 8 characters with common passwords blocked. Wrong guesses are limited.",
      why: "Short, common passwords are guessed by programs in seconds.", fix: "Set the minimum length in each service, and encourage three random words and a password manager. Do not force regular changes." },

    { id: "m1", control: "malware", needs: "computers", text: "Every Windows and Mac computer has anti-malware software switched on and updating itself, or runs only approved apps.",
      why: "Anti-malware stops known harmful software before it runs.", fix: "Check that Microsoft Defender, or the product you use, is on and up to date on every computer." },
    { id: "m2", control: "malware", needs: "computers", text: "The protection stops harmful software from running and blocks connections to harmful websites.",
      why: "Most harmful software now arrives through web links.", fix: "Switch on web protection in the anti-malware product or the browser's safe-browsing setting." },
    { id: "m3", control: "malware", needs: "mobiles", text: "Phones and tablets can install apps only from the official app store or from a list you have approved.",
      why: "Apps from elsewhere are not checked by anyone.", fix: "Leave \"install unknown apps\" switched off, and do not use phones whose protections have been removed." },
  ];

  K.BACKUPS = [
    { id: "b1", text: "Important data is copied regularly to another device or to cloud storage.", fix: "Switch on automatic backup for your important files, and try restoring one file." },
    { id: "b2", text: "External backup drives are unplugged when they are not making a backup.", fix: "Unplug backup drives after each backup, so that an attack cannot reach them." },
  ];

  /* ---------- other frameworks ---------- */
  /* An indicative guide written for this app. It is not an official crosswalk from any of the bodies named.
   * The names and numbers were checked against published lists of each framework on 26 December 2026. */
  K.FRAMEWORKS_CHECKED = "26 December 2026";
  K.FRAMEWORKS = {
    steps: { label: "NCSC 10 Steps to Cyber Security", where: "UK", note: "Guidance for medium and large organisations." },
    caf: { label: "NCSC Cyber Assessment Framework v4.0", where: "UK", note: "Used for essential services, government and the NHS." },
    nist: { label: "NIST Cybersecurity Framework 2.0", where: "US", note: "Six functions: Govern, Identify, Protect, Detect, Respond, Recover." },
    cis: { label: "CIS Critical Security Controls v8.1", where: "Global", note: "Eighteen prioritised groups of safeguards." },
    iso: { label: "ISO/IEC 27001:2022, Annex A", where: "Global", note: "The international standard for managing information security." },
    e8: { label: "Essential Eight", where: "Australia", note: "Eight strategies from the Australian Signals Directorate." },
    nis2: { label: "NIS2 Directive, Article 21(2)", where: "EU", note: "Law for essential and important organisations in the EU." },
  };
  K.MAP = {
    firewalls: { steps: "Architecture and configuration", caf: "B4 System security", nist: "PR.IR Technology infrastructure resilience", cis: "4 Secure configuration (4.4 and 4.5 firewalls); 12 Network infrastructure management", iso: "8.20 Networks security; 8.22 Segregation of networks", e8: "No direct match", nis2: "(g) Basic cyber hygiene" },
    config: { steps: "Architecture and configuration", caf: "B4.b Secure configuration", nist: "PR.PS Platform security", cis: "4 Secure configuration of assets and software", iso: "8.9 Configuration management", e8: "User application hardening; Restrict Microsoft Office macros", nis2: "(g) Basic cyber hygiene" },
    updates: { steps: "Vulnerability management", caf: "B4.d Vulnerability management", nist: "PR.PS Platform security; ID.RA Risk assessment", cis: "7 Continuous vulnerability management; 2 Inventory of software", iso: "8.8 Management of technical vulnerabilities", e8: "Patch applications; Patch operating systems", nis2: "(e) Vulnerability handling and disclosure" },
    access: { steps: "Identity and access management", caf: "B2 Identity and access control", nist: "PR.AA Identity management, authentication and access control", cis: "5 Account management; 6 Access control management", iso: "5.15 to 5.18 Access and identity; 8.2 Privileged access; 8.5 Secure authentication", e8: "Multi-factor authentication; Restrict administrative privileges", nis2: "(i) Access control policies; (j) Multi-factor authentication" },
    malware: { steps: "Architecture and configuration", caf: "B4 System security", nist: "PR.PS Platform security; DE.CM Continuous monitoring", cis: "10 Malware defences", iso: "8.7 Protection against malware", e8: "Application control", nis2: "(g) Basic cyber hygiene" },
    backups: { steps: "Data security", caf: "B5 Resilient networks and systems", nist: "PR.DS Data security (PR.DS-11 backups)", cis: "11 Data recovery", iso: "8.13 Information backup", e8: "Regular backups", nis2: "(c) Backup management" },
  };
  // What the wider frameworks ask for that Cyber Essentials does not, set out by the six functions of the NIST framework.
  K.BEYOND = [
    { fn: "Govern", covered: "Not covered", colour: "grey", text: "A named owner for cyber risk, a policy, and checks on suppliers." },
    { fn: "Identify", covered: "Partly", colour: "amber", text: "Cyber Essentials asks you to define your scope. The wider frameworks also ask for a full list of devices, software and data, and a risk assessment." },
    { fn: "Protect", covered: "Mostly", colour: "green", text: "This is where the five controls sit. The wider frameworks add staff training, encryption and backups." },
    { fn: "Detect", covered: "Not covered", colour: "grey", text: "Keeping logs and watching for signs of an attack." },
    { fn: "Respond", covered: "Not covered", colour: "grey", text: "A written plan for what to do in an incident, and practising it." },
    { fn: "Recover", covered: "Not covered", colour: "grey", text: "Tested backups and a plan to get services running again." },
  ];

  K.ANSWERS = { yes: "Yes", no: "No", unsure: "Not sure" };

  // A made-up ten-person firm with a few typical gaps, one of them an automatic fail.
  K.EXAMPLE = { name: "Harbour Street Surveyors (made-up)", scope: { computers: true, mobiles: true, home: true, cloud: true, router: true, servers: false },
    answers: { f1: "yes", f2: "yes", f3: "unsure", f4: "no", f5: "yes", s1: "no", s2: "yes", s3: "yes", s4: "unsure", s5: "yes", u1: "yes", u2: "yes", u3: "yes", u4: "yes", u5: "yes",
      a1: "yes", a2: "no", a3: "no", a4: "yes", a5: "no", a6: "yes", m1: "yes", m2: "yes", m3: "yes", b1: "yes", b2: "no" } };

  K.SOURCES = [
    ["Ramachandran, M. (2026) Guide to AI for Cybersecurity, Volume 1, Chapters 8 and 9. Springer", "https://link.springer.com/", "The idea behind the app"],
    ["National Cyber Security Centre: Cyber Essentials: Requirements for IT Infrastructure v3.3 (April 2026)", "https://www.ncsc.gov.uk/files/cyber-essentials-requirements-for-it-infrastructure-v3-3.pdf", "The five controls, the numbers and the scope rules"],
    ["IASME: Important update: changes to Cyber Essentials for April 2026", "https://iasme.co.uk/articles/important-update-changes-to-cyber-essentials-for-april-2026/", "Which gaps fail the whole assessment"],
    ["National Cyber Security Centre: Cyber Essentials", "https://www.ncsc.gov.uk/cyberessentials/overview", "About the scheme and how to apply"],
    ["National Cyber Security Centre: Cyber Assessment Framework v4.0, and 10 Steps to Cyber Security", "https://www.ncsc.gov.uk/collection/cyber-assessment-framework", "Other frameworks: UK"],
    ["National Institute of Standards and Technology: Cybersecurity Framework 2.0", "https://www.nist.gov/cyberframework", "Other frameworks: US"],
    ["Center for Internet Security: CIS Critical Security Controls v8.1", "https://www.cisecurity.org/controls", "Other frameworks: global"],
    ["ISO/IEC 27001:2022 Information security management systems", "https://www.iso.org/standard/27001", "Other frameworks: global"],
    ["Australian Signals Directorate: Essential Eight", "https://www.cyber.gov.au/business-government/asds-cyber-security-frameworks/essential-eight", "Other frameworks: Australia"],
    ["Directive (EU) 2022/2555 (NIS2), Article 21", "https://eur-lex.europa.eu/eli/dir/2022/2555/oj", "Other frameworks: EU"],
  ];

  if (typeof module !== "undefined" && module.exports) module.exports = K;
  global.ESKnowledge = K;
})(typeof window !== "undefined" ? window : globalThis);
