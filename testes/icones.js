// Gera os ícones do app a partir de um desenho próprio (mesa vista de cima e bola).
const { chromium } = require('playwright');
const path = require('path');
const svg = (escala) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
<rect width="512" height="512" fill="#0b3b36"/>
<g transform="translate(256 256) scale(${escala}) translate(-256 -256)">
<rect x="136" y="76" width="240" height="360" rx="10" fill="#1d6fa5" stroke="#fff" stroke-width="12"/>
<path d="M256 82V430" stroke="#fff" stroke-width="5"/>
<path d="M108 256H404" stroke="#fff" stroke-width="14"/>
<path d="M190 380L322 150" stroke="#fdba74" stroke-width="10" stroke-dasharray="22 16" fill="none"/>
<circle cx="322" cy="150" r="34" fill="#f97316"/>
</g></svg>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [nome, tam, escala] of [['icone-192', 192, 1], ['icone-512', 512, 1], ['mascara-512', 512, 0.8], ['apple-180', 180, 1]]) {
    await p.setViewportSize({ width: tam, height: tam });
    await p.setContent(`<body style="margin:0;width:${tam}px;height:${tam}px">${svg(escala)}</body>`);
    await p.screenshot({ path: path.join(__dirname, '..', 'icones', `${nome}.png`) });
  }
  await b.close();
})();
