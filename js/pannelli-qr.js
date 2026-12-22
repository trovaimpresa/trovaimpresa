/* ============================================================
   PANNELLI — QR CODE
   Codice UGUALE nei tre pannelli (impresa, artigiano, professionisti):
   caricamento della libreria, colori, anteprima e scaricamento del QR code della scheda.
   Si carica PRIMA dello script grande della pagina.
   Usa dalla pagina: sb, impresaCorrente, esc e le altre funzioni comuni.
   ============================================================ */

/* --- QR Code profilo (copiato da pannello-artigiano) --- */
let _qrCodeInstance = null;

let _qrCodeCurrentColor = '#000000';

let _qrCodeLibPromise = null;

function _caricaQRCodeStylingLib() {
  if (_qrCodeLibPromise) return _qrCodeLibPromise;
  _qrCodeLibPromise = new Promise((resolve, reject) => {
    if (window.QRCodeStyling) return _qrProvaLogo().then(resolve);
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/qr-code-styling@1.6.0-rc.1/lib/qr-code-styling.js';
    s.onload = () => _qrProvaLogo().then(resolve);
    s.onerror = () => { _qrCodeLibPromise = null; reject(new Error('Impossibile caricare la libreria QR Code')); };
    document.head.appendChild(s);
  });
  return _qrCodeLibPromise;
}

function _qrTargetUrl() {
  /* 22 dic 2026: indirizzo corto, uguale all'adesivo: cosi' chi arriva dal codice si conta (netlify.toml, /q/) */
  return `https://trovaimpresa.com/q/${impresaCorrente.id}`;
}

/* 22 dic 2026: se l'immagine in mezzo non si carica la libreria resta ferma per sempre e il PNG
   non parte. Si prova prima: senza logo, o col logo rotto, si mette il simbolo di TrovaImpresa.
   (Prima si cercava /img/logo.png, che non esiste.) */
let _qrLogoRotto = false;

function _qrProvaLogo() {
  return new Promise(ok => {
    if (!impresaCorrente || !impresaCorrente.logo_url) return ok();
    const im = new Image(), fine = rotto => { _qrLogoRotto = rotto; ok(); };
    im.crossOrigin = 'anonymous';
    im.onload = () => fine(false); im.onerror = () => fine(true);
    setTimeout(() => { if (!im.complete) fine(true); }, 6000);
    im.src = impresaCorrente.logo_url;
  });
}

function _qrLogoUrl() {
  return (!_qrLogoRotto && impresaCorrente && impresaCorrente.logo_url) || '/img/app/trovaimpresa-512.png';
}

function _qrColorDefault() {
  const pers = (impresaCorrente && impresaCorrente.personalizzazione) || {};
  return pers.colore_header || '#000000';
}

function _qrConfig(size, color) {
  return {
    width: size,
    height: size,
    type: 'canvas',
    data: _qrTargetUrl(),
    image: _qrLogoUrl(),
    dotsOptions: { color: color, type: 'rounded' },
    backgroundOptions: { color: '#ffffff' },
    imageOptions: { crossOrigin: 'anonymous', margin: 6, imageSize: 0.25 },
    cornersSquareOptions: { color: color, type: 'extra-rounded' },
    cornersDotOptions: { color: color }
  };
}

function aggiornaColoreQRCode(nuovoColore) {
  _qrCodeCurrentColor = nuovoColore;
  if (!_qrCodeInstance) return;
  _qrCodeInstance.update({
    dotsOptions: { color: nuovoColore, type: 'rounded' },
    cornersSquareOptions: { color: nuovoColore, type: 'extra-rounded' },
    cornersDotOptions: { color: nuovoColore }
  });
}

async function scaricaQRCodePNG() {
  if (!impresaCorrente) return;
  try {
    await _caricaQRCodeStylingLib();
    const qrDownload = new QRCodeStyling(_qrConfig(1024, _qrCodeCurrentColor));
    await qrDownload.download({ name: `qr-trovaimpresa-${impresaCorrente.id}`, extension: 'png' });
    const box = document.getElementById('qrSuccessBox');
    if (box) box.style.display = 'block';
  } catch (err) {
    alert('Errore durante il download: ' + err.message);
  }
}
