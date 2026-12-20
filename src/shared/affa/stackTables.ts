// On a phone a wide table is unreadable, so every plain table turns into a stack of cards (see theme.css, "table.stk").
// This tags each eligible table with its column names so a cell can show its own label.
function tag(t: HTMLTableElement) {
  const heads = Array.from(t.querySelectorAll('thead th')).map(h => (h.textContent ?? '').trim())
  const rows = Array.from(t.querySelectorAll('tbody tr, tfoot tr'))
  // A row may be shorter than the header or have a wide cell (a message row, a group heading): each cell is labelled by the column it starts in.
  const span = (x: Element) => (x as HTMLTableCellElement).colSpan || 1
  const ok = heads.length > 1 && !t.hasAttribute('data-nostack') && rows.every(r => Array.from(r.children).reduce((n, x) => n + span(x), 0) <= heads.length)
  if (!ok) { t.classList.remove('stk'); return }
  t.classList.add('stk')
  rows.forEach(r => { let col = 0; Array.from(r.children).forEach(td => { const label = span(td) > 1 ? '' : heads[col] ?? ''; if (td.getAttribute('data-label') !== label) td.setAttribute('data-label', label); col += span(td) }) })
}

export function watchTables(root: HTMLElement) {
  let raf = 0
  const run = () => { raf = 0; root.querySelectorAll('table').forEach(t => tag(t as HTMLTableElement)) }
  const kick = () => { if (!raf) raf = requestAnimationFrame(run) }
  const mo = new MutationObserver(kick)
  mo.observe(root, { childList: true, subtree: true })
  kick()
  return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf) }
}
