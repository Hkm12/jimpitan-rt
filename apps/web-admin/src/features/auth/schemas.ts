import { z } from 'zod';

export const skemaLogin = z.object({
  username: z.string().trim().min(1, 'Username atau email wajib diisi.').max(150),
  password: z.string().min(1, 'Password wajib diisi.').max(255),
});
export type NilaiLogin = z.infer<typeof skemaLogin>;

/** Kebijakan password A-80: minimal 8 karakter, mengandung huruf dan angka. */
export const skemaPasswordBaru = z
  .string()
  .min(8, 'Password minimal 8 karakter.')
  .max(255)
  .regex(/[A-Za-z]/, 'Password harus mengandung huruf.')
  .regex(/\d/, 'Password harus mengandung angka.');

export const skemaGantiPassword = z
  .object({
    password_lama: z.string().min(1, 'Password lama wajib diisi.'),
    password_baru: skemaPasswordBaru,
    password_baru_confirmation: z.string().min(1, 'Ulangi password baru.'),
  })
  .refine((v) => v.password_baru === v.password_baru_confirmation, {
    path: ['password_baru_confirmation'],
    message: 'Konfirmasi password tidak sama.',
  })
  .refine((v) => v.password_baru !== v.password_lama, {
    path: ['password_baru'],
    message: 'Password baru harus berbeda dari password lama.',
  });
export type NilaiGantiPassword = z.infer<typeof skemaGantiPassword>;
