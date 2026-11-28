import { report, type Workspace } from '../shared/domain'
export async function exportReport(
  w: Workspace,
  period: 'Daily' | 'Weekly',
  format: string,
  now: Date,
) {
  const data = report(w, period, now),
    base = 'cyborg-' + period.toLowerCase() + '-' + data.to.slice(0, 10),
    json = JSON.stringify(data, null, 2)
  async function pdf() {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF()
    doc.setFontSize(11)
    let y = 18
    for (const line of data.markdown.split('\n')) {
      for (const part of doc.splitTextToSize(line || ' ', 173)) {
        if (y > 278) {
          doc.addPage()
          y = 18
        }
        doc.text(part, 18, y)
        y += 5.5
      }
    }
    return new Uint8Array(doc.output('arraybuffer'))
  }
  let blob: Blob
  if (format === 'pdf')
    blob = new Blob([new Uint8Array(await pdf()).buffer], {
      type: 'application/pdf',
    })
  else if (format === 'zip') {
    const { zipSync, strToU8 } = await import('fflate')
    const zipped = zipSync({
      [base + '.md']: strToU8(data.markdown),
      [base + '.json']: strToU8(json),
      [base + '.pdf']: await pdf(),
    })
    blob = new Blob([new Uint8Array(zipped).buffer], {
      type: 'application/zip',
    })
  } else
    blob = new Blob([format === 'json' ? json : data.markdown], {
      type: format === 'json' ? 'application/json' : 'text/markdown',
    })
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.href = url
  a.download = base + '.' + format
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
