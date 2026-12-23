/* Builds the downloadable order confirmation as a small PDF, with no outside library. */
(function () {
  const clean = s => String(s).replace(/[’‘]/g, "'").replace(/[–—]/g, '-').normalize('NFC')
    .replace(/[^\x20-\x7e\xa0-\xff]/g, c => c.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\x20-\x7e]/g, '?'));
  const esc = s => clean(s).replace(/[\\()]/g, '\\$&');
  const amountWidth = (s, size) => [...s].reduce((w, c) => w + (/\d/.test(c) ? .556 : /[KES]/.test(c) ? .667 : c === '-' ? .333 : /[ ,.]/.test(c) ? .278 : .556), 0) * size;
  function wrap(s, max) {
    const out = []; let line = '';
    for (let w of clean(s).split(/\s+/)) {
      while (w.length > max) { if (line) { out.push(line); line = ''; } out.push(w.slice(0, max)); w = w.slice(max); }
      if ((line + ' ' + w).trim().length > max) { out.push(line); line = w; } else line = (line + ' ' + w).trim();
    }
    return out.concat(line || []);
  }

  /* sections: [{ title, rows: [[label, value, isAmount?, isBold?]] }] */
  function pdf({ title, subtitle, sections, footer }) {
    const pages = []; let ops, y;
    const text = (x, yy, size, s, bold, grey) => ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${grey ? '.37 .38 .42' : '.09 .095 .11'} rg ${x.toFixed(1)} ${yy.toFixed(1)} Td (${esc(s)}) Tj ET`);
    const page = () => { ops = []; pages.push(ops); y = 780; };
    const need = h => { if (y - h < 60) page(); };
    page();
    ops.push('.106 .11 .125 rg 0 806 595 36 re f');
    ops.push('BT /F2 14 Tf 1 1 1 rg 50 819 Td (Unda) Tj ET');
    y = 766; text(50, y, 20, title, true); y -= 20; text(50, y, 11, subtitle, false, true); y -= 16;
    for (const s of sections) {
      need(60); y -= 20; text(50, y, 12, s.title, true); y -= 8; ops.push(`.82 .86 .84 RG .7 w 50 ${y} m 545 ${y} l S`); y -= 16;
      for (const [label, value, amount, bold] of s.rows) {
        const lines = amount ? [value] : wrap(value, 62), labels = wrap(label, amount ? 70 : 24), n = Math.max(lines.length, labels.length);
        need(n * 14);
        labels.forEach((l, i) => text(50, y - i * 14, 10, l, bold, !bold && !amount));
        lines.forEach((l, i) => text(amount ? 545 - amountWidth(clean(l), 10) : 190, y - i * 14, 10, l, bold));
        y -= n * 14 + 3;
      }
    }
    need(40); y -= 18; wrap(footer, 100).forEach(l => { text(50, y, 9, l, false, true); y -= 12; });

    const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
    const kids = pages.map(p => {
      const body = p.join('\n');
      objs.push(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
      objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${objs.length} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>`);
      return `${objs.length} 0 R`;
    });
    objs[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
    let out = '%PDF-1.4\n'; const at = [];
    objs.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([Uint8Array.from(out, c => c.charCodeAt(0))], { type: 'application/pdf' });
  }
  Unda.pdf = pdf;
})();
