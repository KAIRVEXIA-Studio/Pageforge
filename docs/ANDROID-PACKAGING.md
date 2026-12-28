# Android package strategy — Kairvexia Studio

## Goal

Offer two clear editions:

- **Lite:** small Android app; AI models are not included.
- **Complete:** one user-facing installation flow that installs the app and automatically provisions both local AI models, without asking the user to download each model manually.

The current GitHub Pages site is a PWA, not an Android APK. The current AI modules download their dependencies and model weights at runtime from jsDelivr and Hugging Face. The browser cache is not a reliable substitute for an app-managed model store.

## Important size and delivery constraints

The current estimate is approximately 4.7 GB for the two model payloads (text + image); this must be re-measured from the exact pinned model revisions before release.

A normal APK is not a suitable container for this payload. Google Play's documented delivery limits include:
- up to 1.5 GB per Play Asset Delivery asset pack;
- up to 4 GB combined for modules plus install-time asset packs;
- up to 30 GB combined for on-demand or fast-follow asset packs.

Therefore, a Complete edition distributed through Google Play should use an Android App Bundle and split the model payload into multiple asset packs. The app can request the packs automatically as part of the Complete setup flow, show one combined progress screen, verify checksums, and only then mark the AI package ready. The user should not need to navigate separate download buttons.

For a direct APK download from the website, Play Asset Delivery is not available. A sideloaded build would need a separately hosted, app-managed model archive/download mechanism; it cannot honestly be described as all model bytes embedded in one ordinary APK. Do not publish a fake Complete APK that still downloads each model through the existing browser buttons.

## Android image-model compatibility finding (2026-12-28)

The current image model, prism-ml/bonsai-image-ternary-4B-mlx-2bit, is not yet a verified Android target. The official Diffusers.js project now lists Bonsai as a supported checkpoint and states that it loads model formats including MLX directly in browser/WebGPU pipelines. This corrects the earlier assumption that MLX format alone made the model Apple-only. However, official browser support does not establish stable execution in Android System WebView or on a specific mobile GPU. The site now runs a no-download WebGPU/model availability check on Android and, only if it passes, asks for explicit confirmation before a roughly 3.9 GB download. It uses CPU device mapping and model CPU offload to reduce GPU memory pressure. These measures do not reveal free GPU memory or guarantee successful generation. Do not bundle it in a Complete Android release until a physical Android test proves it works.

A community Android experiment surfaced during research uses SD-Turbo with ONNX Runtime WebGPU in a single APK, but its published weights are under a Stability AI non-commercial research license. This is not an acceptable default for a product that may later charge users. Treat it as a technical proof-of-concept only, not a model recommendation.

Diffusers.js also lists DreamLite Mobile, but the surfaced model card states CC BY-NC 4.0. Do not use it in a commercial-capable release without a separate licensing decision and permission.

**Required decision before selecting the image model:** identify an Android/WebGPU-compatible model with a license compatible with the intended use, verify its exact model files and total size, then test it on the Poco X7 Pro (or a representative Android device) for WebGPU availability, memory pressure, generation success, thermal behavior, and persistent local storage. If no suitable permissive model passes, ship the Lite edition and keep image generation disabled on Android rather than silently falling back to a paid server.

## Required implementation architecture

1. **Native Android shell:** migrate the web UI into a Capacitor Android project, keeping the existing Supabase authentication and account-scoped data behavior.
2. **Pinned model manifests:** pin exact model repository revisions, filenames, byte sizes, licenses, and SHA-256 checksums. Recalculate the 4.7 GB estimate from the manifest.
3. **Model storage adapter:** store model files in app-private persistent storage or Play Asset Delivery locations. Do not rely on browser Cache API eviction behavior.
4. **Text inference adapter:** configure Transformers.js to use local model files through its local-model path or a controlled fetch adapter and disable remote model fallback in Complete mode.
5. **Image inference adapter:** verify Diffusers.js supports the same local-file loading approach before selecting the native storage integration. The current WebGPU-only experimental model must not be assumed to work on every Android device.
6. **One setup flow:** show the total download size, Wi-Fi recommendation, free-space check, one progress indicator, pause/resume or safe retry, checksum verification, and clear failure recovery. Start only after explicit user confirmation.
7. **Lite fallback:** keep the small app installable even if the device cannot run the image model. Explain capability before a user downloads several gigabytes.
8. **Release validation:** build signed debug/release artifacts, install on a physical Android device, test login/catalog synchronization, test local text model, test image model on supported WebGPU hardware, restart/offline persistence, interrupted download recovery, and app update behavior.

## Current state (2026-12-28)

- Existing product is a GitHub Pages PWA with a service worker.
- ai.js uses Transformers.js and downloads Qwen ONNX model files at runtime.
- images.js uses Diffusers.js and downloads Bonsai Image model files at runtime; WebGPU is required. Android now has a no-download compatibility preflight and an explicit confirmation before the large download, but still requires physical-device validation.
- No package.json, Capacitor configuration, Android project, Gradle wrapper, model asset packs, or signed APK/AAB currently exists in the repository.
- The image generation path has not been validated end-to-end on a physical Android device. A browser-side preflight now checks WebGPU and model buffer requirements without downloading the full weights; passing it is not proof of sufficient free memory or thermal stability.
- The displayed 4.7 GB is an estimate, not a verified packaged size.
- Android Lite build workflow: `.github/workflows/android-lite.yml`. It prepares a local web bundle, generates the Capacitor Android project, and uploads a debug APK artifact if the build succeeds. Debug APK is for testing, not Play Store release.
- The first build attempt stopped during Android SDK setup because the older setup action requested the removed `tools` package. The workflow was corrected to setup-android v4 and explicit platform SDK installation; the corrected run still needs to pass before an APK can be shared.

## Release rule

Do not label the Complete edition as ready until the Android app, bundled/managed model storage, and both inference paths have passed physical-device tests. Until then, the existing PWA remains the Lite web installation and the Complete Android build is in development.
