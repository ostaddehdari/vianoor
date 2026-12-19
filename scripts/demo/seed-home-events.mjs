import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const sqlValue = (value) => "'" + String(value).replaceAll("'", "''") + "'";
export function choosePresenters(experts, active) {
  const accounts = new Map(active.map((a) => [a.public_id, a.id]));
  return experts
    .filter((e) => /^D21E\d{9}$/.test(e.public_id) && accounts.get(e.public_id) === e.account_id)
    .slice(0, 3);
}
export function eventSeedSql(presenters) {
  if (presenters.length < 3)
    throw Error(
      'At least three existing approved, public, verified D21 demo experts are required. No accounts were created.',
    );
  const content = [
    [
      'fa',
      'خانواده آرام در جهان پرشتاب',
      'نشستی کاربردی درباره گفت‌وگو، مدیریت تعارض و آرامش خانواده.',
    ],
    ['fa', 'فهم قرآن برای زندگی امروز', 'گفت‌وگویی روشن درباره پیوند مفاهیم قرآنی با زندگی امروز.'],
    ['fa', 'معنویت، امید و آرامش درونی', 'نشستی درباره منابع معنوی امید و راه‌های آرامش پایدار.'],
    [
      'en',
      'Faith, family and everyday life',
      'A conversation about family dialogue, relationships and everyday faith.',
    ],
    [
      'en',
      'Reading the Quran in a changing world',
      'A discussion of Quranic meaning and contemporary questions.',
    ],
    [
      'en',
      'Spirituality, hope and inner calm',
      'A session on spiritual hope and practical paths to lasting calm.',
    ],
  ];
  return (
    'BEGIN;\n' +
    content
      .map(([language, title, description], index) => {
        const n = index + 1,
          expert = presenters[index % 3];
        const id = '10000000-0000-4000-8000-' + String(n).padStart(12, '0');
        const registration = '40000000-0000-4000-8000-' + String(n).padStart(12, '0');
        const key = '30000000-0000-4000-8000-' + String(n).padStart(12, '0');
        const media = '50000000-0000-4000-8000-' + String(n).padStart(12, '0');
        const days = [14, 35, 70][index % 3];
        const hours = index > 2 ? 2 : 0;
        return `INSERT INTO webinars(id,presenter_id,presenter_code,source,status,title,description,language,starts_at,ends_at,timezone,capacity,price_minor,currency,public,chat_enabled,qna_enabled,raise_hand_enabled,created_by,request_key)
VALUES(${sqlValue(id)},${sqlValue(expert.account_id)},${sqlValue(expert.public_id)},'EXPERT','PUBLISHED',${sqlValue(title)},${sqlValue(description)},${sqlValue(language)},now()+interval '${days} days ${hours} hours',now()+interval '${days} days ${hours} hours 90 minutes',${sqlValue(language === 'fa' ? 'Asia/Tehran' : 'UTC')},250,0,'USD',true,true,true,true,${sqlValue(expert.account_id)},${sqlValue(key)})
ON CONFLICT(id) DO UPDATE SET presenter_id=EXCLUDED.presenter_id,presenter_code=EXCLUDED.presenter_code,title=EXCLUDED.title,description=EXCLUDED.description,language=EXCLUDED.language,public=true,starts_at=CASE WHEN webinars.ends_at<now() THEN EXCLUDED.starts_at ELSE webinars.starts_at END,ends_at=CASE WHEN webinars.ends_at<now() THEN EXCLUDED.ends_at ELSE webinars.ends_at END,updated_at=now()
WHERE webinars.status='PUBLISHED' AND NOT EXISTS(SELECT 1 FROM webinar_registrations r WHERE r.webinar_id=webinars.id AND r.role<>'PRESENTER' AND r.status IN('REGISTERED','PENDING_PAYMENT','JOINED'));
INSERT INTO webinar_registrations(id,webinar_id,account_id,account_code,role,status,media_identity,microphone_allowed,camera_allowed)
SELECT ${sqlValue(registration)},w.id,w.presenter_id,w.presenter_code,'PRESENTER','REGISTERED',${sqlValue(media)},true,true FROM webinars w WHERE w.id=${sqlValue(id)} AND w.presenter_code=${sqlValue(expert.public_id)}
ON CONFLICT(id) DO UPDATE SET account_id=EXCLUDED.account_id,account_code=EXCLUDED.account_code WHERE webinar_registrations.role='PRESENTER';`;
      })
      .join('\n') +
    '\nCOMMIT;\n'
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const container = process.env.VIANOOR_POSTGRES_CONTAINER || 'vianoor-stage4-postgres-1';
  function query(database, sql) {
    return execFileSync(
      'docker',
      [
        'exec',
        '-i',
        container,
        'psql',
        '-X',
        '-v',
        'ON_ERROR_STOP=1',
        '-U',
        'postgres',
        '-d',
        database,
        '-At',
      ],
      { input: sql, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 },
    ).trim();
  }
  const experts = JSON.parse(
    query(
      'scholar_db',
      `SELECT coalesce(json_agg(e),'[]') FROM (SELECT account_id,public_id FROM scholars WHERE public_id LIKE 'D21E%' AND status='APPROVED' AND profile->>'visibility'='PUBLIC' AND (valid_until IS NULL OR valid_until>now()) ORDER BY public_id LIMIT 100) e;`,
    ),
  );
  const active = JSON.parse(
    query(
      'identity_db',
      `SELECT coalesce(json_agg(a),'[]') FROM (SELECT id,public_id FROM identity_accounts WHERE verified_at IS NOT NULL AND disabled_at IS NULL AND public_id IN (${experts.map((e) => sqlValue(e.public_id)).join(',') || "''"})) a;`,
    ),
  );
  const presenters = choosePresenters(experts, active);
  query('event_db', eventSeedSql(presenters));
  const count = Number(
    query(
      'event_db',
      "SELECT count(*) FROM webinars WHERE id IN(SELECT ('10000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid FROM generate_series(1,6) n) AND public AND status='PUBLISHED' AND ends_at>now();",
    ),
  );
  if (count !== 6)
    throw Error('Seed validation failed: six upcoming published events were not found.');
  console.log('EVENTS_SEEDED=6; presenters resolved from existing verified accounts.');
}
