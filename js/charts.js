(function () {
  window.Dompetku = window.Dompetku || {};

  // Bar chart SVG persis gaya layar kanan gambar referensi (background track + bar ungu solid + pill tooltip)
  window.Dompetku.renderBarChartSVG = function (items, activeIndex) {
    const W = 380;
    const H = 205;
    const padL = 44;
    const padR = 12;
    const padT = 26;
    const padB = 30;
    const chartW = W - padL - padR;
    const chartH = H - padT - padB;

    const rawMax = Math.max(...items.map(i => i.value), 10000);
    const niceStep = getNiceStep(rawMax / 5);
    const maxVal = niceStep * 5;

    let gridLines = '';
    for (let i = 0; i <= 5; i++) {
      const y = padT + chartH - (chartH * i) / 5;
      const val = niceStep * i;
      const label = val === 0 ? 'Rp 0' : window.Dompetku.store.formatCompact(val);
      gridLines += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" font-weight="600" fill="#8A8FA8">${label}</text>`;
      gridLines += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#F2F3F9" stroke-width="1" />`;
    }

    const slot = chartW / Math.max(items.length, 1);
    const barW = Math.min(20, Math.max(10, slot * 0.44));

    let bars = '';
    items.forEach((item, idx) => {
      const cx = padL + slot * idx + slot / 2;
      const x = cx - barW / 2;
      const ratio = Math.min(1, (item.value || 0) / maxVal);
      const bh = Math.max(item.value > 0 ? 6 : 0, ratio * chartH);
      const y = padT + chartH - bh;
      const isSelected = idx === activeIndex;
      const fill = isSelected ? '#5151CF' : '#6C6CE3';

      bars += `
        <g class="bar-hit" data-bar-index="${idx}" style="cursor:pointer;">
          <rect x="${cx - slot / 2}" y="${padT}" width="${slot}" height="${chartH + padB}" fill="transparent"/>
          <rect x="${x}" y="${padT}" width="${barW}" height="${chartH}" rx="${Math.min(6, barW / 2)}" fill="#F0F1F8"/>
          ${bh > 0 ? `<rect x="${x}" y="${y}" width="${barW}" height="${bh}" rx="${Math.min(6, barW / 2)}" fill="${fill}"/>` : ''}
          <text x="${cx}" y="${H - 10}" text-anchor="middle" font-size="10.5" font-weight="${isSelected ? '800' : '600'}" fill="${isSelected ? '#6464D9' : '#7D8196'}">${item.label}</text>
        </g>`;
    });

    let tooltip = '';
    if (activeIndex >= 0 && activeIndex < items.length) {
      const sel = items[activeIndex];
      const cx = padL + slot * activeIndex + slot / 2;
      const ratio = Math.min(1, (sel.value || 0) / maxVal);
      const bh = Math.max(sel.value > 0 ? 6 : 0, ratio * chartH);
      const barTop = padT + chartH - bh;
      const txt = window.Dompetku.store.formatCompact(sel.value);
      const pillW = Math.max(46, txt.length * 8 + 18);
      const pillX = Math.max(padL, Math.min(W - padR - pillW, cx - pillW / 2));
      const pillY = Math.max(4, barTop - 27);

      tooltip = `
        <g pointer-events="none">
          <rect x="${pillX}" y="${pillY}" width="${pillW}" height="21" rx="7" fill="#5D5DD6"/>
          <path d="M${cx - 4} ${pillY + 21} L${cx + 4} ${pillY + 21} L${cx} ${pillY + 25} Z" fill="#5D5DD6"/>
          <text x="${pillX + pillW / 2}" y="${pillY + 14}" text-anchor="middle" font-size="10" font-weight="700" fill="#FFFFFF">${txt}</text>
        </g>`;
    }

    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Grafik statistik keuangan">${gridLines}${bars}${tooltip}</svg>`;
  };

  function getNiceStep(val) {
    if (val <= 0) return 50000;
    const pow = Math.pow(10, Math.floor(Math.log10(val)));
    const frac = val / pow;
    if (frac <= 1) return 1 * pow;
    if (frac <= 2) return 2 * pow;
    if (frac <= 2.5) return 2.5 * pow;
    if (frac <= 5) return 5 * pow;
    return 10 * pow;
  }

  // Donut chart SVG persis gaya layar kanan gambar referensi (gradasi ungu-lavender)
  window.Dompetku.renderDonutChartSVG = function (segments) {
    const size = 140;
    const cx = size / 2;
    const cy = size / 2;
    const r = 49;
    const strokeW = 22;
    const circ = 2 * Math.PI * r;

    if (!segments || segments.length === 0) {
      return `<svg viewBox="0 0 ${size} ${size}" width="100%" height="100%">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#EFEFF9" stroke-width="${strokeW}"/>
      </svg>`;
    }

    const total = segments.reduce((s, x) => s + x.value, 0) || 1;
    let offset = 0;
    let arcs = '';

    segments.forEach(seg => {
      const dash = (seg.value / total) * circ;
      arcs += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${seg.color}" stroke-width="${strokeW}"
        stroke-dasharray="${dash} ${circ - dash}" stroke-dashoffset="${-offset}"
        transform="rotate(-90 ${cx} ${cy})" stroke-linecap="butt"/>`;
      offset += dash;
    });

    return `<svg viewBox="0 0 ${size} ${size}" width="100%" height="100%" role="img" aria-label="Grafik proporsi transaksi">${arcs}</svg>`;
  };
})();
