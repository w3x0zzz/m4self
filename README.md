# m4self

**A private, local-first personal planner for Android.**

A minimal AMOLED interface with liquid-metal accents, a customizable color palette, horizontal touch gestures and short, fluid transitions. Plan your day, manage your goals, and keep track of your money — with local planner storage and an offline assistant.

[Download the latest Android APK](https://github.com/w3x0zzz/m4self/releases) · [Open the web edition](https://w3x0zzz.github.io/m4self/)

## Features

- **Local profile:** optional name, focus, goal and response style; no email, account, or server. One local profile per installation.

- **Daily planning:** tasks, calendar events, goals with milestones, and a compact dashboard.
- **Personal finance:** income, expenses, budgets, savings, and UAH / USD / EUR support with manually managed exchange rates.
- **Wishlist:** priorities, target prices, savings progress, and manual price history.
- **Focus areas:** studies, exams, architectural drawing, freelance work, content creation, and streaming.
- **Private journal:** entries stored locally, excluded from AI context and reports by default.
- **Assistant:** compact offline chat with Qwen3 1.7B Q4_K_M; a one-time verified 1.28 GB download, no account or API key. Suggested planner changes require confirmation unless explicit reversible scheduling automation is enabled.
- **Local profile:** personal details, progress overview, a device-stored avatar cropped and re-encoded as a small JPEG, and immediate access to settings. Profile photos are never sent to the assistant.
- **Voice input:** Russian on-device Android speech recognition where supported (Android 12+ with the local language pack). Microphone permission is requested only when using voice; the transcript is editable and not sent automatically. No remote speech fallback.
- **Android widget:** a translucent schedule card with a live clock, date, current/next event and task/goal counts. Event titles are opt-in and all planner details are hidden when a PIN is enabled. The local widget snapshot is encrypted; event refreshes are subject to Android scheduling limits.
- **Backups:** portable JSON export/import with a recoverable pre-import copy, plus optional text and calendar exports.

The application interface is currently in Russian and uses the bundled Manrope font (SIL Open Font License 1.1). This repository documentation is in English.

## Privacy and security

The planner and assistant work offline after the model download. No cloud inference endpoint or account authentication is included. Chat, planner data and diary stay on the device. Legacy cloud tokens are removed locally during upgrade. WebView network loads are blocked. No analytics SDK is included.

Starting with alpha 0.05, planner records and the pre-import recovery copy are encrypted using **AES-256-GCM**, with an app-bound key generated in the Android Keystore. Previous versions' browser storage is moved to the encrypted vault and removed from active WebView storage only after a successful read-back. Errors do not silently create an empty replacement. The optional PIN uses a salted PBKDF2 verifier; PIN-protected screens block ordinary screenshots and recent-app previews, and lock again after a minute away from the app. A short in-session cooldown follows repeated failed unlock attempts.

The Android Keystore key is device/app-installation bound. **Deleting app data or uninstalling can permanently destroy access to the encrypted records.** Keep a private backup before upgrading or changing devices. Exported JSON and text files are not encrypted; their destination and handling are your responsibility. The PWA uses browser-local storage and does **not** have the Android encrypted vault or screenshot protection. Historical plaintext remnants from versions before alpha 0.05 cannot be guaranteed to be erased from flash storage. Rooted or compromised devices, malicious accessibility services, and access to an already-unlocked app are outside the protection guarantees. This is an alpha project, not an independently audited security product.

## Install

1. Download the APK from [Releases](https://github.com/w3x0zzz/m4self/releases).
2. Open it on an Android 8.0+ ARM64 device. Android may ask whether to allow your browser or file manager to install this app.
3. Open the assistant and send a message. The assistant offers a one-time, checksum-verified local model download (1.28 GB); the pending message resumes after installation. No manual model file is needed.
4. When updating a previously signed m4self installation, install over the existing app to preserve data. Do not uninstall just to resolve an update error without first exporting a backup.

For the PWA, open the [web edition](https://w3x0zzz.github.io/m4self/) in Chrome and use its install/add-to-home-screen option. The two editions have separate local storage.

## Development

- Vanilla JavaScript, CSS, and HTML; a native Java Android shell with llama.cpp for optional on-device inference.
- Run the web app locally: `python3 -m http.server 8765`, then open `http://localhost:8765/`.
- Run unit tests: `npm test`.
- Browser motion and PIN smoke tests: `tests/motion.cjs` (Playwright and Chrome; set `APP_URL` / `CHROMIUM_PATH` as needed).
- Android build: `bash android/native/build-native.sh` and `bash android/build.sh`, with an Android SDK/NDK and Java toolchain.
- Release APKs are signed outside the repository. Private signing keys, real planner data, exported backups, and model weights do not belong in Git.

## Current limitations

Active development: manual prices, no cloud synchronization or automatic price monitoring, and no encrypted backup-file format. Voice recognition depends on device speech support.


## Alpha 0.08

The home focus card links to an upcoming event or a priority task. Finance and statistics show daily closing balances over 7, 30 or 90 days. Missing exchange rates are flagged. The assistant calculates task counts, daily plans and balances directly from local records. With optional auto-save enabled, up to eight explicit scheduling commands can be saved together. Duplicate batches are rejected. Session undo is available until records change. Generative model drafts and financial actions still require confirmation.

Maintenance build (alpha 0.08, Android build 14): compact labels and empty states, collapsible export and learning controls, single-use confirmed AI drafts, form validation before persistence, and cached widget updates.

### Online utilities (alpha 0.08 maintenance build 15)
- Android fetches official daily reference rates (UAH/USD/EUR) from the National Bank of Ukraine over HTTPS; the last successful rate is retained when offline. Rates are not cash-exchange quotes.
- Nearby exchanges open in Google Maps, which manages location permission itself.
- Import CSV/TSV/XLSX (first sheet) or paste a transaction table from a bank statement. Review signed amounts and currencies before saving; repeated rows are detected by matching transaction fields. Imported movements are not a verified bank account balance. PDF and direct bank sign-in are not supported.
- Native private data remain in the encrypted device vault. No personal data or API secrets are included in source or releases.

### Alpha 0.08 build 20
Only Qwen3 1.7B Q4_K_M is offered. The Android app downloads the verified weights once after explicit approval and then runs inference locally. The pending message resumes after installation. No cloud AI, login, API keys, or manual model imports. Model output must be confirmed before saving records. Local model quality, RAM use and speed vary; real Samsung A55 testing remains necessary.

### Alpha 0.08 build 21
Swipe navigation uses one transform update per animation frame, preserves the header and navigation elements, and uses a short compositor-friendly slide. The bottom navigation retains its metallic appearance without live backdrop blur. Decorative animations do not overlap swipe transitions. Device-specific frame-rate measurements remain pending.

### Alpha 0.08 build 22
Finance category analytics display a lightweight donut chart for the selected month, direction and display currency. The total is in the center; tap a category to inspect its amount and share. Small categories are grouped when necessary, and unavailable exchange rates are flagged. No external chart libraries or sample data are included.

### Alpha 0.08 build 23
- One 4-column × 2-row Android widget with translucent layered glass styling. Launcher sizing varies; real-time wallpaper blur is not supported.
- Flexible daily plan suggests up to three priority tasks in available calendar gaps without saving or creating reminders. All-day events are shown separately.
- Savings what-if forecast uses the item currency and a hypothetical monthly contribution. It does not predict future prices.
- Portable backups use AES-256-GCM and PBKDF2-SHA256 (600,000 iterations), with random salt and IV. A separate password is required and cannot be recovered. Legacy unencrypted JSON backups remain importable with a warning.

### Alpha 0.08 build 24
The assistant uses an explicit m4self feature map, current bounded planner facts (including upcoming events), and recent conversation turns, including factual local replies. Common app questions are answered by a built-in factual guide instead of relying on model recall. Private finance-analysis turns are not carried into later prompts; diary, PIN, and avatars are excluded. The Qwen3 1.7B weights remain unchanged; sampling is less random. This is prompt and routing tuning, not model retraining.
