# SafeReady AI chat — backend stage

```text
Expo mobile chat (`mobile-expo/App.tsx`)
             |
             | POST /api/chat + verified Supabase bearer + memoryOptIn
             v
SafeReady backend proxy ── verifies Supabase session/user ID
             |
             +── crisis pre-check ──> SSE emergency options first
             |                          └── restricted Groq reply (no Mem0 or MCP)
             |
             +── ordinary chat ──> Mem0 search (only with explicit opt-in)
                                  └── server-side MCP client (stdio)
                                             └── MCP tool server
                                                  ├── get_coping_exercise
                                                  └── log_mood -> categorical Mem0 fact
                                  └── Groq streamed completion -> SSE client
```

The pre-existing emergency guide remains usable without an account. `/api/chat` requires a verified Supabase account. Browser requests use the existing server session; the Expo sample sends a Supabase bearer token that the backend checks with Supabase. The client never receives Groq or Mem0 keys. It cannot set `user_id`; the proxy derives it from the verified account. Memory is accessed only when the request explicitly sets `memoryOptIn: true` and Mem0 is configured. Crisis text is not sent to Mem0 or MCP. Emergency options appear before a restricted AI continuation, as requested.

## Setup

1. Rotate any Groq key that was pasted into a chat. Configure a new key only as a server-side `SAFEREADY_GROQ_API_KEY` environment variable or secret-manager value. Never put it in `dist/`, the mobile app, source control, or a ZIP.
2. Configure verified Supabase sign-in as described in `README.md`. The local demo has no Supabase settings; `/api/chat` returns `401` until a user is signed in.
3. Optionally configure `SAFEREADY_MEM0_API_KEY` on the server. Without it, no memory lookup or mood logging occurs. `SAFEREADY_GROQ_MODEL` can override the default `openai/gpt-oss-120b`.
4. Run `node server.mjs`. Send an authenticated JSON POST to `/api/chat` with `{ "message": "I feel anxious", "history": [], "memoryOptIn": false }`. The response is Server-Sent Events: `token`, `crisis`, `error`, and `done`. The Expo sample and setup steps are in `mobile-expo/README.md`.
5. To save a reviewed memory, POST `/api/memory` with `memoryOptIn: true`, `type: "coping" | "goal"`, and one of the server's listed values. The backend saves only the selected code, never free text.

The default model is Groq's documented replacement because `llama-3.3-70b-versatile` was deprecated for free/developer tiers. The MCP sample uses the standard 2025-11-25 JSON-RPC stdio transport, with no network-exposed tool port. The tool server receives the authenticated user ID through its private process environment. The model cannot supply or change that ID.

`log_mood(score, note)` accepts a score from 1 to 5. It reduces `note` to a small predefined theme before sending anything to Mem0; raw notes, names, phone numbers and incident descriptions are never sent as mood memories. The Expo sample has a user-facing review and save action for predefined coping strategies and goals. Arbitrary free-text goals and a deletion UI are not implemented.

The crisis pre-check is a conservative keyword screen, not a validated clinical classifier. It needs specialist review and multilingual evaluation before public emergency use. Groq and Mem0 live calls were not exercised without freshly configured server-side keys; mocks cover the backend protocol.

Sources: [Groq chat and streaming](https://console.groq.com/docs/text-chat), [Groq model deprecations](https://console.groq.com/docs/deprecations), [Mem0 add](https://docs.mem0.ai/api-reference/memory/add-memories), [Mem0 search](https://docs.mem0.ai/api-reference/memory/search-memories), [MCP lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle), [MCP stdio transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
