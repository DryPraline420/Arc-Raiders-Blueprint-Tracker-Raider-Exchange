# Vercel deployment checklist
- Repository root contains package.json and index.html.
- Root Directory: . (unless you keep these files in a subfolder)
- Framework Preset: Vite
- Install Command: npm install
- Build Command: npm run build
- Output Directory: dist
- Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to Production and Preview, then redeploy.
- If the build fails, open deployment → Build Logs. The final successful build prints "Production entry verified".
