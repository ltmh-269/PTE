# PTE Studio ElevenLabs backend fix

This package adds the missing Vercel serverless route expected by the website:

`POST https://YOUR-VERCEL-DOMAIN/api/tts`

## Install

1. Extract this ZIP.
2. Copy the `api` folder and `vercel.json` into the **root of the Git repository connected to the Vercel project**.
3. The repository should look like:

   ```
   your-repository/
   ├── api/
   │   └── tts.js
   ├── index.html
   └── vercel.json
   ```

4. Commit and push the files so Vercel makes a new deployment.
5. In Vercel > Project > Settings > Environment Variables, add:
   - `ELEVENLABS_API_KEY` = your new ElevenLabs API key
   - `ALLOWED_ORIGIN` = exact origin of the student website, e.g. `https://yourname.github.io`
6. Redeploy after adding/changing environment variables.

## Verify the route

Open `https://YOUR-VERCEL-DOMAIN/api/tts` in a browser. A `405 Method Not Allowed` JSON response is expected for a browser GET request. That is good: it proves the function route exists. A `404 NOT_FOUND` means Vercel did not deploy `api/tts.js` from the configured project root.

The website sends POST requests with JSON `{ "text": "...", "voiceId": "..." }` and receives `audio/mpeg`.

## Important

- Do not put the ElevenLabs key in `index.html`.
- Do not commit the key to GitHub.
- Use a newly generated key. Revoke any key previously pasted into a chat or committed to source control.
- `ALLOWED_ORIGIN` must match the browser page's origin exactly, including `https://` and any GitHub Pages repository path is NOT included in the origin.
