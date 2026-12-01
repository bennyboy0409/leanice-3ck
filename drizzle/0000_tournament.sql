CREATE TABLE tournament_votes (
  event_id TEXT NOT NULL,
  voter_hash TEXT NOT NULL,
  attendance TEXT NOT NULL CHECK (attendance IN ('yes', 'maybe', 'no')),
  flavor TEXT,
  PRIMARY KEY (event_id, voter_hash),
  CHECK ((attendance = 'no' AND flavor IS NULL) OR (attendance != 'no' AND flavor IS NOT NULL))
);
