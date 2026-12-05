// 將 src/index.html 打包成單一離線檔案 index.html：
//  1. Tailwind Play CDN → 依 src/index.html 實際用到的 class 編譯成內嵌 <style>
//  2. three.js r128 CDN → 內嵌 <script>
// 用法：npm install && npm run build
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcPath = path.join(root, 'src', 'index.html');
const outPath = path.join(root, 'index.html');

const html = readFileSync(srcPath, 'utf8');

const TAILWIND_TAG = '<script src="https://cdn.tailwindcss.com"></script>';
const THREE_TAG = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>';
for (const tag of [TAILWIND_TAG, THREE_TAG]) {
    if (!html.includes(tag)) throw new Error(`src/index.html 找不到：${tag}`);
}

const { css } = await postcss([
    tailwindcss({ content: [{ raw: html, extension: 'html' }], corePlugins: {} }),
]).process('@tailwind base;\n@tailwind components;\n@tailwind utilities;', { from: undefined });
const minCss = css.replace(/\/\*(?!!)[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').trim();

const threeJs = readFileSync(require.resolve('three/build/three.min.js'), 'utf8');
if (/<\/script/i.test(threeJs) || /<\/style/i.test(minCss)) throw new Error('內嵌內容含有結束標籤，無法安全內嵌');

const out = html
    .replace(TAILWIND_TAG, () => `<!-- Tailwind CSS v3（建置時編譯內嵌，原始碼見 src/index.html） -->\n    <style>\n${minCss}\n    </style>`)
    .replace(THREE_TAG, () => `<!-- three.js r128（MIT License，建置時內嵌） -->\n    <script>\n${threeJs}\n    </script>`);

writeFileSync(outPath, '<!-- 此檔由 npm run build 自動產生，請勿直接編輯；請改 src/index.html -->\n' + out);
console.log(`已產生 index.html（${(Buffer.byteLength(out) / 1024).toFixed(0)} KB）`);
