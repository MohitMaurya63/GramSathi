// Clean client-side Excel (.xls), CSV, and Print-to-PDF (Unicode/Hindi safe) report exporters

const escHtml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const exportToExcel = ({
  filename = 'gramsathi-report',
  title = 'GramSathi Report',
  subtitle = '',
  kpis = [],
  columns = [],
  rows = []
}) => {
  const kpiRows = kpis
    .map(
      (k) =>
        `<tr><td style="font-weight:bold;background:#ecfdf5;padding:6px 10px;border:1px solid #cbd5e1;">${escHtml(
          k.label
        )}</td><td style="padding:6px 10px;border:1px solid #cbd5e1;">${escHtml(k.value)}</td></tr>`
    )
    .join('');

  const headCells = columns
    .map(
      (c) =>
        `<th style="background:#059669;color:#ffffff;font-weight:bold;padding:8px 10px;border:1px solid #047857;text-align:left;">${escHtml(
          c.label
        )}</th>`
    )
    .join('');

  const bodyRows = rows
    .map((r) => {
      const cells = columns
        .map(
          (c) =>
            `<td style="padding:6px 10px;border:1px solid #e2e8f0;">${escHtml(
              typeof c.accessor === 'function' ? c.accessor(r) : r[c.key]
            )}</td>`
        )
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="UTF-8" />
        <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>
          <x:Name>Report</x:Name>
          <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
        </x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
      </head>
      <body style="font-family:Arial, sans-serif;">
        <h2>${escHtml(title)}</h2>
        ${subtitle ? `<p style="color:#475569;">${escHtml(subtitle)}</p>` : ''}
        <p style="color:#64748b;font-size:12px;">Generated: ${escHtml(new Date().toLocaleString('en-IN'))}</p>
        ${kpis.length ? `<table>${kpiRows}</table><br/>` : ''}
        <table>
          <thead><tr>${headCells}</tr></thead>
          <tbody>${bodyRows}</tbody>
        </table>
      </body>
    </html>`;

  const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}_${new Date().toISOString().slice(0, 10)}.xls`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

export const exportToCsv = ({ filename = 'gramsathi-report', columns = [], rows = [] }) => {
  const header = columns.map((c) => `"${String(c.label).replace(/"/g, '""')}"`).join(',');
  const lines = rows.map((r) =>
    columns
      .map((c) => {
        const v = typeof c.accessor === 'function' ? c.accessor(r) : r[c.key];
        return `"${String(v ?? '').replace(/"/g, '""')}"`;
      })
      .join(',')
  );
  const blob = new Blob(['\uFEFF' + [header, ...lines].join('\n')], {
    type: 'text/csv;charset=utf-8;'
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

export const exportToPdf = ({
  title = 'GramSathi Report',
  subtitle = '',
  kpis = [],
  columns = [],
  rows = []
}) => {
  const win = window.open('', '_blank', 'width=1024,height=768');
  if (!win) return false;

  const kpiCards = kpis
    .map(
      (k) => `
      <div class="kpi">
        <div class="kpi-label">${escHtml(k.label)}</div>
        <div class="kpi-val">${escHtml(k.value)}</div>
      </div>`
    )
    .join('');

  const headCells = columns.map((c) => `<th>${escHtml(c.label)}</th>`).join('');
  const bodyRows = rows
    .map((r) => {
      const tds = columns
        .map(
          (c) =>
            `<td>${escHtml(typeof c.accessor === 'function' ? c.accessor(r) : r[c.key])}</td>`
        )
        .join('');
      return `<tr>${tds}</tr>`;
    })
    .join('');

  win.document.write(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escHtml(title)}</title>
        <style>
          body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color: #0f172a; margin: 24px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #059669; padding-bottom: 12px; margin-bottom: 16px; }
          .brand { font-size: 11px; font-weight: 800; color: #059669; text-transform: uppercase; letter-spacing: 0.08em; }
          h1 { margin: 4px 0 2px; font-size: 20px; }
          .sub { font-size: 12px; color: #475569; margin: 0; }
          .meta { font-size: 11px; color: #64748b; text-align: right; }
          .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
          .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; background: #f8fafc; }
          .kpi-label { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; }
          .kpi-val { font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 2px; }
          table { width: 100%; border-collapse: collapse; font-size: 11px; }
          th { background: #059669; color: #fff; text-align: left; padding: 7px 8px; font-weight: 700; }
          td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; vertical-align: top; }
          tr:nth-child(even) td { background: #f8fafc; }
          @media print { body { margin: 12px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="brand">GramSathi • Smart Rural Governance</div>
            <h1>${escHtml(title)}</h1>
            ${subtitle ? `<p class="sub">${escHtml(subtitle)}</p>` : ''}
          </div>
          <div class="meta">
            <div>${escHtml(new Date().toLocaleDateString('en-IN'))}</div>
            <div>${escHtml(new Date().toLocaleTimeString('en-IN'))}</div>
          </div>
        </div>
        ${kpis.length ? `<div class="kpis">${kpiCards}</div>` : ''}
        <table>
          <thead><tr>${headCells}</tr></thead>
          <tbody>${bodyRows || `<tr><td colspan="${columns.length}" style="text-align:center;padding:18px;color:#64748b;">No records available</td></tr>`}</tbody>
        </table>
        <script>
          window.onload = function() { setTimeout(function() { window.print(); }, 250); };
        </script>
      </body>
    </html>
  `);
  win.document.close();
  return true;
};
