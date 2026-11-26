// Stitches src/ into two single-file builds:
//   index.html        standalone page: host it anywhere (camera passthrough needs https or localhost)
//   monkey-doo.html   the same game as a page fragment for publishing as a Claude artifact
// Run: node build.js
const fs = require('fs');
const path = require('path');
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');

const TITLE = 'Monkey Doo';
const FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Luckiest+Guy&family=Nunito:wght@600;800&display=swap">';
const jsFiles = fs.readdirSync(path.join(__dirname, 'src')).filter((f) => f.endsWith('.js')).sort();
const js = "(() => {\n'use strict';\n" + jsFiles.map(src).join('\n') + '\n})();';
const css = src('style.css');
const body = src('body.html');

fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'game.js'), js);   // only so `node --check` can lint it

const fragment = `<title>${TITLE}</title>
<meta name="claude:viewport-fit-sides" content="cover">
${FONTS}
<style>
${css}
</style>
${body}
<script>
${js}
</script>
`;
fs.writeFileSync(path.join(__dirname, 'monkey-doo.html'), fragment);

const standalone = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<meta name="theme-color" content="#0b3d29">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<title>${TITLE}</title>
${FONTS}
<style>
:root{box-sizing:border-box;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}
[hidden]{display:none!important}
${css}
</style>
</head>
<body>
${body}
<script>
${js}
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(__dirname, 'index.html'), standalone);
console.log('built', jsFiles.length, 'js files ->', (standalone.length / 1024).toFixed(1) + ' KB');
