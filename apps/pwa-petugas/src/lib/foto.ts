/**
 * Foto dokumentasi regu (desain 2026-12-08): perkecil di perangkat sebelum
 * diunggah — sama seperti aplikasi Android (maks ±1600px, JPEG q80) karena
 * server tidak punya pengolah gambar. Server memvalidasi jpg/png ≤5MB.
 */

/** Ukuran hasil perkecil: sisi terpanjang dibatasi `maks`, proporsi dipertahankan. */
export function ukuranPerkecil(
  lebar: number,
  tinggi: number,
  maks = 1600,
): { lebar: number; tinggi: number } {
  if (lebar <= 0 || tinggi <= 0) return { lebar: 0, tinggi: 0 };
  const skala = Math.min(1, maks / Math.max(lebar, tinggi));
  return {
    lebar: Math.max(1, Math.round(lebar * skala)),
    tinggi: Math.max(1, Math.round(tinggi * skala)),
  };
}

/** Perkecil blob gambar menjadi JPEG (maks 1600px, kualitas 0.8) lewat canvas. */
export async function perkecilFoto(blob: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(blob);
  try {
    const { lebar, tinggi } = ukuranPerkecil(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = lebar;
    canvas.height = tinggi;
    const ctx = canvas.getContext('2d');
    if (!ctx) return blob;
    ctx.drawImage(bitmap, 0, 0, lebar, tinggi);
    return await new Promise<Blob>((selesai, tolak) =>
      canvas.toBlob(
        (hasil) => (hasil ? selesai(hasil) : tolak(new Error('Gagal memproses foto.'))),
        'image/jpeg',
        0.8,
      ),
    );
  } finally {
    bitmap.close();
  }
}
