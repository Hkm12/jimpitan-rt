import QRCode from 'qrcode';

/** Render isi QR menjadi data URL PNG di browser (A-98: tanpa pustaka PDF di server). */
export function qrKeDataUrl(isi: string, lebar = 360): Promise<string> {
  return QRCode.toDataURL(isi, { errorCorrectionLevel: 'M', margin: 1, width: lebar, color: { dark: '#000000', light: '#ffffff' } });
}
