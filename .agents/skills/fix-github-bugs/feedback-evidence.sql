\pset format unaligned
\pset tuples_only on
BEGIN READ ONLY;
SET LOCAL statement_timeout = '20s';
SELECT coalesce(json_agg(evidence ORDER BY evidence.github_number), '[]') FROM (
  SELECT f.github_number,
    to_jsonb(f) - 'reporter_account_id' - 'report' AS feedback,
    f.report - 'diagnostics' AS report,
    f.report ? 'diagnostics' AS has_diagnostics,
    (SELECT json_agg(to_jsonb(v) - 'account_id' ORDER BY v.created_at) FROM feedback_votes v WHERE v.feedback_id = f.id) AS votes,
    (SELECT json_agg(to_jsonb(c) - 'account_id' ORDER BY c.id) FROM feedback_comments c WHERE c.feedback_id = f.id) AS comments,
    (SELECT json_agg(to_jsonb(e) - 'actor_account_id' ORDER BY e.id) FROM feedback_status_events e WHERE e.feedback_id = f.id) AS events,
    (SELECT r.record FROM feedback_report_replays r WHERE r.report_id = f.id) AS replay,
    (SELECT encode(a.archive, 'base64') FROM feedback_report_replay_files a WHERE a.report_id = f.id) AS attached_replay
  FROM feedback_reports f
  WHERE f.github_number = ANY (string_to_array(:'issues', ',')::int[])
) evidence;
ROLLBACK;
