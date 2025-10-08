  #!/usr/bin/env node
  import fs from 'fs';
  import path from 'path';
  import url from 'url';

  const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
  const pkgRoot = path.resolve(__dirname, '..');
  const tplRoot = path.join(pkgRoot, 'templates');

  const targets = [
    { from: 'api/engage/events/route.ts', to: 'app/api/engage/events/route.ts' },
    { from: 'api/engage/state/route.ts', to: 'app/api/engage/state/route.ts' },
    { from: 'api/engage/recommend/route.ts', to: 'app/api/engage/recommend/route.ts' },
    { from: 'api/engage/chat/route.ts', to: 'app/api/engage/chat/route.ts' },
  ];

  function ensureDir(p) { if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true }); }

  for (const t of targets) {
    const src = path.join(tplRoot, t.from);
    const dest = path.join(process.cwd(), t.to);
    ensureDir(path.dirname(dest));
    if (fs.existsSync(dest)) {
      console.log(`SKIP: ${t.to} already exists`);
      continue;
    }
    fs.copyFileSync(src, dest);
    console.log(`Created: ${t.to}`);
  }

  // Optional middleware to ensure a session cookie
  const mwPath = path.join(process.cwd(), 'middleware.ts');
  if (!fs.existsSync(mwPath)) {
    const mw = `
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const res = NextResponse.next();
  const sid = request.cookies.get('sid')?.value;
  if (!sid) {
    res.cookies.set('sid', crypto.randomUUID(), { httpOnly: true, path: '/' });
  }
  return res;
}

// Opt-in paths if you want:
// export const config = { matcher: ['/((?!_next|api).*)'] }
`;
    fs.writeFileSync(mwPath, mw.trimStart(), 'utf8');
    console.log('Created: middleware.ts');
  }

  console.log('Done. Add <EngageProvider> to your app/layout.tsx and you are set.');
