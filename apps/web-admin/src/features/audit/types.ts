export interface AuditLog {
  id: number;
  pelaku: { id: string; nama: string; peran: string } | null;
  aksi: string;
  entitas: string;
  entitas_id: string | null;
  data_lama: Record<string, unknown> | null;
  data_baru: Record<string, unknown> | null;
  ip: string | null;
  user_agent: string | null;
  created_at: string;
}
