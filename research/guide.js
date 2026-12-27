(() => {
  'use strict';
  const data = JSON.parse(document.getElementById('measurements-data').textContent);
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (en, cn) => zh ? cn : en;
  const number = (value, digits) => value.toLocaleString('en-US', {
    minimumFractionDigits: digits, maximumFractionDigits: digits
  });

  function batchChart(dataset) {
    const rows = data.batch[dataset];
    const ceiling = Math.max(...rows.flatMap(row => [row[1], row[2]]));
    const series = rows.map(([batch, full, routed, gain]) =>
      '<div class="vel"><span>' + batch + '</span><span class="rails" aria-hidden="true">' +
      [full, routed].map(value => '<i style="width:' + (value / ceiling * 100) + '%"></i>').join('') +
      '</span><span>' + number(full, 1) + '</span><span>' + number(routed, 1) +
      '</span><b>+' + number(gain, 1) + '%</b></div>'
    ).join('');
    return '<div class="vel"><span>' + t('Batch', '并发') + '</span><span>token/s</span><span>' +
      t('Full', '全词表') + '</span><span>' + t('Switch', '切换') + '</span><span>' +
      t('Gain', '增幅') + '</span></div>' + series;
  }

  function kernelTable(bits) {
    const methods = ['Dequant', 'Unpack', 'UBIT', bits === '4' ? 'llama.cpp Q4_0' : 'llama.cpp Q' + bits + '_K_0'];
    const table = document.querySelector('[data-for="bits"] .tabwrap').cloneNode(true);
    table.querySelector('thead th').textContent = bits + t('-bit weights', ' 位权重');
    table.querySelectorAll('tbody tr').forEach((row, i) => {
      const [p, d, seconds] = data.bits[bits][i];
      const values = [methods[i], number(p, 0), number(d, 1), number(seconds, 2) + ' s'];
      [...row.cells].forEach((cell, j) => cell.textContent = values[j]);
    });
    const [,,ubit, reference] = data.bits[bits];
    const pct = 100 * (1 - ubit[2] / reference[2]);
    const change = number(pct, 1) + '%';
    const label = t(
      'At ' + bits + ' bits, the UBIT run took ' + change + ' less time than the llama.cpp run.',
      bits + ' 位配置下，UBIT 这次运行的总耗时比 llama.cpp 短 ' + change + '。'
    );
    return table.outerHTML + '<p class="reading">' + label + '</p>';
  }

  document.querySelectorAll('[data-picker]').forEach(group => {
    const mode = group.dataset.picker;
    const panel = document.querySelector('[data-viz="' + mode + '"]');
    const fallback = document.querySelector('[data-for="' + mode + '"]');
    const buttons = group.querySelectorAll('button');
    function render(button) {
      const key = button.dataset.key;
      const markup = mode === 'bits' ? kernelTable(key) : batchChart(key);
      panel.innerHTML = markup;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    }
    render(group.querySelector('[aria-pressed="true"]'));
    panel.setAttribute('aria-live', 'polite');
    panel.setAttribute('aria-atomic', 'true');
    buttons.forEach(button => button.addEventListener('click', () => render(button)));
    fallback.classList.add('enhanced');
    panel.hidden = false;
    group.hidden = false;
  });

  const language = document.querySelector('[data-language]');
  const alternate = language.getAttribute('href');
  function followSection() {
    const key = location.hash.slice(1);
    const section = document.getElementById(key);
    language.setAttribute('href', alternate + (section?.matches('section.sheet') ? '#' + key : ''));
  }
  window.addEventListener('hashchange', followSection);
  followSection();
})();
