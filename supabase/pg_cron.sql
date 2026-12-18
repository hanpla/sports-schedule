-- =============================================================================
-- sports-schedule: Supabase pg_cron & pg_net Operations Script
-- =============================================================================
-- Purpose:
--   Schedules automated background sync jobs, pg_cron log cleanup, and a
--   database keep-alive ping on Supabase PostgreSQL.
--
-- Prerequisites (run once in Supabase SQL Editor BEFORE or AFTER this script):
--   1. Deploy the Next.js application to Vercel with CRON_SECRET configured.
--   2. Store the deployment URL and CRON_SECRET in Supabase Vault so no secrets
--      are ever hardcoded in SQL or persisted in cron.job definitions:
--
--      SELECT vault.create_secret(
--        'https://your-app.vercel.app',
--        'sports_schedule_app_url',
--        'Production base URL for sports-schedule cron endpoints'
--      );
--
--      SELECT vault.create_secret(
--        'replace-with-your-vercel-cron-secret',
--        'sports_schedule_cron_secret',
--        'Bearer token matching CRON_SECRET in Vercel environment variables'
--      );
--
--   To rotate a secret later without re-scheduling jobs:
--      UPDATE vault.secrets
--      SET secret = 'new-value'
--      WHERE name = 'sports_schedule_cron_secret';
--
-- Notes:
--   - All pg_cron expressions use UTC (KST = UTC + 9 hours).
--   - This script is idempotent: re-running it unschedules existing jobs by
--     name before recreating them so jobs are never duplicated.
-- =============================================================================

-- 1. Enable required extensions
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- 2. Verify Vault secrets exist (warns without aborting if added afterward)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM vault.decrypted_secrets WHERE name = 'sports_schedule_app_url'
  ) THEN
    RAISE WARNING 'Vault secret "sports_schedule_app_url" not found. HTTP cron jobs will fail until it is created.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM vault.decrypted_secrets WHERE name = 'sports_schedule_cron_secret'
  ) THEN
    RAISE WARNING 'Vault secret "sports_schedule_cron_secret" not found. HTTP cron jobs will fail until it is created.';
  END IF;
END
$$;

-- 3. Idempotent cleanup of existing jobs by name
DO $$
DECLARE
  v_job_name text;
BEGIN
  FOREACH v_job_name IN ARRAY ARRAY[
    'sports-sync-season',
    'sports-sync-schedule',
    'sports-sync-live',
    'sports-cron-log-cleanup',
    'sports-keepalive-ping',
    'sports-sync-featured'
  ]
  LOOP
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = v_job_name) THEN
      PERFORM cron.unschedule(v_job_name);
    END IF;
  END LOOP;
END
$$;

-- 4. Schedule PRD 7.1 & 7.3 jobs

-- 4.1 Weekly season & competition sync
-- Schedule: 0 19 * * 0 (UTC Sunday 19:00 = KST Monday 04:00)
SELECT cron.schedule(
  'sports-sync-season',
  '0 19 * * 0',
  $$
  SELECT net.http_post(
    url := rtrim(
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'sports_schedule_app_url' LIMIT 1),
      '/'
    ) || '/api/cron/sync-season',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'sports_schedule_cron_secret' LIMIT 1
      )
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  );
  $$
);

-- 4.2 Twice-daily match schedule sync
-- Schedule: 0 9,21 * * * (UTC 09:00 & 21:00 = KST 18:00 & 06:00)
SELECT cron.schedule(
  'sports-sync-schedule',
  '0 9,21 * * *',
  $$
  SELECT net.http_post(
    url := rtrim(
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'sports_schedule_app_url' LIMIT 1),
      '/'
    ) || '/api/cron/sync-schedule',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'sports_schedule_cron_secret' LIMIT 1
      )
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 45000
  );
  $$
);

-- 4.3 Live score & match status sync
-- Schedule: 1-59/5 * * * * (Every 5 minutes staggered by 1 minute: :01, :06, ..., :56, UTC & KST)
SELECT cron.schedule(
  'sports-sync-live',
  '1-59/5 * * * *',
  $cron$
  DO $$
  BEGIN
    IF EXISTS (
      SELECT 1
      FROM public.matches
      WHERE status = 'LIVE'
         OR (
           status = 'SCHEDULED'
           AND start_time BETWEEN now() - interval '6 hours' AND now() + interval '5 minutes'
         )
    ) THEN
      PERFORM net.http_post(
        url := rtrim(
          (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'sports_schedule_app_url' LIMIT 1),
          '/'
        ) || '/api/cron/sync-live',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (
            SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'sports_schedule_cron_secret' LIMIT 1
          )
        ),
        body := '{}'::jsonb,
        timeout_milliseconds := 45000
      );
    END IF;
  END
  $$;
  $cron$
);

-- 4.4 Daily pg_cron run history cleanup (retains last 7 days)
-- Schedule: 30 18 * * * (UTC 18:30 = KST 03:30)
SELECT cron.schedule(
  'sports-cron-log-cleanup',
  '30 18 * * *',
  $$
  DELETE FROM cron.job_run_details
  WHERE end_time < now() - interval '7 days';
  $$
);

-- 4.5 Free-tier inactivity prevention ping
-- Schedule: 0 0 */3 * * (Every 3 days at UTC 00:00 = KST 09:00)
SELECT cron.schedule(
  'sports-keepalive-ping',
  '0 0 */3 * *',
  $$
  SELECT 1;
  $$
);

-- 4.6 Daily AI featured match curation (10 minutes after KST 06:00 sync-schedule)
-- Schedule: 10 21 * * * (UTC 21:10 = KST 06:10)
SELECT cron.schedule(
  'sports-sync-featured',
  '10 21 * * *',
  $cron$
  DO $$
  BEGIN
    IF EXISTS (
      SELECT 1
      FROM public.matches
      WHERE is_featured = true
         OR status = 'LIVE'
         OR (
           status = 'SCHEDULED'
           AND match_date_kst BETWEEN (now() AT TIME ZONE 'Asia/Seoul')::date
                                  AND ((now() AT TIME ZONE 'Asia/Seoul')::date + 6)
         )
    ) THEN
      PERFORM net.http_post(
        url := rtrim(
          (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'sports_schedule_app_url' LIMIT 1),
          '/'
        ) || '/api/cron/sync-featured',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (
            SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'sports_schedule_cron_secret' LIMIT 1
          )
        ),
        body := '{}'::jsonb,
        timeout_milliseconds := 55000
      );
    END IF;
  END
  $$;
  $cron$
);

-- 5. Read-only verification query
SELECT jobid, jobname, schedule, active
FROM cron.job
ORDER BY jobname;
