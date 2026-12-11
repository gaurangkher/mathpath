/* Getting files and text out of the app: download, share sheet, clipboard, and reading a picked file. */
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* resolves when shared; rejects with the browser's error (AbortError when the user closed the share sheet) */
const shareFile = (name, text, type, title) => navigator.share({ files: [new File([text], name, { type })], title });

/* resolves when copied; rejects when the clipboard is not available or refused */
function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
  return Promise.reject(new Error('no clipboard'));
}

/* reads a picked file as text: cb(err, text) */
function readText(file, cb) {
  const r = new FileReader();
  r.onload = () => cb(null, String(r.result || ''));
  r.onerror = () => cb(new Error('read failed'));
  r.readAsText(file);
}

export { copyText, download, readText, shareFile };
