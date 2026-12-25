# Incident Report — Lead Desk

## Project Information

- **Project:** Lead Desk
- **Repository:** https://github.com/Mannat30/lead-desk
- **Working branch:** `fix/three-bugs`
- **Stack:** React, Node.js, Express, SQLite
- **Test framework:** Node.js built-in test runner

---

## Incident 1: Incorrect Digest Timezone Boundary

### Problem
The daily digest could exclude leads submitted during the early morning hours in India.

### Root Cause
The digest calculation constructed its start date using the runtime's local timezone:

```javascript
new Date(`${ymd}T00:00:00`)
```

The application assumed that the server runtime used Indian Standard Time. However, the Lambda runtime could use UTC.

### Fix
Changed the start boundary to explicitly use the IST offset:

```javascript
const start = new Date(`${ymd}T00:00:00+05:30`);
```

The end boundary also uses the explicit IST offset.

### Regression Test
- Added `test/digest.test.js`.
- Verified that the digest window uses the correct IST boundaries when the runtime timezone is UTC.

---

## Incident 2: Incorrect Dashboard Statistics Across Instances

### Problem
The dashboard's Leads Today counter could show different values across application instances.

### Root Cause
The application maintained the counter in an in-memory variable. Multiple Lambda instances have independent memory, so they could return different counts.

### Fix
Removed the in-memory counter and changed the statistics endpoint to calculate the count directly from the shared SQLite database.

The query uses IST day boundaries and a half-open time interval.

### Regression Test
- Added `test/stats.test.js`.
- Created two application instances sharing the same database.
- Created a lead through one instance and verified that the other instance returned the updated count.

---

## Incident 3: N+1 Database Query Problem

### Problem
The leads listing endpoint performed additional database queries for every lead to retrieve the owner's name and note count.

With 400 leads, the endpoint could execute approximately 801 queries.

### Root Cause
The endpoint used separate queries inside a loop to retrieve related information.

This created unnecessary database round trips and increased response time.

### Fix
Optimized the leads listing endpoint using SQL `LEFT JOIN` operations and aggregation.

The updated query retrieves:
- Lead information
- Owner name
- Notes count

These are retrieved together rather than using separate queries for every lead.

### Regression Test
- Added `test/leads-performance.test.js`.
- Verified that the leads listing endpoint returns the correct owner name and notes count.

**Additional verification:** A dedicated query-count or latency benchmark should be used to quantify the performance improvement.

---

## Incident 4: Insufficient Team-Based Access Control

### Problem
A Sales manager could potentially access leads belonging to the Accounts team.

Individual lead retrieval and note creation endpoints also did not enforce the user's lead access scope.

### Root Cause
The original `leadScope()` function treated administrators and managers identically.

Both roles received unrestricted access:

```javascript
if (user.role === 'admin' || user.role === 'manager') {
    return { where: '1 = 1', params: [] };
}
```

Additionally, the individual lead and note endpoints queried leads by ID without applying the user's access scope.

### Fix
Updated `server/lib/access.js`:

- Admins can access all leads.
- Managers can access leads belonging to their own team.
- Members can access their team's leads assigned to them or currently unassigned.

Applied the same access scope to:
- `GET /api/leads/:id`
- `POST /api/leads/:id/notes`

Unauthorized or inaccessible leads return HTTP 404.

### Regression Tests
- Added `test/access-control.test.js`.
- Verified that managers only list leads from their own team.
- Verified that managers cannot retrieve another team's lead directly.
- Verified that managers cannot add notes to another team's lead.

---

## Incident 5: Notes Content Migration Failure

### Problem
Existing notes could have empty values in the new `content` column even though their original text existed in the `body` column.

### Root Cause
The existing migration contained this statement:

```sql
UPDATE notes
SET content = body
WHERE content IS NOT NULL;
```

Newly added `content` values were initially NULL. Therefore, the condition prevented the existing note text from being copied.

### Fix
Created a new migration:

`server/migrations/004_backfill_note_content.sql`

The migration contains:

```sql
UPDATE notes
SET content = body
WHERE content IS NULL;
```

The existing migrations were not modified.

### Verification
- Applied migration 004 successfully to the local database.
- Ran the existing test suite successfully.

---

## Incident 6: Duplicate Enquiry Submissions

### Problem
Customers using the enquiry form on slow connections could submit the same enquiry multiple times by tapping the Send button repeatedly.

This could create duplicate leads and send multiple thank-you emails.

### Root Cause
The original enquiry endpoint accepted a `submission_id` but did not check whether that ID had already been processed.

There was no database-level uniqueness constraint to protect against concurrent submissions.

### Fix
Created a new migration:

`server/migrations/005_unique_submission_id.sql`

Added a unique partial index:

```sql
CREATE UNIQUE INDEX IF NOT EXISTS idx_leads_submission_id
ON leads (submission_id)
WHERE submission_id IS NOT NULL AND submission_id <> '';
```

Updated the enquiry endpoint to use SQLite's conflict-handling mechanism:

```sql
ON CONFLICT(submission_id)
WHERE submission_id IS NOT NULL AND submission_id <> ''
DO NOTHING
```

The endpoint now:
- Creates a lead only once for a given submission ID.
- Returns the existing lead ID for repeated submissions.
- Sends a thank-you email only when a new lead is created.
- Allows independent enquiries when no submission ID is supplied.

### Regression Tests
- Added `test/duplicate-submission.test.js`.
- Verified repeated submissions create only one lead.
- Verified only one thank-you email is recorded.
- Verified simultaneous submissions create only one lead and one email.
- Verified submissions without an ID remain independent enquiries.

---

## Test Summary

The final test suite currently reports:

```text
tests 13
pass 13
fail 0
```

Regression test files added:

```text
test/
├── access-control.test.js
├── digest.test.js
├── duplicate-submission.test.js
├── leads-performance.test.js
└── stats.test.js
```

## Database Migrations Added

```text
server/migrations/
├── 004_backfill_note_content.sql
└── 005_unique_submission_id.sql
```

Both migrations were applied successfully to the local development database.

---

## Final Verification Notes

The following additional checks should be completed before final submission:

1. Benchmark or verify the reduction in database queries for the leads listing endpoint.
2. Verify the notes migration against existing note records.
3. Run the complete test suite.
4. Run the frontend production build.
5. Review the final GitHub repository and submission documentation.

**End of Incident Report**