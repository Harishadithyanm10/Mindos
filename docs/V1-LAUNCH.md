# MindOS V1 launch setup

## Authentication and reported timeouts

The app in this repository uses Firebase Email/Password Authentication and
Firestore. It contains no Ricoz API client and no references to
`innovationapi.ricoz.in`, `send_otp`, or `/auth/refresh`. The reported OTP and
refresh timeouts therefore come from a different or older client, or from an
external service. This repository cannot repair the Ricoz backend or its
network infrastructure. Verify that the affected installation is built from
this app before investigating that service.

The client now gives auth and profile requests a 25-second limit, displays a
retryable connection message, and lets users retry auth initialization. A
timed-out network request may still finish on the server. If account creation
times out, try signing in before submitting registration again.

## Android builds

This is an Expo Continuous Native Generation project; `android/` is generated
by EAS and is intentionally not checked in. The preview profile produces an
internally distributed APK. The production profile produces an Android App
Bundle for Google Play.

Before the first build:

1. Create or choose the Expo account that owns this app, then run
   `npx eas-cli@latest init` from `mindos/` and link the project. This writes
   the EAS project ID to the Expo app config.
2. Confirm `com.mindos.app` is an application ID you can use in Google Play.
   Change `expo.android.package` in `app.json` before the first public release
   if that ID is unavailable. Keep the same ID for future updates.
3. In Expo dashboard > Environment variables, add these client configuration
   values to both the `preview` and `production` environments:
   `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`,
   `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`,
   `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, and `EXPO_PUBLIC_FIREBASE_APP_ID`.
   These Firebase web app values are bundled into the client; do not put service
   account credentials or other server secrets in `EXPO_PUBLIC_*` variables.
4. Create an Expo access token and add it to the GitHub repository as the
   Actions secret `EXPO_TOKEN`.

Run `npm run android:apk` to start an APK build. Or push to `main` or manually
run the **Android APK** workflow in GitHub Actions. Download
`mindos-android-apk` from the completed workflow run's Artifacts section.
EAS Build manages the Android signing keystore remotely. No signing key is
stored in this repository. Before production distribution, verify the Play
application ID and configure/backup the release keystore through EAS
credentials. The preview APK is for direct installation and testing; the
production profile is the Play Store AAB.

## AI assistant status

There is currently no assistant screen or conversation flow, and this
repository has no application backend or model provider configuration. The
Llama 3.2 3B Instruct feature is not connected or live. No provider key belongs
in this app. Once a backend/provider is selected, the app should call an
authenticated server endpoint and the provider key should be configured only
as a server-side secret there. The required provider URL, key name, and model
identifier depend on that provider and must be agreed before configuring a
live integration; no provider-specific variables are fabricated here.

## Web and optional integrations

No Vercel Analytics script or package exists in this repository, so there is
no analytics 404 to remove here. The current app config uses Expo web server
output; use the matching Expo deployment setup if publishing the web build.
