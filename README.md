# m4self

**A private, local-first personal planner for Android.**

A minimal AMOLED interface with liquid-metal accents, a customizable color palette, and short, fluid transitions. Plan your day, manage your goals, and keep track of your money — without an account or a cloud backend.

[Download the latest Android APK](https://github.com/w3x0zzz/m4self/releases) · [Open the web edition](https://w3x0zzz.github.io/m4self/)

## Features

- **Local profile:** optional name, focus, goal and response style; no email, account, or server. One local profile per installation.

- **Daily planning:** tasks, calendar events, goals with milestones, and a compact dashboard.
- **Personal finance:** income, expenses, budgets, savings, and UAH / USD / EUR support with manually managed exchange rates.
- **Wishlist:** priorities, target prices, savings progress, and manual price history.
- **Focus areas:** studies, exams, architectural drawing, freelance work, content creation, and streaming.
- **Private journal:** entries stored locally, excluded from AI context and reports by default.
- **On-device assistant:** optional Qwen3 0.6B or 1.7B, running natively through llama.cpp. The assistant installs a verified model directly on request, and supports optional offline file import. Suggested events, tasks, goals, expenses and wishlist records require explicit confirmation. Simple explicit scheduling commands also work without model weights.
- **Voice input:** Russian on-device Android speech recognition where supported (Android 12+ with the local language pack). Microphone permission is requested only when using voice; the transcript is editable and not sent automatically. No remote speech fallback.
- **Android widget:** a translucent schedule card with a live clock, date, current/next event and task/goal counts. Event titles are opt-in and all planner details are hidden when a PIN is enabled. The local widget snapshot is encrypted; event refreshes are subject to Android scheduling limits.
- **Backups:** portable JSON export/import with a recoverable pre-import copy, plus optional text and calendar exports.

The application interface is currently in Russian and uses the bundled Manrope font (SIL Open Font License 1.1). This repository documentation is in English.

## Privacy and security

The Android app is designed to work offline. It has no account system, analytics SDK, or server-side storage. Internet permission is used only for an explicitly requested, HTTPS model download from the official model host. All chat inference, planner data and speech remain local; WebView network loads are blocked.

Starting with alpha 0.05, planner records and the pre-import recovery copy are encrypted using **AES-256-GCM**, with an app-bound key generated in the Android Keystore. Previous versions' browser storage is moved to the encrypted vault and removed from active WebView storage only after a successful read-back. Errors do not silently create an empty replacement. The optional PIN uses a salted PBKDF2 verifier; PIN-protected screens block ordinary screenshots and recent-app previews, and lock again after a minute away from the app. A short in-session cooldown follows repeated failed unlock attempts.

The Android Keystore key is device/app-installation bound. **Deleting app data or uninstalling can permanently destroy access to the encrypted records.** Keep a private backup before upgrading or changing devices. Exported JSON and text files are not encrypted; their destination and handling are your responsibility. The PWA uses browser-local storage and does **not** have the Android encrypted vault or screenshot protection. Historical plaintext remnants from versions before alpha 0.05 cannot be guaranteed to be erased from flash storage. Rooted or compromised devices, malicious accessibility services, and access to an already-unlocked app are outside the protection guarantees. This is an alpha project, not an independently audited security product.

## Install

1. Download the matching APK, or the APK + Qwen AI ZIP kit, from [Releases](https://github.com/w3x0zzz/m4self/releases). Extract the ZIP before installation.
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

Active development: manual exchange rates and prices, in-app reminders only, no cloud synchronization, no automatic price monitoring, and no built-in encrypted backup file format. Qwen availability and speed depend on device memory and the imported model. Voice recognition depends on the device’s local Russian speech support. Weather, alarms, cloud profiles, and multiple isolated profiles on one installation are not yet implemented.


## Alpha 0.08

The home focus card links to an upcoming event or a priority task. Finance and statistics show daily closing balances over 7, 30 or 90 days. Missing exchange rates are flagged. The assistant calculates task counts, daily plans and balances directly from local records. With optional auto-save enabled, up to eight explicit scheduling commands can be saved together. Duplicate batches are rejected. Session undo is available until records change. Generative model drafts and financial actions still require confirmation.

Maintenance build (alpha 0.08, Android build 14): compact labels and empty states, collapsible export and learning controls, single-use confirmed AI drafts, form validation before persistence, and cached widget updates.

### Online utilities (alpha 0.08 maintenance build 15)
- Android fetches official daily reference rates (UAH/USD/EUR) from the National Bank of Ukraine over HTTPS; the last successful rate is retained when offline. Rates are not cash-exchange quotes.
- Nearby exchanges open in Google Maps, which manages location permission itself.
- Import CSV/TSV/XLSX (first sheet) or paste a transaction table from a bank statement. Review signed amounts and currencies before saving; repeated rows are detected by matching transaction fields. Imported movements are not a verified bank account balance. PDF and direct bank sign-in are not supported.
- For cloud conversation, Android supports the TryFlama chat API using a user-created free key, stored in the native encrypted vault (not in web storage or backups). The response is shown within m4self. Only cloud chat turns are sent as context. Finance summaries are opt-in, reviewed before sending, and contain monthly per-currency totals, not merchant descriptions or diary. The optional local model remains available under a collapsed section.
- Native private data remain in the encrypted device vault. No personal data or API secrets are included in source or releases.

### Alpha 0.08 build 16
Cloud chat requires a free account and personal API key from https://ai.tryflama.com/token; no card, API key, or private planner records are included in source or APK. External requests are opt-in and may be retained by the provider under its terms. No automatic financial-data sharing. API availability depends on the provider; no purchase or paid fallback. Provider live authentication needs a user key; integration checks use mocked responses.
