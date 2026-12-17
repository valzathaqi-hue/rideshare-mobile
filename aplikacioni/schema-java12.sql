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
