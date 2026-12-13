import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const sourceRoot = path.join(root, 'src');
const tokenFiles = new Set([
  path.join(sourceRoot, 'styles', 'tokens.css'),
]);
const generatedPrimitiveFiles = new Set([
  path.join(sourceRoot, 'app', 'components', 'ui', 'chart.tsx'),
]);
const sourceExtensions = new Set(['.ts', '.tsx', '.css', '.html']);
const failures = [];

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(entryPath);
    return sourceExtensions.has(path.extname(entry.name)) ? [entryPath] : [];
  });
}

function lineNumber(text, offset) {
  return text.slice(0, offset).split('\n').length;
}

function addMatches(file, text, pattern, message) {
  for (const match of text.matchAll(pattern)) {
    failures.push(`${path.relative(root, file)}:${lineNumber(text, match.index ?? 0)} — ${message}: ${match[0]}`);
  }
}

function luminance(hex) {
  const channels = hex.match(/[0-9a-f]{2}/gi).map((value) => parseInt(value, 16) / 255).map((value) => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(foreground, background) {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

const files = walk(sourceRoot);
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  if (!tokenFiles.has(file) && !generatedPrimitiveFiles.has(file)) {
    addMatches(file, text, /\b(?:Manrope|Space Grotesk|Inter)\b/gi, 'legacy font token');
    addMatches(file, text, /\b(?:purple|violet|indigo|pink|magenta|fuchsia)\b|from-purple|to-pink/gi, 'forbidden palette token');
    addMatches(file, text, /#[0-9a-f]{3,8}\b/gi, 'hard-coded color outside token file');
    addMatches(file, text, /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, 'emoji used as interface content/icon');
  }
}

const requiredFontFaces = ['Bricolage Grotesque', 'Instrument Sans', 'JetBrains Mono', 'Instrument Serif'];
const fontCss = fs.readFileSync(path.join(sourceRoot, 'styles', 'fonts.css'), 'utf8');
for (const family of requiredFontFaces) {
  if (!fontCss.includes(family)) failures.push(`src/styles/fonts.css — missing self-hosted font face: ${family}`);
}
if (!fontCss.includes('font-display: swap')) failures.push('src/styles/fonts.css — font-display: swap is required');

const contrastPairs = [
  ['dark text/base', '#efe9dc', '#0b1215'],
  ['dark muted/base', '#9aa7a5', '#0b1215'],
  ['dark patina/base', '#3fd1b5', '#0b1215'],
  ['dark copper/base', '#e08a4f', '#0b1215'],
  ['dark ion/base', '#8fd3ff', '#0b1215'],
  ['light text/paper', '#12201f', '#f7f3ea'],
  ['light muted/paper', '#52615e', '#f7f3ea'],
  ['light patina/paper', '#087c6b', '#f7f3ea'],
  ['light copper/paper', '#a85724', '#f7f3ea'],
  ['light ion/paper', '#176b99', '#f7f3ea'],
];
for (const [name, foreground, background] of contrastPairs) {
  const ratio = contrast(foreground, background);
  if (ratio < 4.5) failures.push(`contrast ${name} — ${ratio.toFixed(2)}:1 (minimum 4.5:1)`);
}

if (failures.length) {
  console.error(`UI CHECK FAILED (${failures.length} issue${failures.length === 1 ? '' : 's'})`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`UI CHECK PASSED — ${files.length} source files, ${contrastPairs.length} contrast pairs, semantic palette clean.`);
}
