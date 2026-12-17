-- Portal Menu Records table for BoviData Portal

CREATE TABLE IF NOT EXISTS portal_records (
  raw_id INTEGER PRIMARY KEY,
  datetime TEXT NOT NULL,
  farm_id TEXT NOT NULL,
  cow_id TEXT NOT NULL,
  slide TEXT NOT NULL,
  dim INTEGER,
  woa INTEGER,
  parity INTEGER,
  sample_id TEXT,
  values_json TEXT NOT NULL,
  status TEXT
);

CREATE INDEX IF NOT EXISTS idx_portal_records_farm ON portal_records(farm_id);
CREATE INDEX IF NOT EXISTS idx_portal_records_slide ON portal_records(slide);
CREATE INDEX IF NOT EXISTS idx_portal_records_datetime ON portal_records(datetime);
