ALTER TABLE tournament_votes ADD COLUMN likelihood TEXT
  CHECK (likelihood IS NULL OR (
    likelihood IN ('certain', 'likely', 'unsure', 'unlikely')
    AND attendance IN ('yes', 'maybe')
    AND flavor IS NOT NULL AND flavor <> 'none'
  ));
