-- Initial D1 Schema for BoviPlatform Prototype

CREATE TABLE IF NOT EXISTS devices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sn TEXT NOT NULL UNIQUE,
  lot TEXT NOT NULL DEFAULT '1st',
  channel TEXT NOT NULL DEFAULT 'Direct',
  org_name TEXT NOT NULL DEFAULT 'Unregistered',
  status TEXT NOT NULL DEFAULT 'Active',
  system TEXT NOT NULL DEFAULT 'BoviData',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS account_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  request_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO devices (sn, lot, channel, org_name, status, system) VALUES
  ('SN-0001', '1st', 'Domestic', 'Organization_001', 'Active', 'BoviMemo'),
  ('SN-0002', '2nd', 'Overseas', 'Organization_002', 'Active', 'BoviData'),
  ('SN-0003', '3rd', 'Internal', 'Organization_003', 'Standby', 'BoviData');
