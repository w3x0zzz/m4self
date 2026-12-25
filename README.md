# m4self

**A private, local-first personal planner for Android.**

A minimal AMOLED interface with liquid-metal accents, a customizable color palette, horizontal touch gestures and short, fluid transitions. Plan your day, manage your goals, and keep track of your money — with local planner storage and an optional cloud assistant.

[Download the latest Android APK](https://github.com/w3x0zzz/m4self/releases) · [Open the web edition](https://w3x0zzz.github.io/m4self/)

## Features

- **Local profile:** optional name, focus, goal and response style; no email, account, or server. One local profile per installation.

- **Daily planning:** tasks, calendar events, goals with milestones, and a compact dashboard.
- **Personal finance:** income, expenses, budgets, savings, and UAH / USD / EUR support with manually managed exchange rates.
- **Wishlist:** priorities, target prices, savings progress, and manual price history.
- **Focus areas:** studies, exams, architectural drawing, freelance work, content creation, and streaming.
- **Private journal:** entries stored locally, excluded from AI context and reports by default.
- **Assistant:** compact in-app cloud chat with first-message browser authorization; no model download or manual API key. Suggested planner changes require confirmation unless explicit reversible scheduling automation is enabled.
- **Local profile:** personal details, progress overview, a device-stored avatar cropped and re-encoded as a small JPEG, and immediate access to settings. Profile photos are never sent to the assistant.
- **Voice input:** Russian on-device Android speech recognition where supported (Android 12+ with the local language pack). Microphone permission is requested only when using voice; the transcript is editable and not sent automatically. No remote speech fallback.
- **Android widget:** a translucent schedule card with a live clock, date, current/next event and task/goal counts. Event titles are opt-in and all planner details are hidden when a PIN is enabled. The local widget snapshot is encrypted; event refreshes are subject to Android scheduling limits.
- **Backups:** portable JSON export/import with a recoverable pre-import copy, plus optional text and calendar exports.

The application interface is currently in Russian and uses the bundled Manrope font (SIL Open Font License 1.1). This repository documentation is in English.

## Privacy and security

The planner works offline. Optional cloud chat uses a separate Pollinations account, HTTPS and an encrypted device token. Only messages and explicitly approved aggregate reports are sent; local planner records and diary stay on the device. WebView network loads are blocked. No analytics SDK is included.

Starting with alpha 0.05, planner records and the pre-import recovery copy are encrypted using **AES-256-GCM**, with an app-bound key generated in the Android Keystore. Previous versions' browser storage is moved to the encrypted vault and removed from active WebView storage only after a successful read-back. Errors do not silently create an empty replacement. The optional PIN uses a salted PBKDF2 verifier; PIN-protected screens block ordinary screenshots and recent-app previews, and lock again after a minute away from the app. A short in-session cooldown follows repeated failed unlock attempts.

The Android Keystore key is device/app-installation bound. **Deleting app data or uninstalling can permanently destroy access to the encrypted records.** Keep a private backup before upgrading or changing devices. Exported JSON and text files are not encrypted; their destination and handling are your responsibility. The PWA uses browser-local storage and does **not** have the Android encrypted vault or screenshot protection. Historical plaintext remnants from versions before alpha 0.05 cannot be guaranteed to be erased from flash storage. Rooted or compromised devices, malicious accessibility services, and access to an already-unlocked app are outside the protection guarantees. This is an alpha project, not an independently audited security product.

## Install

1. Download the APK from [Releases](https://github.com/w3x0zzz/m4self/releases).
2. Open it on an Android 8.0+ ARM64 device. Android may ask whether to allow your browser or file manager to install this app.
3. Open the assistant and tap “Установить ИИ”; the verified model downloads into private app storage automatically. Existing models remain installed. Optional file import remains available in settings.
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
- Android cloud chat uses Pollinations device authorization, encrypted token storage, zero-budget authorization, and the official free text model catalog. Planner data stays local; financial summaries are reviewed before sending.
- Native private data remain in the encrypted device vault. No personal data or API secrets are included in source or releases.

### Alpha 0.08 build 16
Cloud authentication requires an eligible account, a zero budget, no paid balance and available free credit/models. No payment or paid fallback. Provider availability and live authentication are not guaranteed. Integration tests simulate the cloud bridge. The device authorization flow retries temporary network failures and saves the issued token before checking access; all generation requests still check the zero-budget and free-model restrictions.
