// @ts-nocheck — portado do app.js legado sem mudar comportamento; tipar módulo a módulo.

export let CRCT;

export function crc32(buf) {
  if (!CRCT) {
    CRCT = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      CRCT[n] = c >>> 0;
    }
  }
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRCT[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

export async function deflateRaw(bytes) {
  if (typeof CompressionStream !== 'function') return null;
  try {
    const s = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  } catch (e) { return null; }
}

/* entradas: [{ name, data:Uint8Array }] */
export async function zipBytes(entries) {
  const te = new TextEncoder();
  const chunks = [], dir = [];
  let off = 0;

  for (const e of entries) {
    const nm = te.encode(e.name);
    const crc = crc32(e.data);
    const def = await deflateRaw(e.data);
    const comp = (def && def.length < e.data.length) ? def : e.data;
    const method = comp === e.data ? 0 : 8;

    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true);
    lh.setUint16(6, 0x0800, true);     lh.setUint16(8, method, true);
    lh.setUint16(10, 0, true);         lh.setUint16(12, 0x0021, true);  /* 1980-01-01 */
    lh.setUint32(14, crc, true);
    lh.setUint32(18, comp.length, true); lh.setUint32(22, e.data.length, true);
    lh.setUint16(26, nm.length, true);   lh.setUint16(28, 0, true);

    chunks.push(new Uint8Array(lh.buffer), nm, comp);

    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true);
    cd.setUint16(8, 0x0800, true);     cd.setUint16(10, method, true);
    cd.setUint16(12, 0, true);         cd.setUint16(14, 0x0021, true);
    cd.setUint32(16, crc, true);
    cd.setUint32(20, comp.length, true); cd.setUint32(24, e.data.length, true);
    cd.setUint16(28, nm.length, true);
    cd.setUint32(42, off, true);
    dir.push(new Uint8Array(cd.buffer), nm);

    off += 30 + nm.length + comp.length;
  }

  const dirLen = dir.reduce((a, b) => a + b.length, 0);
  const eo = new DataView(new ArrayBuffer(22));
  eo.setUint32(0, 0x06054b50, true);
  eo.setUint16(8, entries.length, true); eo.setUint16(10, entries.length, true);
  eo.setUint32(12, dirLen, true);        eo.setUint32(16, off, true);

  return new Blob(chunks.concat(dir, [new Uint8Array(eo.buffer)]),
    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/* ---------- XML das planilhas ---------- */
export const XESC = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' };

/* o Excel recusa caracteres de controle, e o limite da célula é 32.767 */
export const xesc = s => String(s == null ? '' : s).slice(0, 32000)
  .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ' ')
  .replace(/[&<>"]/g, c => XESC[c]);

export const COL_A = n => {
  let s = '';
  for (n += 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s;
  return s;
};

export function sheetXml(cols, rows, faixa) {
  const cel = (c, r, v, s) => {
    const ref = COL_A(c) + r, st = s ? ' s="' + s + '"' : '';
    if (v === '' || v == null) return s ? '<c r="' + ref + '"' + st + '/>' : '';
    return typeof v === 'number' && isFinite(v)
      ? '<c r="' + ref + '"' + st + '><v>' + v + '</v></c>'
      : '<c r="' + ref + '"' + st + ' t="inlineStr"><is><t xml:space="preserve">' + xesc(v) + '</t></is></c>';
  };
  const linha = (vals, r, st) => '<row r="' + r + '">'
    + vals.map((v, c) => cel(c, r, v, typeof st === 'function' ? st(c) : st)).join('') + '</row>';

  /* largura pela maior célula vista, com teto — a planilha abre legível */
  const larg = cols.map((c, n) => {
    let w = String(c).length;
    for (let i = 0; i < rows.length; i++) {
      const v = rows[i][n];
      if (v != null) w = Math.max(w, String(v).length);
    }
    return '<col min="' + (n + 1) + '" max="' + (n + 1) + '" width="'
      + Math.min(Math.max(w + 2, 9), 52) + '" customWidth="1"/>';
  }).join('');

  /* com faixa são duas linhas de cabeçalho: a banda mesclada e os nomes */
  const nCab = faixa ? 2 : 1;
  const ult = COL_A(cols.length - 1) + (rows.length + nCab);

  let cab, merge = '';
  if (faixa) {
    const banda = new Array(cols.length).fill('');
    faixa.bandas.forEach(b => { banda[b.ini] = b.lbl; });
    cab = '<row r="1">' + banda.map((v, c) => {
      const b = faixa.bandas.filter(x => c >= x.ini && c <= x.fim)[0];
      return cel(c, 1, v, b ? b.s : 0);
    }).join('') + '</row>' + linha(cols, 2, c => faixa.s[c]);

    const ms = faixa.bandas.filter(b => b.fim > b.ini)
      .map(b => '<mergeCell ref="' + COL_A(b.ini) + '1:' + COL_A(b.fim) + '1"/>');
    if (ms.length) merge = '<mergeCells count="' + ms.length + '">' + ms.join('') + '</mergeCells>';
  } else {
    cab = linha(cols, 1, 1);
  }

  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<dimension ref="A1:' + ult + '"/>'
    + '<sheetViews><sheetView workbookViewId="0"><pane ySplit="' + nCab + '" topLeftCell="A'
    + (nCab + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    + '<sheetFormatPr defaultRowHeight="15"/>'
    + '<cols>' + larg + '</cols>'
    + '<sheetData>' + cab + rows.map((v, i) => linha(v, i + nCab + 1, 0)).join('') + '</sheetData>'
    + '<autoFilter ref="A' + nCab + ':' + ult + '"/>'
    + merge
    + '</worksheet>';
}

export const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
  + '<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font>'
  + '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>'
  + '<font><b/><sz val="11"/><color rgb="FF333333"/><name val="Calibri"/></font></fonts>'
  + '<fills count="9"><fill><patternFill patternType="none"/></fill>'
  + '<fill><patternFill patternType="gray125"/></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FF2F4A6B"/><bgColor indexed="64"/></patternFill></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FF2E75B6"/><bgColor indexed="64"/></patternFill></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FFED7D31"/><bgColor indexed="64"/></patternFill></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FFFFE699"/><bgColor indexed="64"/></patternFill></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FFA4703F"/><bgColor indexed="64"/></patternFill></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FF1F7A6B"/><bgColor indexed="64"/></patternFill></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FF6B4A8A"/><bgColor indexed="64"/></patternFill></fill></fills>'
  + '<borders count="1"><border/></borders>'
  + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
  + '<cellXfs count="13"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
  + '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="0" fontId="1" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="0" fontId="2" fillId="5" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf>'
  + '<xf numFmtId="0" fontId="1" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf>'
  + '<xf numFmtId="0" fontId="1" fillId="6" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="0" fontId="1" fillId="6" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf>'
  + '<xf numFmtId="0" fontId="1" fillId="7" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="0" fontId="1" fillId="7" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf>'
  + '<xf numFmtId="0" fontId="1" fillId="8" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="0" fontId="1" fillId="8" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf></cellXfs>'
  + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
  + '</styleSheet>';

export async function workbook(abas) {
  const te = new TextEncoder();
  const n = abas.length;
  const seq = Array.from({ length: n }, (_, k) => k + 1);

  const ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    + '<Default Extension="xml" ContentType="application/xml"/>'
    + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
    + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
    + seq.map(k => '<Override PartName="/xl/worksheets/sheet' + k + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')
    + '</Types>';

  const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
    + '</Relationships>';

  const wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
    + ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + '<sheets>' + abas.map((a, k) => '<sheet name="' + xesc(a.nome) + '" sheetId="' + (k + 1) + '" r:id="rId' + (k + 1) + '"/>').join('') + '</sheets>'
    + '</workbook>';

  const wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + seq.map(k => '<Relationship Id="rId' + k + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + k + '.xml"/>').join('')
    + '<Relationship Id="rId' + (n + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
    + '</Relationships>';

  return zipBytes([
    { name: '[Content_Types].xml',        data: te.encode(ct) },
    { name: '_rels/.rels',                data: te.encode(rels) },
    { name: 'xl/workbook.xml',            data: te.encode(wb) },
    { name: 'xl/_rels/workbook.xml.rels', data: te.encode(wbRels) },
    { name: 'xl/styles.xml',              data: te.encode(STYLES) }
  ].concat(abas.map((a, k) => ({
    name: 'xl/worksheets/sheet' + (k + 1) + '.xml',
    data: te.encode(sheetXml(a.cols, a.rows, a.faixa))
  }))));
}
