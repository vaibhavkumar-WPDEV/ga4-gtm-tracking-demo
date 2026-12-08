// Conversion tracking demo: GA4 + Google Tag Manager.
// The sample site pushes real dataLayer events. Nothing is sent anywhere:
// the inspector shows what GTM would send to GA4 and Google Ads.
(() => {
  'use strict'
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s))
  const el = (tag, cls, text) => {
    const n = document.createElement(tag)
    if (cls) n.className = cls
    if (text != null) n.textContent = text
    return n
  }

  /* ---------------- Tabs ---------------- */
  const tabs = $$('[role="tab"]')
  function showTab(id, focus) {
    if (!document.getElementById('p-' + id)) id = 'live'
    tabs.forEach((b) => {
      const on = b.dataset.tab === id
      b.setAttribute('aria-selected', String(on))
      b.tabIndex = on ? 0 : -1
      if (on && focus) b.focus()
    })
    $$('.tabpanel').forEach((p) => { p.hidden = p.id !== 'p-' + id })
    if (id === 'report') drawReport()
    hideTip()
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id)
  }
  tabs.forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)))
  $('.tabs').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const i = tabs.findIndex((b) => b.getAttribute('aria-selected') === 'true')
    const n = (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
    showTab(tabs[n].dataset.tab, true)
  })

  /* ---------------- dataLayer + inspector ---------------- */
  window.dataLayer = window.dataLayer || []
  function gtag() { window.dataLayer.push(arguments) }

  const SITE = 'https://larkfieldheating.example'
  const ADS = {
    generate_lead: 'Google Ads conversion: Quote form',
    click_to_call: 'Google Ads conversion: Website call click',
  }
  const list = $('#events')
  const frame = $('.frame')
  const site = $('#site')
  let consent = 'denied'
  let fired = {}

  const clock = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })

  function addEntry({ title, kind, status, params, tags, note, code }) {
    const empty = $('.empty', list)
    if (empty) empty.remove()
    const li = el('li', 'entry ' + kind)
    const head = el('div', 'e-head')
    head.append(el('code', 'e-name', title), el('span', 'chip ' + kind, status), el('time', 'e-time', clock()))
    li.append(head)
    const keys = Object.keys(params || {})
    if (keys.length) {
      const dl = el('dl', 'params')
      keys.forEach((k) => dl.append(el('dt', null, k), el('dd', null, String(params[k]))))
      li.append(dl)
    }
    if (tags && tags.length) {
      const ul = el('ul', 'tags')
      tags.forEach((t) => ul.append(el('li', null, t)))
      li.append(ul)
    }
    if (note) li.append(el('p', 'e-note', note))
    if (code) {
      const d = el('details', 'raw')
      d.append(el('summary', null, 'Show code'), el('pre', null, code))
      li.append(d)
    }
    list.prepend(li)
  }

  function track(event, params = {}, opts = {}) {
    const payload = { event, ...params }
    if (opts.userData) payload.user_data = opts.userData
    window.dataLayer.push(payload)
    const granted = consent === 'granted'
    const tags = [opts.tag || 'GA4 event: ' + event]
    if (ADS[event]) tags.push(ADS[event])
    addEntry({
      title: event,
      kind: granted ? 'sent' : 'ping',
      status: granted ? 'Sent' : 'Cookieless ping',
      params: opts.show || params,
      tags,
      note: opts.note,
      code: opts.code || `dataLayer.push(${JSON.stringify(payload, null, 2)});`,
    })
  }

  function consentDefault() {
    const c = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' }
    const full = { ...c, wait_for_update: 500 }
    gtag('consent', 'default', full)
    addEntry({
      title: 'consent default', kind: 'consent', status: 'Consent', params: c,
      note: 'Set before any tag loads. Until the visitor chooses, tags only send cookieless pings.',
      code: `gtag('consent', 'default', ${JSON.stringify(full, null, 2)});`,
    })
  }

  function setConsent(granted) {
    consent = granted ? 'granted' : 'denied'
    const c = { ad_storage: consent, ad_user_data: consent, ad_personalization: consent, analytics_storage: consent }
    gtag('consent', 'update', c)
    addEntry({
      title: 'consent update', kind: 'consent', status: 'Consent', params: c,
      note: granted ? 'From now on GA4 and Google Ads can use cookies.' : 'The visitor said no. Tags keep sending cookieless pings, which Google uses only for modelling.',
      code: `gtag('consent', 'update', ${JSON.stringify(c, null, 2)});`,
    })
    $('#consent').hidden = true
    frame.classList.remove('has-consent')
    $('#consentState').textContent = 'Consent: ' + (granted ? 'granted' : 'rejected')
  }

  // Normalised the way Google asks for enhanced conversions, then hashed with SHA-256.
  function normEmail(e) {
    const parts = e.trim().toLowerCase().split('@')
    let user = parts[0]
    const domain = parts[1] || ''
    if (domain === 'gmail.com' || domain === 'googlemail.com') user = user.replace(/\./g, '')
    return user + '@' + domain
  }
  function normPhone(p) {
    const d = p.replace(/\D/g, '')
    if (!d) return ''
    if (d.length === 10) return '+1' + d
    return '+' + d
  }
  async function sha256(s) {
    if (!window.crypto || !crypto.subtle) return 'needs-https'
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  const short = (h) => h.slice(0, 16) + '…'

  function pageLoad() {
    list.textContent = ''
    fired = {}
    consent = 'denied'
    $('#consentState').textContent = 'Consent: denied by default'
    $('#consent').hidden = false
    frame.classList.add('has-consent')
    $('#chatbox').hidden = true
    $('#thanks').hidden = true
    $('#q-error').hidden = true
    $('#quote').reset()
    $$('.s-faq details').forEach((d) => { d.open = false })
    site.scrollTop = 0
    consentDefault()
    track('page_view',
      { page_location: SITE + '/ac-repair', page_title: 'Same-day AC repair | Larkfield Heating & Air' },
      { tag: 'Google tag: GA4 page_view', code: "// Sent by the Google tag (GA4 configuration) on every page load.\ngtag('config', 'G-XXXXXXXXXX');" })
  }

  $('#reload').addEventListener('click', pageLoad)
  $('#clear').addEventListener('click', () => {
    list.textContent = ''
    list.append(el('li', 'empty', 'Cleared. New events will show here.'))
  })
  $('#accept').addEventListener('click', () => setConsent(true))
  $('#reject').addEventListener('click', () => setConsent(false))

  $('#call').addEventListener('click', (e) => {
    e.preventDefault()
    track('click_to_call', { link_url: 'tel:+15550142290', link_location: 'header' },
      { note: 'The demo does not dial. On a real site the phone app opens and the call counts as a conversion.' })
  })
  $('#download').addEventListener('click', (e) => {
    e.preventDefault()
    track('file_download', { file_name: 'larkfield-price-list-2026.pdf', file_extension: 'pdf', link_url: SITE + '/files/larkfield-price-list-2026.pdf' })
  })
  $('#toQuote').addEventListener('click', (e) => {
    e.preventDefault()
    site.scrollTo({ top: $('#quote').offsetTop - 12, behavior: 'smooth' })
  })
  $('#chat').addEventListener('click', () => {
    const box = $('#chatbox')
    if (!box.hidden) return
    box.hidden = false
    track('chat_open', { chat_location: 'ac-repair page' })
  })
  $('#chatClose').addEventListener('click', () => { $('#chatbox').hidden = true })
  $$('.s-faq details').forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) track('faq_open', { faq_question: d.dataset.q })
  }))
  site.addEventListener('scroll', () => {
    if (fired.scroll) return
    if (site.scrollTop + site.clientHeight >= site.scrollHeight * 0.9) {
      fired.scroll = true
      track('scroll', { percent_scrolled: 90 }, { tag: 'GA4 event: scroll (Tag Manager scroll depth trigger)' })
    }
  }, { passive: true })

  const form = $('#quote')
  form.addEventListener('focusin', () => {
    if (fired.form_start) return
    fired.form_start = true
    track('form_start', { form_id: 'quote_form' })
  })
  $('#fill').addEventListener('click', () => {
    $('#q-name').value = 'Jordan Lee'
    $('#q-email').value = 'Jordan.Lee@Example.com'
    $('#q-phone').value = '(555) 014-7788'
    $('#q-service').value = 'ac_repair'
  })
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const name = $('#q-name').value.trim()
    const email = $('#q-email').value.trim()
    const phone = $('#q-phone').value.trim()
    const service = $('#q-service').value
    const missing = []
    if (!name) missing.push('your name')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) missing.push('a valid email')
    if (!service) missing.push('a service')
    const err = $('#q-error')
    if (missing.length) {
      err.textContent = 'Please add ' + missing.join(', ') + '.'
      err.hidden = false
      return
    }
    err.hidden = true
    const userData = { sha256_email_address: await sha256(normEmail(email)) }
    const ph = normPhone(phone)
    if (ph) userData.sha256_phone_number = await sha256(ph)
    $('#thanks').hidden = false
    const params = { form_id: 'quote_form', service, value: 150, currency: 'USD' }
    const show = { ...params, 'user_data.sha256_email_address': short(userData.sha256_email_address) }
    if (userData.sha256_phone_number) show['user_data.sha256_phone_number'] = short(userData.sha256_phone_number)
    track('generate_lead', params, {
      userData, show,
      note: 'GA4 gets the event with no personal data. Only the Google Ads tag reads user_data, as SHA-256 hashes, for enhanced conversions.',
    })
  })

  /* ---------------- Lead report (sample data) ---------------- */
  const FUNNEL = [
    { label: 'Sessions', value: 4812 },
    { label: 'Engaged sessions', value: 2936 },
    { label: 'Started the quote form', value: 412 },
    { label: 'Sent the quote form', value: 163 },
  ]
  const CHANNELS = [
    { label: 'Organic Search', value: 61 },
    { label: 'Paid Search', value: 52 },
    { label: 'Direct', value: 22 },
    { label: 'Business Profile', value: 18 },
    { label: 'Referral', value: 10 },
  ]
  const DAILY = [7, 6, 8, 6, 3, 2, 6, 8, 7, 7, 5, 1, 2, 10, 6, 6, 8, 9, 3, 2, 10, 6, 9, 8, 6, 1, 2, 9]
  const dayOf = (i) => new Date(2026, 10, 10 + i)
  const LEADS = 163
  const fmt = (n) => n.toLocaleString('en-US')
  const pct = (a, b) => ((a / b) * 100).toFixed(1) + '%'

  const NS = 'http://www.w3.org/2000/svg'
  const svgEl = (tag, attrs) => {
    const n = document.createElementNS(NS, tag)
    for (const k in attrs) n.setAttribute(k, attrs[k])
    return n
  }
  const tip = $('#tip')
  function showTip(x, y, value, label) {
    tip.textContent = ''
    tip.append(el('b', null, value), el('span', null, label))
    tip.hidden = false
    const r = tip.getBoundingClientRect()
    let left = x + 14
    let top = y + 14
    if (left + r.width > innerWidth - 8) left = x - r.width - 14
    if (top + r.height > innerHeight - 8) top = y - r.height - 14
    tip.style.left = Math.max(8, left) + 'px'
    tip.style.top = Math.max(8, top) + 'px'
  }
  function hideTip() { tip.hidden = true }

  // Horizontal bars: 20px thick, square at the baseline, 4px rounded end, one value at the tip.
  function hbars(host, rows, { labelW, title, tipFor }) {
    host.textContent = ''
    const W = Math.max(280, host.clientWidth)
    const barH = 20
    const gap = 16
    const valueW = 54
    const H = rows.length * (barH + gap) - gap
    const max = Math.max(...rows.map((r) => r.value))
    const plotW = W - labelW - valueW
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'list', 'aria-label': title })
    rows.forEach((r, i) => {
      const y = i * (barH + gap)
      const w = Math.max(3, (r.value / max) * plotW)
      const x0 = labelW
      const x1 = labelW + w
      const rr = Math.min(4, w / 2)
      const t = tipFor(r, i)
      const g = svgEl('g', { class: 'bar', tabindex: '0', role: 'listitem', 'aria-label': `${r.label}: ${t.value}. ${t.label}` })
      const hit = svgEl('rect', { class: 'hit', x: 0, y: y - gap / 2 + 1, width: W, height: barH + gap - 2, rx: 6, fill: 'transparent' })
      const cat = svgEl('text', { class: 'cat', x: 0, y: y + barH / 2, 'dominant-baseline': 'central' })
      cat.textContent = r.label
      const bar = svgEl('path', { class: 'mark', d: `M${x0},${y}H${x1 - rr}A${rr},${rr} 0 0 1 ${x1},${y + rr}V${y + barH - rr}A${rr},${rr} 0 0 1 ${x1 - rr},${y + barH}H${x0}Z` })
      const val = svgEl('text', { class: 'val', x: x1 + 8, y: y + barH / 2, 'dominant-baseline': 'central' })
      val.textContent = fmt(r.value)
      g.append(hit, cat, bar, val)
      g.addEventListener('pointermove', (e) => showTip(e.clientX, e.clientY, t.value, t.label))
      g.addEventListener('pointerleave', hideTip)
      g.addEventListener('focus', () => {
        const b = bar.getBoundingClientRect()
        showTip(b.right, b.top, t.value, t.label)
      })
      g.addEventListener('blur', hideTip)
      svg.append(g)
    })
    host.append(svg)
  }

  // Line with a crosshair that snaps to the nearest day. Arrow keys work too.
  function lineChart(host, values) {
    host.textContent = ''
    const W = Math.max(300, host.clientWidth)
    const H = 230
    const m = { l: 34, r: 30, t: 14, b: 30 }
    const n = values.length
    const ymax = Math.ceil(Math.max(...values) / 5) * 5
    const X = (i) => m.l + (i * (W - m.l - m.r)) / (n - 1)
    const Y = (v) => m.t + (1 - v / ymax) * (H - m.t - m.b)
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': 'Quote form leads per day, Nov 10 to Dec 7, 2026. Between 1 and 10 leads a day. The table below lists every day.' })
    for (let v = 0; v <= ymax; v += 5) {
      svg.append(svgEl('line', { class: 'grid', x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v) }))
      const t = svgEl('text', { class: 'axis', x: m.l - 8, y: Y(v), 'text-anchor': 'end', 'dominant-baseline': 'central' })
      t.textContent = v
      svg.append(t)
    }
    const short = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    ;[0, 7, 14, 21, n - 1].forEach((i) => {
      const t = svgEl('text', { class: 'axis', x: X(i), y: H - 8, 'text-anchor': i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle' })
      t.textContent = short(dayOf(i))
      svg.append(t)
    })
    const d = values.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join('')
    svg.append(svgEl('path', { class: 'area', d: d + `L${X(n - 1)},${Y(0)}L${X(0)},${Y(0)}Z` }))
    svg.append(svgEl('path', { class: 'line', d }))
    svg.append(svgEl('circle', { class: 'dot', cx: X(n - 1), cy: Y(values[n - 1]), r: 4 }))
    const end = svgEl('text', { class: 'val', x: X(n - 1) + 9, y: Y(values[n - 1]), 'dominant-baseline': 'central' })
    end.textContent = values[n - 1]
    svg.append(end)

    const cross = svgEl('line', { class: 'cross', y1: m.t, y2: H - m.b, visibility: 'hidden' })
    const hot = svgEl('circle', { class: 'dot', r: 5, visibility: 'hidden' })
    const overlay = svgEl('rect', { x: m.l - 6, y: 0, width: W - m.l - m.r + 12, height: H - m.b, fill: 'transparent', tabindex: '0', 'aria-label': 'Daily leads. Use the left and right arrow keys to read each day.' })
    svg.append(cross, hot, overlay)
    let idx = n - 1
    const place = (i) => {
      const r = svg.getBoundingClientRect()
      return [r.left + (X(i) / W) * r.width, r.top + (Y(values[i]) / H) * r.height]
    }
    const show = (i, cx, cy) => {
      idx = i
      cross.setAttribute('x1', X(i))
      cross.setAttribute('x2', X(i))
      cross.setAttribute('visibility', 'visible')
      hot.setAttribute('cx', X(i))
      hot.setAttribute('cy', Y(values[i]))
      hot.setAttribute('visibility', 'visible')
      const label = dayOf(i).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
      showTip(cx, cy, `${values[i]} lead${values[i] === 1 ? '' : 's'}`, label)
    }
    const hide = () => {
      cross.setAttribute('visibility', 'hidden')
      hot.setAttribute('visibility', 'hidden')
      hideTip()
    }
    overlay.addEventListener('pointermove', (e) => {
      const r = svg.getBoundingClientRect()
      const x = ((e.clientX - r.left) / r.width) * W
      const i = Math.max(0, Math.min(n - 1, Math.round(((x - m.l) / (W - m.l - m.r)) * (n - 1))))
      show(i, e.clientX, e.clientY)
    })
    overlay.addEventListener('pointerleave', hide)
    overlay.addEventListener('blur', hide)
    overlay.addEventListener('focus', () => show(idx, ...place(idx)))
    overlay.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      const i = Math.max(0, Math.min(n - 1, idx + (e.key === 'ArrowRight' ? 1 : -1)))
      show(i, ...place(i))
    })
    host.append(svg)
  }

  function table(host, head, rows) {
    host.textContent = ''
    const t = el('table')
    const thead = el('thead')
    const hr = el('tr')
    head.forEach((h, i) => hr.append(el('th', i ? 'n' : null, h)))
    thead.append(hr)
    const tb = el('tbody')
    rows.forEach((r) => {
      const tr = el('tr')
      r.forEach((c, i) => tr.append(el('td', i ? 'n' : null, c)))
      tb.append(tr)
    })
    t.append(thead, tb)
    host.append(t)
  }

  let tablesDone = false
  let lastWidth = 0
  function drawCharts() {
    hbars($('#funnel'), FUNNEL, {
      labelW: 172, title: 'Sessions that reached each step',
      tipFor: (r, i) => ({ value: fmt(r.value), label: i ? `${r.label}, ${pct(r.value, FUNNEL[i - 1].value)} of the step before` : r.label }),
    })
    hbars($('#channels'), CHANNELS, {
      labelW: 128, title: 'Leads by channel',
      tipFor: (r) => ({ value: `${r.value} leads`, label: `${r.label}, ${pct(r.value, LEADS)} of all leads` }),
    })
    lineChart($('#daily'), DAILY)
  }
  function drawReport() {
    drawCharts()
    lastWidth = $('.charts').clientWidth
    if (tablesDone) return
    tablesDone = true
    table($('#funnel-table'), ['Step', 'Sessions', 'Of step before'], FUNNEL.map((r, i) => [r.label, fmt(r.value), i ? pct(r.value, FUNNEL[i - 1].value) : '']))
    table($('#channels-table'), ['Channel', 'Leads', 'Share'], CHANNELS.map((r) => [r.label, String(r.value), pct(r.value, LEADS)]))
    table($('#daily-table'), ['Date', 'Leads'], DAILY.map((v, i) => [dayOf(i).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }), String(v)]))
    new ResizeObserver(() => {
      const w = $('.charts').clientWidth
      if ($('#p-report').hidden || w === lastWidth) return
      lastWidth = w
      drawCharts()
    }).observe($('.charts'))
  }

  pageLoad()
  showTab((location.hash || '#live').slice(1))
  window.addEventListener('hashchange', () => showTab((location.hash || '#live').slice(1)))
})()
