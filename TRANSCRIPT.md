# AI Assistance Log – Marketing Mojito Software Developer Internship

**Project:** Lead Desk  
**Repository:** https://github.com/Mannat30/lead-desk  
**Branch:** `fix/three-bugs`

**Purpose:** Documentation of AI-assisted debugging, implementation, testing, and configuration work.

---

## 1. Understanding the project

**Developer:** I am working on the Marketing Mojito Software Developer Internship assignment. The project is a Lead Desk application built using React, Node.js, Express, and SQLite. I need to investigate and fix the reported bugs.

**AI Assistant:** Start by understanding the existing project structure, backend routes, database schema, migrations, and test suite. Identify the root cause of each reported issue before changing the implementation.

## 2. Fixing team-based access control

**Developer:** Managers should only be able to access leads belonging to their own team. How should I fix this?

**AI Assistant:** Update the `leadScope()` function in `server/lib/access.js`. Admins should retain access to all leads, managers should be restricted to their team, and members should only see their team's assigned or unassigned leads.

**Implementation:** Updated `server/lib/access.js` and added access-control regression tests.

## 3. Fixing shared statistics

**Developer:** Statistics should remain consistent across multiple application instances.

**AI Assistant:** Avoid relying on in-memory counters. Calculate statistics from the shared database so that different application instances return consistent results.

**Implementation:** Updated the statistics endpoint in `server/app.js` and added a test using multiple application instances.

## 4. Improving lead-list performance

**Developer:** The lead-list endpoint performs repeated database queries for owner names and note counts.

**AI Assistant:** Use SQL joins and aggregation to retrieve lead information, owner names, and note counts in a consolidated query.

**Implementation:** Optimized the lead-list query and added a regression test for owner names and note counts.

## 5. Correcting digest date boundaries

**Developer:** The daily digest must use Indian Standard Time boundaries.

**AI Assistant:** Use explicit `+05:30` timezone offsets when calculating the beginning and end of the digest window.

**Implementation:** Updated `server/lib/digest.js` and added a timezone-boundary test.

## 6. Fixing the note-content migration

**Developer:** Existing note content is not being backfilled correctly.

**AI Assistant:** The existing migration uses an incorrect condition. Since previously existing rows have NULL content in the newly added column, add a new migration rather than modifying an already-applied migration.

**Implementation:** Created `004_backfill_note_content.sql` to backfill existing content safely.

## 7. Preventing duplicate enquiry submissions

**Developer:** Users may click the enquiry submission button multiple times, creating duplicate leads.

**AI Assistant:** Implement idempotency using a submission ID. Add a partial unique index in SQLite and handle duplicate requests without creating another lead or sending another thank-you email.

**Implementation:** Created `005_unique_submission_id.sql`, updated the enquiry endpoint, and added tests for repeated and simultaneous submissions.

## 8. Testing the implementation

**Developer:** How can I verify the fixes?

**AI Assistant:** Run the automated test suite using `npm test`. Check that existing functionality continues to work and that regression tests cover the reported