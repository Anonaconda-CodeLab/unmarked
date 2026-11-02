// Copyright (C) 2026 Anonaconda Code Lab · SPDX-License-Identifier: GPL-3.0-or-later
// Checks the built page (run after `node build.mjs`): no network, everything inlined, settings filled in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const dist = f => readFileSync(new URL('../dist/' + f, import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

// a Content-Security-Policy as { directive: [sources] }; a directive given twice is an error (browsers use the first one)
function parseCsp(text) {
  const out = {};
  for (const part of text.split(';').map(x => x.trim()).filter(Boolean)) {
    const [name, ...values] = part.split(/\s+/), key = name.toLowerCase();
    assert.ok(!(key in out), 'directive given twice: ' + key);
    out[key] = values;
  }
  return out;
}
const NONE = ['default-src', 'connect-src', 'worker-src', 'form-action', 'frame-src', 'object-src', 'base-uri', 'media-src'];

test('CSP parser catches what a substring check would miss', () => {
  assert.deepEqual(parseCsp("default-src 'none'; connect-src 'none' https://x")['connect-src'], ["'none'", 'https://x']);
  assert.throws(() => parseCsp("connect-src 'none'; connect-src https://x"), /twice/);
});

test('page blocks all network access', () => {
  const html = dist('index.html');
  const csp = parseCsp(/http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)[1]);
  for (const d of NONE) assert.deepEqual(csp[d], ["'none'"], d + " must be exactly 'none'");
  assert.ok(!Object.values(csp).flat().includes("'unsafe-eval'"));
  // the same in the site's HTTP headers, for every rule that sets a policy
  const rules = [...dist('_headers').matchAll(/Content-Security-Policy:\s*(.+)/g)].map(m => parseCsp(m[1]));
  assert.ok(rules.length >= 1);
  for (const r of rules) for (const d of ['connect-src', 'object-src', 'base-uri', 'form-action', 'frame-ancestors']) assert.deepEqual(r[d], ["'none'"], 'headers: ' + d);
  assert.ok(!/<script[^>]+src=/i.test(html), 'no external scripts');
  assert.ok(!/sourceMappingURL/.test(html), 'no source map reference');
});

test('page contains the app, pdf-lib and the manual, with placeholders filled', () => {
  const html = dist('index.html');
  assert.ok(html.includes('UnmarkedClean'));
  assert.ok(html.includes('PDFLib'));
  assert.ok(html.includes('What Unmarked can'));
  assert.ok(html.includes(`Version ${pkg.version}`));
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(html), 'unfilled placeholder');
  const own = html.replace(/<script>\s*!function\(t,e\)[\s\S]*?<\/script>/, '');   // everything except pdf-lib
  assert.ok(own.length < html.length - 400000, 'pdf-lib block found');
  assert.ok(!/leadone|Lead One|Polar|\bECG\b/i.test(own), 'nothing left over from Lead One');
});

test('Android page and manifest', () => {
  const on = /androidPage:\s*true/.test(readFileSync(new URL('../build.mjs', import.meta.url), 'utf8'));
  const html = dist('index.html'), sitemap = dist('sitemap.xml');
  assert.ok(!/\[\[\/?android\]\]/.test(html), 'manual markers removed');
  if (on) {
    const a = dist('android.html');
    assert.ok(a.includes(`Unmarked-${pkg.version}.apk`));
    assert.ok(!/\{\{[A-Z_]+\}\}/.test(a));
    assert.ok(sitemap.includes('android.html'));
  } else {   // not announced yet: no install page, and the website says nothing about an Android app
    assert.ok(!existsSync(new URL('../dist/android.html', import.meta.url)));
    assert.ok(!sitemap.includes('android.html'));
    assert.ok(!/android\.html|Android app/.test(html.replace(/<script>\s*!function\(t,e\)[\s\S]*?<\/script>/, '').replace(/<script>[\s\S]*<\/script>/, '')), 'no Android app in the page text');
  }
  const m = JSON.parse(dist('manifest.webmanifest'));
  assert.equal(m.name, 'Unmarked');
  assert.ok(m.icons.some(i => i.purpose === 'maskable'));
});

test('Android app version matches package.json', () => {
  const g = readFileSync(new URL('../mobile/android/app/build.gradle', import.meta.url), 'utf8');
  const [maj, min, pat] = pkg.version.split('.').map(Number);
  assert.match(g, new RegExp(`versionName "${pkg.version.replace(/\./g, '\\.')}"`));
  assert.match(g, new RegExp(`versionCode ${maj * 10000 + min * 100 + pat}\\b`));
  const mp = JSON.parse(readFileSync(new URL('../mobile/package.json', import.meta.url), 'utf8'));
  assert.equal(mp.version, pkg.version);
  const man = readFileSync(new URL('../mobile/android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8');
  assert.match(man, /android\.permission\.INTERNET" tools:node="remove"/);
  assert.match(man, /android\.intent\.action\.SEND_MULTIPLE/);
});

test('web version points to the Android app; the Android app hides those links', () => {
  const h = dist('index.html'), css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  const on = /androidPage:\s*true/.test(readFileSync(new URL('../build.mjs', import.meta.url), 'utf8'));
  const home = h.slice(h.indexOf('id="scrHome"'), h.indexOf('</section>', h.indexOf('id="scrHome"')));
  const link = '<p class="android-link web-only"><a href="android.html">Also available as an Android app →</a></p>';
  if (on) {
    assert.ok(home.includes(link), 'home-screen link');
    assert.ok(home.indexOf('class="trust"') < home.indexOf('android-link') && home.indexOf('android-link') < home.indexOf('id="drop"'), 'right under the privacy line');
    assert.match(h, /Source code<\/a><a class="btn web-only" href="android\.html">Android app<\/a>/, 'About: next to Source code');
    assert.ok(existsSync(new URL('../dist/android.html', import.meta.url)), 'the page it links to exists');
  } else {   // not announced yet: no links to it in the page's markup
    const markup = h.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<script>[\s\S]*?<\/script>/g, '');
    assert.ok(!markup.includes('android-link') && !markup.includes('>Android app<'), 'no Android links');
  }
  assert.ok(!/href="\/android\.html"/.test(h), 'relative address, so a copy served from a folder still works');
  assert.match(css, /\.native \.web-only\{display:none\}/, 'hidden in the Android app');
  assert.match(css, /html:not\(\.native\) \.native-only\{display:none\}/, 'Android-only buttons hidden on the web');
  assert.match(h, /document\.documentElement\.classList\.add\('native'\)/, 'the Android app marks the page');
  for (const m of h.matchAll(/<a\b[^>]*android\.html[^>]*>/g)) assert.ok(!/target=/.test(m[0]), 'same tab');
});

test('Gradle wrapper download is pinned by checksum', () => {
  const p = readFileSync(new URL('../mobile/android/gradle/wrapper/gradle-wrapper.properties', import.meta.url), 'utf8');
  // Gradle's published SHA-256 for each distribution this project has used. The Android build checks the real download
  // against the file; this catches a version change without a matching checksum before that build runs.
  const PUBLISHED = { 'gradle-8.14.3-all.zip': 'ed1a8d686605fd7c23bdf62c7fc7add1c5b23b2bbc3721e661934ef4a4911d7c' };
  const zip = /^distributionUrl=.*\/(gradle-[\d.]+-(?:all|bin)\.zip)$/m.exec(p)?.[1];
  assert.ok(zip in PUBLISHED, `add Gradle's published checksum for ${zip} here`);
  assert.equal(/^distributionSha256Sum=(.*)$/m.exec(p)?.[1], PUBLISHED[zip]);
});
