-- Pas schema-java10.sql. Pranimi dhe njoftimi ndajne te njejtin transaksion.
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
