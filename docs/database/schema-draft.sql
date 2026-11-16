-- =============================================================================
-- Jimpitan RT — DRAF SKEMA DATABASE (PostgreSQL 16+)
-- -----------------------------------------------------------------------------
-- STATUS : Rancangan awal untuk ditinjau. BUKAN migration.
--          Saat tahap coding, skema ini diterjemahkan menjadi migration Laravel.
-- ACUAN  : docs/00-keputusan-dan-asumsi.md, docs/03-database.md
--
-- Konvensi:
--   * Nama tabel/kolom: Bahasa Indonesia, snake_case                (A-05)
--   * Primary key: UUID (gen_random_uuid() bawaan PostgreSQL 13+)   (A-03)
--   * Waktu: TIMESTAMPTZ (disimpan UTC, ditampilkan WIB)            (A-01)
--   * Uang: BIGINT rupiah, tanpa desimal                            (A-02)
--   * Nilai "enum": VARCHAR + CHECK (lebih mudah diubah via migration)
--   * Tabel bawaan Laravel (sessions, cache, jobs,
--     personal_access_tokens, password_reset_tokens) tidak ditulis di sini.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. PENGGUNA
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama                  VARCHAR(100) NOT NULL,
    username              VARCHAR(50)  NOT NULL,
    email                 VARCHAR(150),
    password              VARCHAR(255) NOT NULL,              -- hash bcrypt/argon2id
    peran                 VARCHAR(20)  NOT NULL
                          CHECK (peran IN ('super_admin', 'petugas')),       -- K-02
    aktif                 BOOLEAN      NOT NULL DEFAULT TRUE,
    wajib_ganti_password  BOOLEAN      NOT NULL DEFAULT TRUE,                -- A-60
    login_terakhir_at     TIMESTAMPTZ,
    remember_token        VARCHAR(100),
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ  NOT NULL DEFAULT now(),
    deleted_at            TIMESTAMPTZ
);
CREATE UNIQUE INDEX users_username_unik ON users (lower(username)) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX users_email_unik    ON users (lower(email))    WHERE email IS NOT NULL AND deleted_at IS NULL;

-- -----------------------------------------------------------------------------
-- 2. RUMAH & ZONA
-- -----------------------------------------------------------------------------
CREATE TABLE zona (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama        VARCHAR(50)  NOT NULL,                        -- mis. "Blok A", "Gang Mawar"
    keterangan  TEXT,
    urutan      SMALLINT     NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    deleted_at  TIMESTAMPTZ
);
CREATE UNIQUE INDEX zona_nama_unik ON zona (lower(nama)) WHERE deleted_at IS NULL;

CREATE TABLE rumah (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kode_rumah            VARCHAR(20)  NOT NULL,              -- mis. "A-01"
    zona_id               UUID REFERENCES zona (id),
    alamat                VARCHAR(255) NOT NULL,
    nomor_rumah           VARCHAR(20),
    nama_kepala_keluarga  VARCHAR(100),                       -- A-07: tanpa NIK/KK
    no_hp                 VARCHAR(20),
    nominal_default       BIGINT       NOT NULL CHECK (nominal_default >= 0),  -- K-11
    status_hunian         VARCHAR(20)  NOT NULL DEFAULT 'dihuni'
                          CHECK (status_hunian IN ('dihuni', 'kosong', 'tidak_aktif')), -- A-28
    latitude              NUMERIC(9,6),
    longitude             NUMERIC(9,6),
    catatan               TEXT,
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ  NOT NULL DEFAULT now(),
    deleted_at            TIMESTAMPTZ
);
CREATE UNIQUE INDEX rumah_kode_unik ON rumah (upper(kode_rumah)) WHERE deleted_at IS NULL;
CREATE INDEX rumah_zona_idx ON rumah (zona_id);

-- Riwayat perubahan nominal default (untuk audit & penjelasan laporan)
CREATE TABLE riwayat_nominal_rumah (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rumah_id       UUID        NOT NULL REFERENCES rumah (id),
    nominal_lama   BIGINT,
    nominal_baru   BIGINT      NOT NULL CHECK (nominal_baru >= 0),
    berlaku_mulai  DATE        NOT NULL,
    alasan         TEXT,
    diubah_oleh    UUID        NOT NULL REFERENCES users (id),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX riwayat_nominal_rumah_idx ON riwayat_nominal_rumah (rumah_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 3. PETUGAS & PERANGKAT
-- -----------------------------------------------------------------------------
CREATE TABLE petugas (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID        NOT NULL UNIQUE REFERENCES users (id),
    kode_petugas  VARCHAR(20) NOT NULL UNIQUE,
    no_hp         VARCHAR(20),
    rumah_id      UUID REFERENCES rumah (id),                  -- tempat tinggal petugas (opsional)
    catatan       TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at    TIMESTAMPTZ
);

CREATE TABLE perangkat (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id            UUID         NOT NULL REFERENCES users (id),
    device_id          VARCHAR(100) NOT NULL,                  -- ID instalasi aplikasi
    nama_perangkat     VARCHAR(100),
    platform           VARCHAR(20)  NOT NULL DEFAULT 'android',
    versi_aplikasi     VARCHAR(20),
    token_id           BIGINT,                                 -- personal_access_tokens.id (Sanctum)
    terakhir_sync_at   TIMESTAMPTZ,
    terakhir_dilihat_at TIMESTAMPTZ,
    dicabut_at         TIMESTAMPTZ,                            -- A-61
    dicabut_oleh       UUID REFERENCES users (id),
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (user_id, device_id)
);

-- -----------------------------------------------------------------------------
-- 4. QR RUMAH
-- -----------------------------------------------------------------------------
CREATE TABLE qr_rumah (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rumah_id      UUID        NOT NULL REFERENCES rumah (id),
    token         VARCHAR(64) NOT NULL UNIQUE,                 -- A-50: 32 byte acak, base64url
    versi         SMALLINT    NOT NULL DEFAULT 1,              -- naik setiap QR diganti
    status        VARCHAR(10) NOT NULL DEFAULT 'aktif'
                  CHECK (status IN ('aktif', 'dicabut')),
    dicetak_at    TIMESTAMPTZ,
    dicabut_at    TIMESTAMPTZ,
    dicabut_oleh  UUID REFERENCES users (id),
    alasan_cabut  TEXT,
    dibuat_oleh   UUID        NOT NULL REFERENCES users (id),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (char_length(token) >= 40),
    CHECK ((status = 'dicabut') = (dicabut_at IS NOT NULL))
);
-- A-51: maksimal satu QR aktif per rumah
CREATE UNIQUE INDEX qr_rumah_satu_aktif ON qr_rumah (rumah_id) WHERE status = 'aktif';

-- -----------------------------------------------------------------------------
-- 5. PERIODE, JADWAL, TUGAS
-- -----------------------------------------------------------------------------
CREATE TABLE periode_jimpitan (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kode             VARCHAR(10) NOT NULL UNIQUE,              -- A-10: "2026-W47"
    tanggal_mulai    DATE        NOT NULL UNIQUE,              -- Senin
    tanggal_selesai  DATE        NOT NULL,                     -- Minggu
    status           VARCHAR(10) NOT NULL DEFAULT 'dibuka'
                     CHECK (status IN ('dibuka', 'ditutup')),  -- A-12
    ditutup_oleh     UUID REFERENCES users (id),
    ditutup_at       TIMESTAMPTZ,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (tanggal_selesai >= tanggal_mulai),
    CHECK ((status = 'ditutup') = (ditutup_at IS NOT NULL))
);

CREATE TABLE jadwal_petugas (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    periode_id     UUID        NOT NULL REFERENCES periode_jimpitan (id),
    petugas_id     UUID        NOT NULL REFERENCES petugas (id),
    tanggal_tugas  DATE        NOT NULL,
    jam_mulai      TIME,
    jam_selesai    TIME,
    zona_id        UUID REFERENCES zona (id),                  -- A-13 opsional
    status         VARCHAR(12) NOT NULL DEFAULT 'terjadwal'
                   CHECK (status IN ('terjadwal', 'dibatalkan')),
    catatan        TEXT,
    dibuat_oleh    UUID        NOT NULL REFERENCES users (id),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (periode_id, petugas_id, tanggal_tugas)
);
CREATE INDEX jadwal_petugas_tanggal_idx ON jadwal_petugas (petugas_id, tanggal_tugas);

-- A-14: satu jadwal → satu tugas (wadah pencatatan, penyerahan, verifikasi)
CREATE TABLE tugas_petugas (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    jadwal_id         UUID        NOT NULL UNIQUE REFERENCES jadwal_petugas (id),
    periode_id        UUID        NOT NULL REFERENCES periode_jimpitan (id),
    petugas_id        UUID        NOT NULL REFERENCES petugas (id),
    status            VARCHAR(12) NOT NULL DEFAULT 'berlangsung'
                      CHECK (status IN ('berlangsung', 'diserahkan', 'diverifikasi', 'ditolak', 'dibatalkan')), -- A-31
    jumlah_rumah      INTEGER,                                 -- snapshot saat diserahkan
    total_tercatat    BIGINT CHECK (total_tercatat >= 0),      -- snapshot saat diserahkan
    uang_diserahkan   BIGINT CHECK (uang_diserahkan >= 0),     -- diklaim petugas
    diserahkan_at     TIMESTAMPTZ,
    catatan_petugas   TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX tugas_petugas_status_idx ON tugas_petugas (status);
CREATE INDEX tugas_petugas_periode_idx ON tugas_petugas (periode_id, petugas_id);

-- -----------------------------------------------------------------------------
-- 6. ABSENSI
-- -----------------------------------------------------------------------------
CREATE TABLE absensi_petugas (
    id                       UUID PRIMARY KEY,                 -- boleh dibuat perangkat (A-03)
    jadwal_id                UUID        NOT NULL UNIQUE REFERENCES jadwal_petugas (id),
    petugas_id               UUID        NOT NULL REFERENCES petugas (id),
    -- Waktu resmi = waktu server (K-30)
    waktu_masuk              TIMESTAMPTZ NOT NULL,
    waktu_pulang             TIMESTAMPTZ,
    -- Pembanding dari perangkat
    waktu_masuk_perangkat    TIMESTAMPTZ,
    waktu_pulang_perangkat   TIMESTAMPTZ,
    sumber_masuk             VARCHAR(10) NOT NULL DEFAULT 'online' CHECK (sumber_masuk  IN ('online', 'offline')), -- A-41
    sumber_pulang            VARCHAR(10)                            CHECK (sumber_pulang IN ('online', 'offline')),
    lat_masuk                NUMERIC(9,6),
    lng_masuk                NUMERIC(9,6),
    lat_pulang               NUMERIC(9,6),
    lng_pulang               NUMERIC(9,6),
    status                   VARCHAR(16) NOT NULL DEFAULT 'masuk'
                             CHECK (status IN ('masuk', 'selesai', 'perlu_tinjauan', 'dikonfirmasi')),
    perangkat_id             UUID REFERENCES perangkat (id),
    ditinjau_oleh            UUID REFERENCES users (id),
    ditinjau_at              TIMESTAMPTZ,
    catatan                  TEXT,
    created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (waktu_pulang IS NULL OR waktu_pulang >= waktu_masuk)
);
CREATE INDEX absensi_petugas_idx ON absensi_petugas (petugas_id, waktu_masuk DESC);

-- -----------------------------------------------------------------------------
-- 7. PENCATATAN JIMPITAN
-- -----------------------------------------------------------------------------
CREATE TABLE pencatatan_jimpitan (
    id                    UUID PRIMARY KEY,                    -- dibuat di perangkat (idempotensi sync)
    periode_id            UUID        NOT NULL REFERENCES periode_jimpitan (id),
    rumah_id              UUID        NOT NULL REFERENCES rumah (id),
    tugas_id              UUID        NOT NULL REFERENCES tugas_petugas (id),
    petugas_id            UUID        NOT NULL REFERENCES petugas (id),
    nominal_tagihan       BIGINT      NOT NULL CHECK (nominal_tagihan  >= 0), -- A-20 snapshot
    nominal_diterima      BIGINT      NOT NULL CHECK (nominal_diterima >= 0), -- K-12
    status                VARCHAR(20) NOT NULL
                          CHECK (status IN ('terkumpul', 'sebagian', 'belum_bayar', 'tidak_ada_penghuni')), -- K-13
    metode_input          VARCHAR(10) NOT NULL CHECK (metode_input IN ('scan_qr', 'manual')),
    qr_rumah_id           UUID REFERENCES qr_rumah (id),
    catatan               TEXT,
    dicatat_at_perangkat  TIMESTAMPTZ NOT NULL,
    diterima_server_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    latitude              NUMERIC(9,6),
    longitude             NUMERIC(9,6),
    versi                 INTEGER     NOT NULL DEFAULT 1,      -- naik setiap diubah di perangkat
    status_data           VARCHAR(12) NOT NULL DEFAULT 'aktif'
                          CHECK (status_data IN ('aktif', 'konflik', 'dibatalkan')), -- A-24
    dibatalkan_oleh       UUID REFERENCES users (id),
    dibatalkan_at         TIMESTAMPTZ,
    alasan_batal          TEXT,
    perangkat_id          UUID REFERENCES perangkat (id),
    sync_batch_id         UUID,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- A-21: konsistensi status dengan nominal
    CONSTRAINT pencatatan_status_nominal CHECK (
        (status = 'terkumpul'          AND nominal_diterima >= nominal_tagihan) OR
        (status = 'sebagian'           AND nominal_diterima > 0 AND nominal_diterima < nominal_tagihan) OR
        (status IN ('belum_bayar', 'tidak_ada_penghuni') AND nominal_diterima = 0)
    ),
    -- A-23: catatan wajib bila input manual, atau nominal berbeda dari tagihan
    --       (pengecualian: status belum_bayar / tidak_ada_penghuni yang sudah jelas dari statusnya)
    CONSTRAINT pencatatan_catatan_wajib CHECK (
        nullif(btrim(catatan), '') IS NOT NULL
        OR (
            metode_input = 'scan_qr'
            AND (nominal_diterima = nominal_tagihan
                 OR status IN ('belum_bayar', 'tidak_ada_penghuni'))
        )
    ),
    CONSTRAINT pencatatan_qr_sesuai_metode CHECK (
        (metode_input = 'scan_qr') = (qr_rumah_id IS NOT NULL)
    ),
    CONSTRAINT pencatatan_batal_lengkap CHECK (
        (status_data = 'dibatalkan') = (dibatalkan_at IS NOT NULL)
    )
);
-- A-24: hanya satu pencatatan aktif per rumah per periode
CREATE UNIQUE INDEX pencatatan_unik_aktif ON pencatatan_jimpitan (periode_id, rumah_id) WHERE status_data = 'aktif';
CREATE INDEX pencatatan_tugas_idx   ON pencatatan_jimpitan (tugas_id);
CREATE INDEX pencatatan_rumah_idx   ON pencatatan_jimpitan (rumah_id, periode_id);
CREATE INDEX pencatatan_konflik_idx ON pencatatan_jimpitan (periode_id) WHERE status_data = 'konflik';

-- Log batch sinkronisasi (debug & penelusuran; idempotensi item dijamin oleh PK UUID)
CREATE TABLE sync_batch (
    id               UUID PRIMARY KEY,                         -- batch_id dari perangkat
    perangkat_id     UUID        NOT NULL REFERENCES perangkat (id),
    user_id          UUID        NOT NULL REFERENCES users (id),
    jumlah_item      INTEGER     NOT NULL DEFAULT 0,
    jumlah_diterima  INTEGER     NOT NULL DEFAULT 0,
    jumlah_duplikat  INTEGER     NOT NULL DEFAULT 0,
    jumlah_konflik   INTEGER     NOT NULL DEFAULT 0,
    jumlah_ditolak   INTEGER     NOT NULL DEFAULT 0,
    ringkasan        JSONB,
    diterima_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 8. VERIFIKASI TUGAS
-- -----------------------------------------------------------------------------
CREATE TABLE verifikasi_tugas (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tugas_id             UUID        NOT NULL REFERENCES tugas_petugas (id),
    admin_id             UUID        NOT NULL REFERENCES users (id),
    keputusan            VARCHAR(10) NOT NULL CHECK (keputusan IN ('disetujui', 'ditolak')),
    total_tercatat       BIGINT      NOT NULL CHECK (total_tercatat >= 0),
    uang_diserahkan      BIGINT      NOT NULL CHECK (uang_diserahkan >= 0),
    uang_diterima_admin  BIGINT CHECK (uang_diterima_admin >= 0),        -- A-32
    selisih              BIGINT GENERATED ALWAYS AS (coalesce(uang_diterima_admin, 0) - total_tercatat) STORED,
    catatan              TEXT,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (keputusan = 'ditolak' OR uang_diterima_admin IS NOT NULL),
    CHECK (keputusan = 'disetujui' OR nullif(btrim(catatan), '') IS NOT NULL),   -- alasan tolak wajib
    CHECK (keputusan = 'ditolak' OR uang_diterima_admin = total_tercatat
           OR nullif(btrim(catatan), '') IS NOT NULL)                            -- selisih wajib dijelaskan
);
CREATE INDEX verifikasi_tugas_idx ON verifikasi_tugas (tugas_id, created_at DESC);
-- Satu tugas hanya boleh disetujui sekali
CREATE UNIQUE INDEX verifikasi_tugas_satu_setuju ON verifikasi_tugas (tugas_id) WHERE keputusan = 'disetujui';

-- -----------------------------------------------------------------------------
-- 9. KAS
-- -----------------------------------------------------------------------------
CREATE TABLE kategori_kas (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama        VARCHAR(60) NOT NULL,
    jenis       VARCHAR(6)  NOT NULL CHECK (jenis IN ('masuk', 'keluar')),
    kode_sistem VARCHAR(30) UNIQUE,                            -- mis. 'JIMPITAN', 'PEMBALIKAN'; NULL = kategori bebas
    aktif       BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (nama, jenis)
);

CREATE TABLE kas_transaksi (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nomor                  VARCHAR(30) NOT NULL UNIQUE,        -- mis. "KM-2026-000123" / "KK-2026-000045"
    tanggal                DATE        NOT NULL,
    jenis                  VARCHAR(6)  NOT NULL CHECK (jenis IN ('masuk', 'keluar')),
    kategori_id            UUID        NOT NULL REFERENCES kategori_kas (id),
    nominal                BIGINT      NOT NULL CHECK (nominal > 0),
    keterangan             TEXT        NOT NULL,
    sumber                 VARCHAR(12) NOT NULL CHECK (sumber IN ('jimpitan', 'manual', 'pembalikan')),
    tugas_id               UUID UNIQUE REFERENCES tugas_petugas (id),    -- A-33: 1 tugas → maks 1 kas masuk
    membalik_transaksi_id  UUID UNIQUE REFERENCES kas_transaksi (id),    -- A-30: 1 transaksi → maks 1 pembalik
    status                 VARCHAR(12) NOT NULL DEFAULT 'draft'
                           CHECK (status IN ('draft', 'diverifikasi', 'dibatalkan')),  -- A-34, A-35
    lampiran_path          VARCHAR(255),                                  -- A-37
    dibuat_oleh            UUID        NOT NULL REFERENCES users (id),
    diverifikasi_oleh      UUID REFERENCES users (id),
    diverifikasi_at        TIMESTAMPTZ,
    dibatalkan_oleh        UUID REFERENCES users (id),
    dibatalkan_at          TIMESTAMPTZ,
    alasan_batal           TEXT,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK ((sumber = 'jimpitan')   = (tugas_id IS NOT NULL)),
    CHECK ((sumber = 'pembalikan') = (membalik_transaksi_id IS NOT NULL)),
    CHECK ((status = 'diverifikasi') = (diverifikasi_at IS NOT NULL)),
    CHECK ((status = 'dibatalkan')   = (dibatalkan_at IS NOT NULL))
);
CREATE INDEX kas_transaksi_tanggal_idx ON kas_transaksi (tanggal, jenis) WHERE status = 'diverifikasi';

-- K-20 / A-35: transaksi terverifikasi tidak boleh dihapus atau diubah nilainya.
CREATE FUNCTION kas_transaksi_lindungi() RETURNS trigger AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        IF OLD.status = 'diverifikasi' THEN
            RAISE EXCEPTION 'Transaksi kas % sudah diverifikasi dan tidak boleh dihapus. Gunakan transaksi pembalik.', OLD.nomor;
        END IF;
        RETURN OLD;
    END IF;

    IF OLD.status = 'diverifikasi' THEN
        IF NEW.status <> OLD.status
           OR NEW.nominal  <> OLD.nominal
           OR NEW.jenis    <> OLD.jenis
           OR NEW.tanggal  <> OLD.tanggal
           OR NEW.kategori_id <> OLD.kategori_id
           OR NEW.nomor    <> OLD.nomor
           OR NEW.sumber   <> OLD.sumber
           OR NEW.keterangan <> OLD.keterangan
           OR NEW.tugas_id IS DISTINCT FROM OLD.tugas_id
           OR NEW.membalik_transaksi_id IS DISTINCT FROM OLD.membalik_transaksi_id THEN
            RAISE EXCEPTION 'Transaksi kas % sudah diverifikasi dan tidak boleh diubah.', OLD.nomor;
        END IF;
    END IF;

    IF OLD.status = 'dibatalkan' AND NEW.status <> 'dibatalkan' THEN
        RAISE EXCEPTION 'Transaksi kas % sudah dibatalkan.', OLD.nomor;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER kas_transaksi_lindungi_trg
    BEFORE UPDATE OR DELETE ON kas_transaksi
    FOR EACH ROW EXECUTE FUNCTION kas_transaksi_lindungi();

-- Saldo dihitung, tidak disimpan (A-36)
CREATE VIEW v_saldo_kas AS
SELECT
    coalesce(sum(nominal) FILTER (WHERE jenis = 'masuk'),  0) AS total_masuk,
    coalesce(sum(nominal) FILTER (WHERE jenis = 'keluar'), 0) AS total_keluar,
    coalesce(sum(CASE WHEN jenis = 'masuk' THEN nominal ELSE -nominal END), 0) AS saldo
FROM kas_transaksi
WHERE status = 'diverifikasi';

-- -----------------------------------------------------------------------------
-- 10. PENGATURAN & AUDIT
-- -----------------------------------------------------------------------------
CREATE TABLE pengaturan (
    kunci        VARCHAR(60) PRIMARY KEY,                      -- mis. 'rt.nama', 'jimpitan.nominal_default'
    nilai        JSONB       NOT NULL,
    keterangan   TEXT,
    diubah_oleh  UUID REFERENCES users (id),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_log (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      UUID REFERENCES users (id),                   -- NULL = sistem/scheduler
    aksi         VARCHAR(60) NOT NULL,                         -- mis. 'kas.verifikasi', 'qr.cabut', 'auth.login_gagal'
    entitas      VARCHAR(60),
    entitas_id   VARCHAR(64),
    data_lama    JSONB,
    data_baru    JSONB,
    ip           INET,
    user_agent   TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX audit_log_entitas_idx ON audit_log (entitas, entitas_id);
CREATE INDEX audit_log_user_idx    ON audit_log (user_id, created_at DESC);
CREATE INDEX audit_log_waktu_idx   ON audit_log (created_at DESC);

-- Audit log append-only
CREATE FUNCTION audit_log_tolak_ubah() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'audit_log bersifat append-only dan tidak boleh diubah/dihapus.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_append_only_trg
    BEFORE UPDATE OR DELETE ON audit_log
    FOR EACH ROW EXECUTE FUNCTION audit_log_tolak_ubah();

-- -----------------------------------------------------------------------------
-- 11. DATA AWAL (seed contoh)
-- -----------------------------------------------------------------------------
INSERT INTO kategori_kas (nama, jenis, kode_sistem) VALUES
    ('Jimpitan',            'masuk',  'JIMPITAN'),
    ('Pembalikan (masuk)',  'masuk',  'PEMBALIKAN_MASUK'),
    ('Pembalikan (keluar)', 'keluar', 'PEMBALIKAN_KELUAR'),
    ('Sumbangan',           'masuk',  NULL),
    ('Konsumsi ronda',      'keluar', NULL),
    ('Perlengkapan',        'keluar', NULL),
    ('Sosial / santunan',   'keluar', NULL);

INSERT INTO pengaturan (kunci, nilai, keterangan) VALUES
    ('rt.nama',                    '"RT 00 / RW 00"', 'Nama RT ditampilkan di aplikasi & laporan'),
    ('rt.alamat',                  '""',              'Alamat RT'),
    ('waktu.zona',                 '"Asia/Jakarta"',  'A-01'),
    ('jimpitan.nominal_default',   '2000',            'Nominal default untuk rumah baru (rupiah)'),
    ('periode.hari_mulai',         '1',               'A-10: 1 = Senin (ISO)'),
    ('absensi.geofence_aktif',     'false',           'A-42'),
    ('absensi.geofence_radius_m',  '300',             'A-42'),
    ('mobile.versi_minimum',       '"1.0.0"',         'Versi aplikasi Android minimum');

COMMIT;
