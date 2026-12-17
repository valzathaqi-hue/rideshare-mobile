BEGIN;

CREATE TABLE IF NOT EXISTS udhetimet (
  id TEXT PRIMARY KEY,
  nisja TEXT NOT NULL,
  destinacioni TEXT NOT NULL,
  ora TEXT NOT NULL CHECK (ora ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  vendtakimi TEXT NOT NULL,
  vende INTEGER NOT NULL CHECK (vende >= 0)
);

INSERT INTO udhetimet (id, nisja, destinacioni, ora, vendtakimi, vende)
VALUES
  ('1', 'Prishtinë', 'AAB', '08:00', 'Stacioni i autobusëve', 2),
  ('2', 'Fushë Kosovë', 'AAB', '08:15', 'Te stacioni kryesor', 1),
  ('3', 'Lipjan', 'AAB', '07:45', 'Qendra e qytetit', 0)
ON CONFLICT (id) DO NOTHING;

SELECT * FROM udhetimet ORDER BY id;


CREATE TABLE IF NOT EXISTS profilet (
  github_id TEXT PRIMARY KEY,
  emri TEXT NOT NULL,
  roli TEXT NOT NULL DEFAULT 'udhetar' CHECK (roli IN ('udhetar', 'shofer'))
);

ALTER TABLE udhetimet
  ADD COLUMN IF NOT EXISTS shofer_id TEXT REFERENCES profilet(github_id);

INSERT INTO profilet (github_id, emri, roli)
VALUES ('DEMO-SHOFER-2', 'Shoferi tjetër (demo)', 'shofer')
ON CONFLICT (github_id) DO NOTHING;

UPDATE udhetimet SET shofer_id = 'DEMO-SHOFER-2'
WHERE id = '1' AND shofer_id IS NULL;

SELECT id, ora, shofer_id FROM udhetimet ORDER BY id;


CREATE TABLE IF NOT EXISTS preferimet (
  github_id TEXT NOT NULL REFERENCES profilet(github_id) ON DELETE CASCADE,
  udhetimi_id TEXT NOT NULL REFERENCES udhetimet(id) ON DELETE CASCADE,
  krijuar_me TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (github_id, udhetimi_id)
);


CREATE TABLE IF NOT EXISTS kerkesat (
  id BIGSERIAL PRIMARY KEY,
  udhetimi_id TEXT NOT NULL REFERENCES udhetimet(id) ON DELETE CASCADE,
  udhetari_id TEXT NOT NULL REFERENCES profilet(github_id) ON DELETE CASCADE,
  statusi TEXT NOT NULL DEFAULT 'ne_pritje' CHECK (statusi IN ('ne_pritje', 'e_pranuar')),
  krijuar_me TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  pranuar_me TIMESTAMPTZ,
  UNIQUE (udhetimi_id, udhetari_id)
);

CREATE OR REPLACE FUNCTION kerko_vend(p_udhetimi TEXT, p_udhetari TEXT)
RETURNS TEXT LANGUAGE plpgsql AS $$
DECLARE
  u udhetimet%ROWTYPE;
  gjendja TEXT;
BEGIN
  SELECT * INTO u FROM udhetimet WHERE id = p_udhetimi FOR UPDATE;
  IF NOT FOUND THEN RETURN 'mungon'; END IF;
  IF NOT EXISTS (SELECT 1 FROM profilet WHERE github_id = p_udhetari AND roli = 'udhetar')
     OR u.shofer_id = p_udhetari THEN RETURN 'ndaluar'; END IF;
  IF u.shofer_id IS NULL OR NOT EXISTS
    (SELECT 1 FROM profilet WHERE github_id = u.shofer_id AND roli = 'shofer')
    THEN RETURN 'pa_shofer'; END IF;
  SELECT statusi INTO gjendja FROM kerkesat
    WHERE udhetimi_id = p_udhetimi AND udhetari_id = p_udhetari;
  IF FOUND THEN RETURN gjendja; END IF;
  IF u.vende <= 0 THEN RETURN 'pa_vende'; END IF;
  INSERT INTO kerkesat (udhetimi_id, udhetari_id) VALUES (p_udhetimi, p_udhetari);
  RETURN 'ne_pritje';
END;
$$;

CREATE OR REPLACE FUNCTION prano_kerkesen(p_udhetimi TEXT, p_kerkesa BIGINT, p_shoferi TEXT)
RETURNS TEXT LANGUAGE plpgsql AS $$
DECLARE
  u udhetimet%ROWTYPE;
  k kerkesat%ROWTYPE;
BEGIN
  SELECT * INTO u FROM udhetimet WHERE id = p_udhetimi FOR UPDATE;
  IF NOT FOUND THEN RETURN 'mungon'; END IF;
  IF u.shofer_id IS DISTINCT FROM p_shoferi OR NOT EXISTS
    (SELECT 1 FROM profilet WHERE github_id = p_shoferi AND roli = 'shofer')
    THEN RETURN 'ndaluar'; END IF;
  SELECT * INTO k FROM kerkesat WHERE id = p_kerkesa AND udhetimi_id = p_udhetimi FOR UPDATE;
  IF NOT FOUND THEN RETURN 'mungon'; END IF;
  IF k.statusi = 'e_pranuar' THEN RETURN 'e_pranuar'; END IF;
  IF u.vende <= 0 THEN RETURN 'pa_vende'; END IF;
  UPDATE udhetimet SET vende = vende - 1 WHERE id = p_udhetimi;
  UPDATE kerkesat SET statusi = 'e_pranuar', pranuar_me = NOW() WHERE id = p_kerkesa;
  RETURN 'e_pranuar';
END;
$$;


CREATE TABLE IF NOT EXISTS njoftimet (
  id BIGSERIAL PRIMARY KEY,
  kerkesa_id BIGINT NOT NULL REFERENCES kerkesat(id) ON DELETE CASCADE,
  marresi_id TEXT NOT NULL REFERENCES profilet(github_id) ON DELETE CASCADE,
  lloji TEXT NOT NULL CHECK (lloji = 'e_pranuar'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at TIMESTAMPTZ,
  UNIQUE (kerkesa_id, lloji)
);

CREATE INDEX IF NOT EXISTS njoftimet_marresi_historia
  ON njoftimet (marresi_id, created_at DESC, id DESC);

CREATE OR REPLACE FUNCTION njofto_pranimin()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.statusi = 'e_pranuar' THEN
    INSERT INTO njoftimet (kerkesa_id, marresi_id, lloji)
      VALUES (NEW.id, NEW.udhetari_id, 'e_pranuar')
      ON CONFLICT (kerkesa_id, lloji) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER kerkesa_u_pranua
  AFTER INSERT OR UPDATE OF statusi ON kerkesat
  FOR EACH ROW EXECUTE FUNCTION njofto_pranimin();


DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint
    WHERE conrelid = 'udhetimet'::regclass AND conname = 'udhetimet_vende_check') THEN
    ALTER TABLE udhetimet ADD CONSTRAINT udhetimet_vende_check CHECK (vende >= 0);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION prano_kerkesen(p_udhetimi TEXT, p_kerkesa BIGINT, p_shoferi TEXT)
RETURNS TEXT LANGUAGE plpgsql AS $$
DECLARE
  u udhetimet%ROWTYPE;
  k kerkesat%ROWTYPE;
BEGIN
  SELECT * INTO u FROM udhetimet WHERE id = p_udhetimi FOR UPDATE;
  IF NOT FOUND THEN RETURN 'mungon'; END IF;
  IF u.shofer_id IS DISTINCT FROM p_shoferi OR NOT EXISTS
    (SELECT 1 FROM profilet WHERE github_id = p_shoferi AND roli = 'shofer')
    THEN RETURN 'ndaluar'; END IF;
  SELECT * INTO k FROM kerkesat
    WHERE id = p_kerkesa AND udhetimi_id = p_udhetimi FOR UPDATE;
  IF NOT FOUND THEN RETURN 'mungon'; END IF;
  IF k.statusi = 'e_pranuar' THEN RETURN 'e_pranuar'; END IF;
  IF u.vende <= 0 THEN RETURN 'pa_vende'; END IF;

  UPDATE udhetimet SET vende = vende - 1
    WHERE id = p_udhetimi AND vende > 0;
  IF NOT FOUND THEN RETURN 'pa_vende'; END IF;
  UPDATE kerkesat SET statusi = 'e_pranuar', pranuar_me = NOW()
    WHERE id = p_kerkesa AND udhetimi_id = p_udhetimi AND statusi = 'ne_pritje';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pranimi nuk u ruajt' USING ERRCODE = 'P0001';
  END IF;
  RETURN 'e_pranuar';
END;
$$;


SELECT count(*)::int AS numri_udhetimeve FROM public.udhetimet;

COMMIT;
