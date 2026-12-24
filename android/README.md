# m4self Android APK

Native Android Activity with bundled offline web assets (WebView); no network permission. External shopping links open in the system browser. JSON backup import and export use Android's document picker. The WebView and PWA have distinct local storage; use JSON export/import to transfer data. PIN remains an interface lock, not encryption.

Build with Android SDK (platform 35 recommended), JDK, Node.js, Python 3 and installed Android build tools: `bash android/build.sh`. Output: `android/out/m4self.apk`. GitHub Actions builds and verifies the APK. The first public test release uses a temporary signing key; subsequent differently signed builds require backing up data, uninstalling the old build, and reinstalling. Never publish or commit private signing keys. For stable updates configure a private release keystore outside this repository.

## Alpha 0.01 · local Qwen

The ARM64 APK builds llama.cpp at tag b6000 (MIT); weights are not embedded. Use the assistant to download and install Qwen3 0.6B Q4 (397 MB) or 1.7B Q4 (1.28 GB) directly; optional manual import remains available. SHA-256 validates both exact public model files before import. Import needs free space for the private copy; the original can be removed after a successful import. Internet permission is limited by app code to a user-initiated HTTPS model download; no cloud inference or accounts. The model runs CPU-only with a bounded context; performance depends on phone and free memory. The context switch controls whether the current read-only planner report is passed. The diary and PIN hash are excluded. Model responses may be incorrect and never execute changes. Model inference on Samsung A55 still requires device testing.

## Alpha 0.02

Streamed answers and a short local, non-persisted session history; switching planner context off also omits history from the model prompt. Task and goal proposal mode accepts only validated allowlisted drafts. Nothing is written until the normal edit form is saved by the user. If a small model cannot format a valid draft, its answer can be transferred into a manual draft with an empty title. Model imports and generation support cancellation. JSON import validates and previews counts, stores one local pre-import recovery copy, and supports undo or deleting that recovery copy. Releases must use the same private signing certificate as v0.1.3 and alpha 0.01.
