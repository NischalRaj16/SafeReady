# SafeReady Expo chat client

This is an additive React Native screen. The existing v26 web app and its ZIP remain intact.

1. Create an Expo TypeScript app using the current official template: `npx create-expo-app@latest SafeReadyMobile`.
2. In that new app run `npx expo install expo-secure-store`. `expo/fetch` ships with Expo.
3. Copy `App.tsx` into the generated project's app entry point. If the template uses Expo Router, copy it to `src/app/index.tsx` and make it the default export there.
4. Set these **public** client values in the Expo app's `.env.local` (use your own settings; do not copy any private server secrets):

   ```text
   EXPO_PUBLIC_SAFEREADY_API_URL=https://your-deployed-backend.example
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_public_key
   ```

5. Set `SAFEREADY_AUTH_URL`, `SAFEREADY_AUTH_PUBLISHABLE_KEY`, and a **new rotated** `SAFEREADY_GROQ_API_KEY` on the backend. Set `SAFEREADY_MEM0_API_KEY` only if memory is needed. For an HTTPS deployment, set `SAFEREADY_PUBLIC_ORIGIN=https://your-deployed-backend.example` and put the local Node listener behind a trusted HTTPS reverse proxy. Start the backend using `node server.mjs` and the Expo app with `npx expo start`.

The sample signs in with an existing email-verified Supabase account, stores only the Supabase access and refresh tokens in SecureStore, and sends the access token to the SafeReady backend. The backend verifies it with Supabase before any chat or memory request. The chat streams through `expo/fetch`; crisis call options appear before the AI continuation. A user must turn on memory and review a listed coping strategy or goal before saving. The mobile screen does not create accounts yet; use the existing web account flow first.

The phone needs an HTTPS-reachable backend in normal use. `127.0.0.1` on the computer is not reachable as the phone's own localhost. Live provider and physical-device behavior still require configured projects and a device. Do not place Groq or Mem0 keys in `EXPO_PUBLIC_` values.

References: [Expo streaming fetch](https://docs.expo.dev/versions/latest/sdk/expo/), [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/), [Expo app creation](https://docs.expo.dev/get-started/create-a-project/).
