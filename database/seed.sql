INSERT INTO users (username, email, full_name) VALUES
    ('ash_ketchum', 'ash@pueblo-paleta.test', 'Ash Ketchum'),
    ('misty_water', 'misty@celeste.test', 'Misty Waterflower'),
    ('brock_rock', 'brock@plateada.test', 'Brock Harrison'),
    ('cynthia_sinnoh', 'cynthia@sinnoh.test', 'Cynthia Shirona')
ON CONFLICT (username) DO NOTHING;

INSERT INTO search_history (user_id, search_term, search_type, found, searched_at)
SELECT u.id, v.search_term, v.search_type, v.found, v.searched_at
FROM (VALUES
    ('ash_ketchum', 'pikachu', 'pokemon_name', TRUE, NOW() - INTERVAL '2 days'),
    ('ash_ketchum', 'charizard', 'pokemon_name', TRUE, NOW() - INTERVAL '1 day'),
    ('ash_ketchum', 'electric', 'pokemon_type', TRUE, NOW() - INTERVAL '12 hours'),
    ('misty_water', 'water', 'pokemon_type', TRUE, NOW() - INTERVAL '18 hours'),
    ('misty_water', 'starmie', 'pokemon_name', TRUE, NOW() - INTERVAL '9 hours'),
    ('brock_rock', 'onix', 'pokemon_name', TRUE, NOW() - INTERVAL '7 hours'),
    ('brock_rock', '99999', 'ability_id', FALSE, NOW() - INTERVAL '5 hours'),
    ('cynthia_sinnoh', 'garchomp', 'pokemon_name', TRUE, NOW() - INTERVAL '3 hours'),
    ('cynthia_sinnoh', '65', 'ability_id', TRUE, NOW() - INTERVAL '1 hour')
) AS v(username, search_term, search_type, found, searched_at)
JOIN users u ON u.username = v.username
WHERE NOT EXISTS (SELECT 1 FROM search_history LIMIT 1);
