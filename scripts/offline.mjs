import fs from 'node:fs'
const files = fs.readdirSync('dist/assets')
const get = (ext) => fs.readFileSync('dist/assets/' + files.find((n) => n.endsWith(ext)), 'utf8')
const inline = (path, type) =>
  'data:' + type + ';base64,' + fs.readFileSync('dist/' + path).toString('base64')
const icon = inline('guard.svg', 'image/svg+xml')
const js = get('.js').replaceAll('/guard.svg', icon)
const css = get('.css').replaceAll('/fonts/ubuntu.ttf', inline('fonts/ubuntu.ttf', 'font/ttf'))
if (/<\/script|OVERPAY_API_KEY|PAYMENT_API_KEY|RECEIPT_SIGNING_KEY/.test(js))
  throw Error('Unexpected script content')
const html = fs
  .readFileSync('index.html', 'utf8')
  .replace(/<link rel="preload"[^>]*>/, '')
  .replace('/guard.svg', icon)
  .replace(
    '<head>',
    `<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; worker-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">`,
  )
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(/<script type="module"[^>]+><\/script>/, () => '<script type="module">' + js + '</script>')
fs.writeFileSync('DevGuard.html', html)
