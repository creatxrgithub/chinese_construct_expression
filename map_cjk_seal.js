import fs from 'node:fs';

const INPUT_FILE = './SealSources.txt';
const OUTPUT_FILE = './seal-mcjk-map.json';

function normalizeHex(hex) {
  return hex.trim().replace(/^U\+/i, '').toUpperCase();
}

function parseSealMcjk(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);

  /** @type {Record<string, string[]>} */
  const sealToCjk = {};
  /** @type {Record<string, string[]>} */
  const cjkToSeal = {};

  for (const rawLine of lines) {
    // 去除註解與前後空白
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;

    // UCD 屬性檔通常以 Tab 或空白分隔：CodePoint \t Property \t Value
    const parts = line.split(/\s+/);
    if (parts.length < 3) continue;

    const [sealCodeRaw, prop, ...valueParts] = parts;
    if (prop !== 'kSEAL_MCJK') continue;

    const sealCode = normalizeHex(sealCodeRaw);
    const cjkCodes = valueParts
      .join(' ')
      .trim()
      .split(/[\s,]+/)
      .map(normalizeHex)
      .filter(Boolean);

    if (!cjkCodes.length) continue;

    // 1. seal -> cjk
    if (!sealToCjk[sealCode]) {
      sealToCjk[sealCode] = [];
    }
    for (const cjkCode of cjkCodes) {
      if (!sealToCjk[sealCode].includes(cjkCode)) {
        sealToCjk[sealCode].push(cjkCode);
      }

      // 2. cjk -> seal（一對多）
      if (!cjkToSeal[cjkCode]) {
        cjkToSeal[cjkCode] = [];
      }
      if (!cjkToSeal[cjkCode].includes(sealCode)) {
        cjkToSeal[cjkCode].push(sealCode);
      }
    }
  }

  return { sealToCjk, cjkToSeal };
}

const { sealToCjk, cjkToSeal } = parseSealMcjk(INPUT_FILE);

// 測試查詢「一」（4E00）
console.log('4E00 -> seal:', cjkToSeal['4E00']);
console.log('3D000 -> cjk:', sealToCjk['3D000']);
console.log('sealToCjk 筆數:', Object.keys(sealToCjk).length);
console.log('cjkToSeal 筆數:', Object.keys(cjkToSeal).length);

fs.writeFileSync(
  OUTPUT_FILE,
  JSON.stringify({ sealToCjk, cjkToSeal }, null, 2),
  'utf8'
);