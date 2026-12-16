# 024: Rename photos by EXIF date

Issue: #462. Source: plan 018.

## Steps

1. Read `DateTimeOriginal` (then `CreateDate`) with exifr, already a dependency. Keep the camera's wall clock time; EXIF has no time zone.
2. A pure planner: name pattern, `{n}` in date order, a number for names that collide, file date or skip for photos without a date.
3. Preview table, then ZIP with client-zip, or copies into a folder with the File System Access API (reusing the File Encryptor's destination code).

## Out of scope

Renaming originals in place, WebP and video dates, moving into sub-folders.

## Quality gate

Every name is checked against the known dates of a sample set; results are in the pull request.

Status: DONE.
