-- Mos Espa Grand Arena: seed data. Run AFTER schema.sql (SQL Editor -> New query -> paste -> Run).
-- The SQL Editor runs as the database owner, so these inserts are not blocked by RLS.

insert into tracks (name, planet, length_km, laps, hazards, description) values
  ('Boonta Eve Classic Course', 'Tatooine', 95.4, 3,
   'Beggar''s Canyon, Tusken snipers on the Arch Canyon, Laguna Caves',
   'The most famous race in the Outer Rim. Hutts, gamblers and half of Mos Espa pack the Grand Arena.'),
  ('Malastare 100', 'Malastare', 102.0, 3,
   'Methane lakes, Fire Mountain pass, Dug pit crews who do not like you',
   'Home ground of the Dugs. Fast, flat stretches end in methane vents that ignite without warning.'),
  ('Ando Prime Centrum', 'Ando Prime', 88.7, 3,
   'Ice canyons, frozen waterfalls, Bindi Bend',
   'An ice world circuit. Engines run cold and fast; one wrong line and you are a sculpture.');

insert into races (name, track_id, starts_at) values
  ('Boonta Eve Classic',     1, '2027-06-14 15:00:00+00'),
  ('Malastare 100 Open',     2, '2027-07-02 18:00:00+00'),
  ('Ando Prime Centrum Cup', 3, '2027-08-21 16:00:00+00');

-- Legendary pilots (user_id stays null: nobody owns them). races_run / wins feed Watto's Odds.
insert into racers (user_id, pilot_name, species, pod_name, engine, races_run, wins) values
  (null, 'Anakin Skywalker', 'Human',     'Radon-Ulzer 620C',   'Radon-Ulzer',             3,  1),
  (null, 'Sebulba',          'Dug',       'Plug-F Mammoth',     'Collor Pondrat',         42, 23),
  (null, 'Ben Quadinaros',   'Toong',     'BT310 Quadra-Pod',   'Balta-Trabaat',          61,  0),
  (null, 'Gasgano',          'Xexto',     'Ord Pedrovia',       'Ord Pedrovia',           30,  9),
  (null, 'Aldar Beedo',      'Glymphid',  'Mark IV Flat-Twin',  'Manta RamAir',           28,  7),
  (null, 'Mawhonic',         'Gran',      'GPE-3130',           'Galactic Power Eng.',    25,  5),
  (null, 'Ody Mandrell',     'Er''Kit',   'Exelbrok XL 5115',   'Exelbrok',               19,  3),
  (null, 'Ratts Tyerell',    'Aleena',    'Scatalpen Mark IV',  'Scatalpen',              22,  4),
  (null, 'Teemto Pagalies',  'Veknoid',   'IPG-X1131 LongTail', 'Irdani Performance',     27,  6),
  (null, 'Clegg Holdfast',   'Nosaurian', 'KV9T9-B Wasp',       'Keizar-Volvec',          20,  2),
  (null, 'Elan Mak',         'Fluggrian', 'KRT 410C',           'Kurtob',                 14,  2),
  (null, 'Mars Guo',         'Phuii',     'Cin-V17',            'Bin Gass',               24,  5);

-- Lineups (racer ids follow the insert order above).
insert into race_entries (race_id, racer_id) values
  (1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6), (1, 7), (1, 8), (1, 9),
  (2, 2), (2, 4), (2, 6), (2, 10), (2, 11), (2, 12),
  (3, 3), (3, 5), (3, 7), (3, 8), (3, 9), (3, 10), (3, 11);
