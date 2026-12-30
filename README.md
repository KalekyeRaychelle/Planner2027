# Raychelle Kalekye's 2027

## 1. Supabase
1. Create a project at supabase.com.
2. SQL Editor: run `supabase/migrations/001_planner.sql` once.
3. Authentication > Users > Add user: your email and a strong password, auto-confirmed.
4. Authentication > Sign In / Providers: turn off new sign-ups.
5. SQL Editor, with your email:
   `insert into public.app_owner select id from auth.users where email = 'YOUR_EMAIL';`
6. Copy the Project URL and the anon (publishable) key from the API settings. Never use the service_role key.

## 2. Run locally (Node 20+)
    cp .env.example .env     # fill in both values
    npm install
    npm run dev
    npm test && npm run build

## 3. Deploy on Vercel
Push this folder to a private GitHub repository, import it in Vercel, add
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables, and deploy.
If you add the variables later, redeploy.

## 4. Move your words over
In the old planner, click the download icon. In the new one, use the restore button (arrow up) and pick that .txt file.
It carries text and goals only, so add photos and backgrounds again.

## 5. Check after deploying
- Sign in, write something, refresh, then open it on your phone.
- Upload, caption and replace a photo; refresh.
- Download a .zip backup, delete something, restore.

## Notes
- If two devices edit the same box, the last save wins.
- The jar, coffin and letter seals hide content on screen; they are not encryption.
- Monthly reminder: use the button on Monthly Reflections, then set the notification to Email. Delete your old calendar event.
