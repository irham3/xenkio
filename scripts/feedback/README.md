# Feedback inbox

1. Create a private Google Sheet. Open Extensions → Apps Script and paste [Code.gs](Code.gs). Run `setup` once and authorize access. Keep the Feedback tab and its ID column intact.
2. Run setup as the owner. It sets `NOTIFY_EMAIL` to the account running setup. Each new submission triggers one email with a private link. Retries with the same ID do not trigger another email. Check the Notification column for delivery issues. Sent means the mail service accepted the request. Feedback stays in the sheet if the daily quota runs out.
3. Deploy as a web app that runs as you and accepts requests from anyone. Keep the spreadsheet private. Set `NEXT_PUBLIC_FEEDBACK_API_URL` to the deployment's HTTPS /exec URL before building Xenkio. Rebuild and deploy the site. Older builds use their original endpoint.
4. On a test deployment, send a sample and check for one row, a success confirmation and an email. Check that retrying the same request ID creates no duplicate row. Only a JSON response with boolean `success: true` confirms storage.

The endpoint is public. The script limits writes to about 30 per minute across all visitors using a best-effort cache. Monitor Apps Script quotas. Restrict spreadsheet access and remove personal information when no longer needed. Use the Status column for New, Under review, Planned, Resolved or Closed.
