-- Public FA/EN events for the redesigned home page. Safe to run repeatedly.
INSERT INTO webinars(
  id, presenter_id, presenter_code, sponsor_id, sponsor_code, source, status,
  title, description, language, starts_at, ends_at, timezone, capacity,
  price_minor, currency, public, chat_enabled, qna_enabled, raise_hand_enabled,
  image_id, created_by, request_key, revision, updated_at
)
VALUES
  ('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','VIANEXPERT001',null,null,'EXPERT','PUBLISHED','خانواده آرام در جهان پرشتاب','نشستی کاربردی درباره گفت‌وگو در خانواده، مدیریت تعارض و حفظ آرامش در زندگی روزمره.','fa',now()+interval '14 days',now()+interval '14 days 90 minutes','Asia/Tehran',250,0,'USD',true,true,true,true,null,'20000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001',1,now()),
  ('10000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000003','VIANEXPERT003',null,null,'EXPERT','PUBLISHED','فهم قرآن برای زندگی امروز','گفت‌وگویی روشن درباره پیوند مفاهیم قرآنی با پرسش‌ها و تجربه‌های انسان معاصر.','fa',now()+interval '35 days',now()+interval '35 days 90 minutes','Asia/Tehran',300,0,'USD',true,true,true,true,null,'20000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000002',1,now()),
  ('10000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000006','VIANEXPERT006',null,null,'EXPERT','PUBLISHED','معنویت، امید و آرامش درونی','نشستی برای بازشناسی منابع معنوی امید و تمرین راه‌های دستیابی به آرامش پایدار.','fa',now()+interval '70 days',now()+interval '70 days 90 minutes','Asia/Tehran',200,0,'USD',true,true,true,true,null,'20000000-0000-4000-8000-000000000006','30000000-0000-4000-8000-000000000003',1,now()),
  ('10000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000001','VIANEXPERT001',null,null,'EXPERT','PUBLISHED','Faith, family and everyday life','A practical conversation about healthy family dialogue, relationships and everyday faith.','en',now()+interval '14 days 2 hours',now()+interval '14 days 3 hours 30 minutes','UTC',250,0,'USD',true,true,true,true,null,'20000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000004',1,now()),
  ('10000000-0000-4000-8000-000000000005','20000000-0000-4000-8000-000000000003','VIANEXPERT003',null,null,'EXPERT','PUBLISHED','Reading the Quran in a changing world','An accessible discussion about Quranic meaning and the questions of contemporary life.','en',now()+interval '35 days 2 hours',now()+interval '35 days 3 hours 30 minutes','UTC',300,0,'USD',true,true,true,true,null,'20000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000005',1,now()),
  ('10000000-0000-4000-8000-000000000006','20000000-0000-4000-8000-000000000006','VIANEXPERT006',null,null,'EXPERT','PUBLISHED','Spirituality, hope and inner calm','A thoughtful session on spiritual sources of hope and practical paths to lasting calm.','en',now()+interval '70 days 2 hours',now()+interval '70 days 3 hours 30 minutes','UTC',200,0,'USD',true,true,true,true,null,'20000000-0000-4000-8000-000000000006','30000000-0000-4000-8000-000000000006',1,now())
ON CONFLICT (id) DO UPDATE SET
  presenter_id=EXCLUDED.presenter_id,presenter_code=EXCLUDED.presenter_code,
  status=EXCLUDED.status,title=EXCLUDED.title,description=EXCLUDED.description,
  language=EXCLUDED.language,starts_at=EXCLUDED.starts_at,ends_at=EXCLUDED.ends_at,
  timezone=EXCLUDED.timezone,capacity=EXCLUDED.capacity,price_minor=EXCLUDED.price_minor,
  currency=EXCLUDED.currency,public=true,updated_at=now();

INSERT INTO webinar_registrations(
  id,webinar_id,account_id,account_code,role,status,media_identity,
  microphone_allowed,camera_allowed
)
SELECT
  ('40000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,
  ('10000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,
  ('20000000-0000-4000-8000-'||lpad((CASE n WHEN 1 THEN 1 WHEN 2 THEN 3 WHEN 3 THEN 6 WHEN 4 THEN 1 WHEN 5 THEN 3 ELSE 6 END)::text,12,'0'))::uuid,
  CASE n WHEN 1 THEN 'VIANEXPERT001' WHEN 2 THEN 'VIANEXPERT003' WHEN 3 THEN 'VIANEXPERT006' WHEN 4 THEN 'VIANEXPERT001' WHEN 5 THEN 'VIANEXPERT003' ELSE 'VIANEXPERT006' END,
  'PRESENTER','REGISTERED',
  ('50000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,true,true
FROM generate_series(1,6) AS n
ON CONFLICT (id) DO UPDATE SET
  account_id=EXCLUDED.account_id,account_code=EXCLUDED.account_code,
  role='PRESENTER',status='REGISTERED';
