# AXON 369 Security Notes

## AI Provider Key Handling

AXON 369 keeps AI provider credentials on the backend only.

Do not place `OPENROUTER_API_KEY` in:

- Frontend files under `web/`
- `web/.env.local`
- Browser `localStorage`
- Browser request headers
- GitHub Pages static builds
- Screenshots or graduation presentation slides

Use one of these safe locations:

- Local development: `server/.env`
- Production hosting: backend secret/environment-variable settings
- CI/CD: encrypted repository or environment secrets

## Required Server Secret

```text
OPENROUTER_API_KEY=your-real-provider-key
```

Optional server-only configuration:

```text
VISION_MODEL=google/gemini-flash-1.5
CHAT_MODEL=openai/gpt-4o-mini
TTS_VOICE=ar-SA-ZariyahNeural
```

These values must remain server-side.

## If A Key Is Exposed

1. Revoke or rotate the exposed provider key immediately.
2. Remove it from the exposed location.
3. Check browser storage, screenshots, deployment logs, and Git history.
4. Add the new key only to backend environment secrets.
5. Restart the backend service.

## Deployment Reminder

GitHub Pages can host only the static frontend. Camera streaming, AI inspection, chat, voice, and secret handling require the FastAPI backend to run on a server platform that supports private environment variables.
