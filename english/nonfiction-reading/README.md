# Nonfiction Reading

Student sign-in uses the classroom initials list. The browser keeps a random profile key for each set of initials so choosing those initials on a different device does not disclose past scores. Drafts and the student's view of their own history work in the same browser profile. The teacher dashboard combines completed attempts by initials.

## One-time Google setup

1. In the classroom Google account, create a private Google Sheet for the app. Keep the default sharing restricted.
2. Create a separate Apps Script project. Copy `backend.gs` into it.
3. Under **Project Settings → Script Properties**, add `SPREADSHEET_ID` with the ID of the new spreadsheet and `TEACHER_PASSWORD` with a new teacher-only password of at least 12 characters.
4. In the editor, run `setUpNonfictionReading` and approve access to the spreadsheet. This creates the two storage tabs.
5. Deploy a **Web app** with **Execute as Me** and **Who has access → Anyone** so students can use it without Google sign-in. The web app serves published readings and authenticated requests. The spreadsheet stays private.
6. Set `window.NONFICTION_ENDPOINT` in `config.js` to the deployed web app URL ending in `/exec`. Test the website before adding any real work.

Changes to the Apps Script source require updating its deployment to a new version. Leave the existing classroom submission script in place.
