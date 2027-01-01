// Небольшой сборщик PDF: страницы в миллиметрах от левого верхнего угла, живой текст, снимки, линии.
const MM = 72 / 25.4, f = v => +v.toFixed(3), enc = s => Uint8Array.from(s, c => c.charCodeAt(0) & 255);
const rgb = h => [1, 3, 5].map(i => f(parseInt(h.slice(i, i + 2), 16) / 255)).join(' '), hex = v => v.toString(16).padStart(4, '0');
const join = list => { const out = new Uint8Array(list.reduce((n, a) => n + a.length, 0)); let at = 0; for (const a of list) { out.set(a, at); at += a.length; } return out; };
const deflate = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());

/** Шрифт TrueType: ширины знаков и урезанный файл для вложения */
class Font {
  constructor(buf, name) {
    const d = this.d = new DataView(buf), T = this.T = {}; this.name = name; this.used = new Map();
    for (let i = 0; i < d.getUint16(4); i++) { const o = 12 + i * 16; T[String.fromCharCode(...new Uint8Array(buf, o, 4))] = [d.getUint32(o + 8), d.getUint32(o + 12), d.getUint32(o + 4)]; }
    const h = T.head[0], a = T.hhea[0]; this.k = 1000 / d.getUint16(h + 18); this.box = [36, 38, 40, 42].map(o => Math.round(d.getInt16(h + o) * this.k)); this.up = Math.round(d.getInt16(a + 4) * this.k); this.down = Math.round(d.getInt16(a + 6) * this.k); this.n = d.getUint16(a + 34);
    const c = T.cmap[0]; for (let i = 0; i < d.getUint16(c + 2); i++) { const o = c + d.getUint32(c + 8 + i * 8); if (d.getUint16(o) === 4) this.map = o; }
  }
  gid(code) {
    const d = this.d, o = this.map, n = d.getUint16(o + 6);
    for (let i = 0; i < n; i += 2) if (code <= d.getUint16(o + 14 + i)) { const s = d.getUint16(o + 16 + n + i); if (code < s) return 0; const at = o + 16 + 3 * n + i, r = d.getUint16(at), delta = d.getUint16(o + 16 + 2 * n + i); if (!r) return code + delta & 65535; const g = d.getUint16(at + r + (code - s) * 2); return g ? g + delta & 65535 : 0; }
    return 0;
  }
  wide(g) { return this.d.getUint16(this.T.hmtx[0] + Math.min(g, this.n - 1) * 4) * this.k; }
  /** Ширина строки, мм */
  width(s, size) { let w = 0; for (const c of s) w += this.wide(this.gid(c.codePointAt(0))); return w * size / 1000 / MM; }
  code(s) { let r = ''; for (const c of s) { const g = this.gid(c.codePointAt(0)); if (!g) throw new Error('В шрифте нет знака ' + c); this.used.set(g, c.codePointAt(0)); r += hex(g); } return r; }
  file() {
    const keep = ['cvt ', 'fpgm', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'prep'].filter(k => this.T[k]), n = keep.length, p = 2 ** Math.floor(Math.log2(n)); let at = 12 + 16 * n;
    const head = new DataView(new ArrayBuffer(at)), parts = [new Uint8Array(head.buffer)]; [65536, n << 16 | p * 16, Math.log2(p) << 16 | (n - p) * 16].forEach((v, i) => head.setUint32(i * 4, v));
    keep.forEach((k, i) => { const [o, l, sum] = this.T[k], b = new Uint8Array(l + 3 & ~3); b.set(new Uint8Array(this.d.buffer, o, l)); parts.push(b); for (let j = 0; j < 4; j++) head.setUint8(12 + i * 16 + j, k.charCodeAt(j)); head.setUint32(16 + i * 16, sum); head.setUint32(20 + i * 16, at); head.setUint32(24 + i * 16, l); at += b.length; });
    return join(parts);
  }
}

export class Pdf {
  /** fonts: { имя: ArrayBuffer файла TrueType } */
  constructor({ title, width, height, fonts, lang = 'ru' }) {
    Object.assign(this, { title, lang, W: width, H: height, pages: [], images: [] }); this.fonts = Object.fromEntries(Object.entries(fonts).map(([k, b]) => [k, new Font(b, 'Onest-' + k)]));
  }
  page() { this.pages.push(this.ops = []); return this; }
  #y(y) { return f((this.H - y) * MM); }
  rect(x, y, w, h, color) { this.ops.push(`${rgb(color)} rg ${f(x * MM)} ${this.#y(y + h)} ${f(w * MM)} ${f(h * MM)} re f`); }
  line(x1, y1, x2, y2, color, w = .2) { this.ops.push(`${rgb(color)} RG ${f(w * MM)} w ${f(x1 * MM)} ${this.#y(y1)} m ${f(x2 * MM)} ${this.#y(y2)} l S`); }
  /** Контур SVG из команд M, L, C, Z */
  path(d, x, y, k, color) {
    const out = []; let p = [0, 0]; for (let [, c, a] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
      let n = (a.match(/-?[\d.]+/g) || []).map(Number); if (c === 'Q') { const [u, v, X, Y] = n; c = 'C'; n = [p[0] + (u - p[0]) * 2 / 3, p[1] + (v - p[1]) * 2 / 3, X + (u - X) * 2 / 3, Y + (v - Y) * 2 / 3, X, Y]; }      // в PDF есть только кубические кривые
      if (n.length) p = n.slice(-2); out.push(n.map((n, i) => i % 2 ? this.#y(y + n * k) : f((x + n * k) * MM)).join(' ') + { M: ' m', L: ' l', C: ' c', Z: ' h' }[c]);
    }
    this.ops.push(`${rgb(color)} rg ${out.join(' ')} f`);
  }
  /** canvas -> снимок; r — скругление углов, мм */
  image(canvas, x, y, w, h, r = 0, quality = .9) {
    const n = this.images.push({ w: canvas.width, h: canvas.height, data: enc(atob(canvas.toDataURL('image/jpeg', quality).split(',')[1])) }), X = v => f(v * MM), Y = v => this.#y(v), q = r * .448; let clip = '';
    if (r) clip = `${X(x + r)} ${Y(y)} m ${X(x + w - r)} ${Y(y)} l ${X(x + w - q)} ${Y(y)} ${X(x + w)} ${Y(y + q)} ${X(x + w)} ${Y(y + r)} c ${X(x + w)} ${Y(y + h - r)} l ${X(x + w)} ${Y(y + h - q)} ${X(x + w - q)} ${Y(y + h)} ${X(x + w - r)} ${Y(y + h)} c ${X(x + r)} ${Y(y + h)} l ${X(x + q)} ${Y(y + h)} ${X(x)} ${Y(y + h - q)} ${X(x)} ${Y(y + h - r)} c ${X(x)} ${Y(y + r)} l ${X(x)} ${Y(y + q)} ${X(x + q)} ${Y(y)} ${X(x + r)} ${Y(y)} c W n `;
    this.ops.push(`q ${clip}${X(w)} 0 0 ${X(h)} ${X(x)} ${Y(y + h)} cm /I${n} Do Q`);
  }
  /** Строка или абзац шириной wrap; y — базовая линия, size в пунктах. -> y следующей строки */
  text(s, x, y, { size = 10, font = 'r', color = '#000000', align = 0, wrap = 0, lead = 1.38 } = {}) {
    const F = this.fonts[font], rows = []; let row = '';
    for (const w of String(s).split(' ')) { const t = row ? row + ' ' + w : w; if (wrap && row && F.width(t, size) > wrap) { rows.push(row); row = w; } else row = t; } rows.push(row);
    for (const r of rows) { this.ops.push(`BT ${rgb(color)} rg /F${font} ${size} Tf ${f((x - F.width(r, size) * align) * MM)} ${this.#y(y)} Td <${F.code(r)}> Tj ET`); y += size * lead / MM; }
    return y;
  }
  async blob() {
    const obj = [], add = b => obj.push(b), str = (dict, data) => join([enc(`<< ${dict} /Length ${data.length} >>\nstream\n`), data, enc('\nendstream')]), pack = async (dict, data) => { const z = await deflate(data); return str(`${dict} /Filter /FlateDecode`, z); };
    const utf = s => '<FEFF' + [...s].map(c => hex(c.charCodeAt(0))).join('') + '>'; add(''); add('');      // 1 — каталог, 2 — список страниц
    const im = this.images.map((p, i) => `/I${i + 1} ${add(str(`/Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, p.data))} 0 R`), fo = [];
    for (const [k, F] of Object.entries(this.fonts)) {
      const raw = F.file(), file = add(await pack(`/Length1 ${raw.length}`, raw)), g = [...F.used].sort((a, b) => a[0] - b[0]), rows = []; for (let i = 0; i < g.length; i += 100) { const p = g.slice(i, i + 100); rows.push(`${p.length} beginbfchar\n${p.map(([a, c]) => `<${hex(a)}> <${hex(c)}>`).join('\n')}\nendbfchar`); }
      const desc = add(`<< /Type /FontDescriptor /FontName /${F.name} /Flags 32 /FontBBox [${F.box.join(' ')}] /ItalicAngle 0 /Ascent ${F.up} /Descent ${F.down} /CapHeight 700 /StemV 80 /FontFile2 ${file} 0 R >>`);
      const cid = add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${F.name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${desc} 0 R /CIDToGIDMap /Identity /DW 600 /W [${g.map(([a]) => `${a} [${f(F.wide(a))}]`).join(' ')}] >>`);
      const uni = add(await pack('', enc(`/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def /CMapName /Adobe-Identity-UCS def /CMapType 2 def\n1 begincodespacerange <0000> <FFFF> endcodespacerange\n${rows.join('\n')}\nendcmap CMapName currentdict /CMap defineresource pop end end`)));
      fo.push(`/F${k} ${add(`<< /Type /Font /Subtype /Type0 /BaseFont /${F.name} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${uni} 0 R >>`)} 0 R`);
    }
    const res = add(`<< /Font << ${fo.join(' ')} >> /XObject << ${im.join(' ')} >> >>`), kids = [];
    for (const ops of this.pages) { const c = add(await pack('', enc(ops.join('\n')))); kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(this.W * MM)} ${f(this.H * MM)}] /Resources ${res} 0 R /Contents ${c} 0 R >>`) + ' 0 R'); }
    obj[0] = `<< /Type /Catalog /Pages 2 0 R /Lang (${this.lang}) /ViewerPreferences << /DisplayDocTitle true >> >>`; obj[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
    const info = add(`<< /Title ${utf(this.title)} /Author ${utf('Vasily Sugrobov')} >>`), out = [enc('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n')], at = []; let n = out[0].length; const put = b => { out.push(b); n += b.length; };
    obj.forEach((o, i) => { at.push(n); put(enc(`${i + 1} 0 obj\n`)); put(typeof o === 'string' ? enc(o) : o); put(enc('\nendobj\n')); });
    const x = n; put(enc(`xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${at.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${x}\n%%EOF`));
    return new Blob(out, { type: 'application/pdf' });
  }
}
