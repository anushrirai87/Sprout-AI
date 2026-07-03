/* ===========================================================
   export.js — copy, download (txt/doc/pdf), print, share
   =========================================================== */

const Exporter = (() => {

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback for older browsers / non-secure contexts
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    }
  }

  function downloadTxt(text, filename = 'sprout-content.txt') {
    downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), filename);
  }

  function downloadDoc(text, filename = 'sprout-content.doc') {
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8"><title>Sprout Content</title></head>
      <body>${text.split('\n').map(p => `<p>${Utils.escapeHtml(p) || '&nbsp;'}</p>`).join('')}</body></html>`;
    downloadBlob(new Blob(['\ufeff', html], { type: 'application/msword' }), filename);
  }

  function downloadPdf(text, filename = 'sprout-content.pdf') {
    if (!window.jspdf) {
      Utils.toast('PDF library failed to load — try again or use .doc/.txt.', 'error');
      return;
    }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 48;
    const maxWidth = doc.internal.pageSize.getWidth() - margin * 2;
    const lineHeight = 16;
    const pageHeight = doc.internal.pageSize.getHeight() - margin * 2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    const lines = doc.splitTextToSize(text, maxWidth);

    let y = margin;
    lines.forEach(line => {
      if (y > margin + pageHeight) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += lineHeight;
    });
    doc.save(filename);
  }

  function printText(text, title = 'Sprout Content') {
    const win = window.open('', '_blank');
    if (!win) {
      Utils.toast('Pop-up blocked — allow pop-ups to print.', 'error');
      return;
    }
    win.document.write(`<!DOCTYPE html><html><head><title>${Utils.escapeHtml(title)}</title>
      <style>body{font-family:Georgia,serif;max-width:720px;margin:40px auto;line-height:1.6;white-space:pre-wrap;padding:0 20px;}</style>
      </head><body>${Utils.escapeHtml(text)}</body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  }

  async function share(text, title = 'Sprout Content') {
    if (navigator.share) {
      try {
        await navigator.share({ title, text });
        return true;
      } catch { return false; }
    }
    const ok = await copyToClipboard(text);
    if (ok) Utils.toast('Sharing not supported here — copied to clipboard instead.', 'info');
    return ok;
  }

  return { copyToClipboard, downloadTxt, downloadDoc, downloadPdf, printText, share };
})();