import { build } from 'esbuild';
import { mkdir, writeFile, cp } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToString } from 'react-dom/server';
const require = createRequire(import.meta.url);
const destination = resolve(process.argv[2]);
const scratch = resolve('.cache/redesign-preview');
await mkdir(scratch, { recursive: true });
await mkdir(destination, { recursive: true });
const source = resolve('packages/ui/src');
const entry = `${scratch}/client.tsx`;
await writeFile(
  entry,
  `import React from 'react';import {hydrateRoot} from 'react-dom/client';import {Experience} from ${JSON.stringify(source + '/experience.tsx')};import {DesignAssetVariables} from ${JSON.stringify(source + '/design-assets.tsx')};import ${JSON.stringify(source + '/styles.css')};const locale=document.documentElement.lang;hydrateRoot(document.getElementById('app')!,<><DesignAssetVariables/><Experience locale={locale}/></>);document.addEventListener('click',e=>{const a=(e.target as Element).closest('a');if(!a)return;const u=new URL(a.href);if(u.origin===location.origin&&u.pathname!='/fa/'&&u.pathname!='/en/'&&u.pathname!='/fa'&&u.pathname!='/en'&&u.pathname!=='/'&&!u.hash){e.preventDefault();const d=document.getElementById('preview-dialog') as HTMLDialogElement;d.querySelector('p')!.textContent=locale==='fa'?'این لینک در پروژه اصلی به خدمت مربوط متصل است. این صفحه پیش‌نمایش ظاهر است.':'This link opens the corresponding service in the main project. This page previews the design.';d.showModal();}});`,
);
const define = {
  'process.env.NEXT_PUBLIC_DESIGN_PREVIEW': '"1"',
  'process.env.NEXT_PUBLIC_BASE_PATH': '""',
  'process.env.NODE_ENV': '"production"',
};
await build({
  entryPoints: [entry],
  bundle: true,
  platform: 'browser',
  format: 'esm',
  jsx: 'automatic',
  define,
  outfile: destination + '/app.js',
  minify: true,
  loader: { '.woff2': 'file', '.woff': 'file', '.eot': 'file', '.ttf': 'file' },
  assetNames: 'fonts/[name]-[hash]',
});
await writeFile(
  scratch + '/server.tsx',
  `export {Experience} from ${JSON.stringify(source + '/experience.tsx')};export {DesignAssetVariables} from ${JSON.stringify(source + '/design-assets.tsx')};`,
);
await build({
  entryPoints: [scratch + '/server.tsx'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  jsx: 'automatic',
  define,
  outfile: scratch + '/server.cjs',
  external: ['react', 'react-dom', 'react-dom/server'],
});
const { Experience, DesignAssetVariables } = require(scratch + '/server.cjs');
for (const locale of ['fa', 'en']) {
  const body = renderToString(
    React.createElement(
      React.Fragment,
      null,
      React.createElement(DesignAssetVariables),
      React.createElement(Experience, { locale }),
    ),
  );
  const html = `<!doctype html><html lang="${locale}" dir="${locale === 'fa' ? 'rtl' : 'ltr'}" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${locale === 'fa' ? 'ویانور — پیش‌نمایش طراحی' : 'Vianoor — Design preview'}</title><link rel="stylesheet" href="/app.css"></head><body><div id="app">${body}</div><dialog id="preview-dialog" style="border:1px solid #b4d3cc;border-radius:20px;max-width:420px;padding:28px;background:#fffef9;color:#123c48"><p></p><form method="dialog"><button style="margin-top:20px;background:#00798a;color:white;border:0;border-radius:10px;padding:10px 20px">${locale === 'fa' ? 'بستن' : 'Close'}</button></form></dialog><script type="module" src="/app.js"></script></body></html>`;
  await mkdir(destination + '/' + locale, { recursive: true });
  await writeFile(destination + '/' + locale + '/index.html', html);
}
await writeFile(
  destination + '/index.html',
  '<!doctype html><html lang="fa"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/fa/"><title>Vianoor</title></head><body><a href="/fa/">فارسی</a> · <a href="/en/">English</a></body></html>',
);
await cp('apps/web/public/vianoor-design', destination + '/vianoor-design', { recursive: true });
console.log('Bilingual reference preview rendered and bundled:', destination);
