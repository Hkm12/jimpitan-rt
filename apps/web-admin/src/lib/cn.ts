/** Menggabungkan nama kelas CSS, mengabaikan nilai falsy. */
export function cn(...kelas: Array<string | false | null | undefined>): string {
  return kelas.filter(Boolean).join(' ');
}
