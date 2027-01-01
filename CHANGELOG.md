# Changelog

## 0.1.6
- **Content Credentials in PDFs** are listed under "What's inside" and always removed, even when "Remove attached
  files" is unticked. They are a signed record of which app or AI made the document, and when; ChatGPT adds one to
  the PDFs it makes, naming the AI model. They are stored as a hidden attached file (a PDF 2.0 "associated file"),
  so before they were removed only together with the other attachments, and never listed.
- Other associated files, linked from the document or a page but missing from the attachment list, now count as
  attached files: they are listed by name and follow the "Remove attached files" choice.

## 0.1.5
- The web version points to the Android app: a quiet "Also available as an Android app →" line under the privacy
  line, and an "Android app" button in About next to "Source code". The Android app itself doesn't show them.
- Android builds check the Gradle download against its published checksum before using it.

## 0.1.4
Fixes from a public code review by CodeRabbit (all 12 comments).
- Photos: a thumbnail stored inside a JPEG's JFIF header (rare, but some older apps write one) is now listed and
  removed, together with any other bytes after the header.
- Very large or deliberately malformed text in a photo or PDF (XMP, XFA forms) can no longer make the page hang:
  every scan now goes through the text once.
- Android app: a file over the 300 MB limit is refused before it is read, so it can't run the app out of memory, and
  a clean copy can be written only to the place chosen in Android's save screen.
- Release builds: the APK is built without access to the signing key or to write access on GitHub, signed in a
  separate step, and published in a third. Pushing a tag no longer starts a build (releases are started by hand).
- Tests check the page's Content Security Policy directive by directive, and that every file the website serves
  is up to date. The security notes say exactly what the policy covers.

## 0.1.3
- **Digitally signed PDFs:** the signature is listed with the signer's details (name, date, place, email, reason)
  and removed, together with its certificate and the signer's name drawn in the signature box. Any change to a
  signed PDF makes its signature invalid anyway; the empty signature box stays.
- **Scripts in XFA forms** (some government and tax forms) are found and removed with "Remove scripts". A form built
  entirely with XFA keeps them, because its pages would be blank without them, and Unmarked says so.
- **Form buttons that send the form to a website**, or load data from another file, are listed under Scripts and
  removed with the same option.
- **Article threads** lose their own author and title, and **web capture data** (the source web addresses) is
  removed.
- Photos: data stored in reserved JPEG markers, extra bytes in the Adobe colour block, unknown PNG chunks and PNG
  suggested palettes (which carry a name) are removed.
- Compressed blocks that would unpack to more than 64 MB are treated as damaged instead of freezing the page.
- Android app: Share → Unmarked accepts only files offered by other apps, and copies made for sharing are cleared
  when the app starts.

## 0.1.2
- **Colour profiles are cleaned too.** A standard sRGB profile is removed: apps assume sRGB anyway, so colours stay
  exactly the same. Any other profile (such as Display P3) is kept so colours look right, but the details that can
  give something away are blanked: when it was made (some apps stamp the moment the photo was saved), the app, maker
  and model codes, and copyright or device text. Checked with littleCMS: colours convert identically before and after.
- Works for JPEG (including profiles split over several parts), PNG and WebP, and for photos placed in PDFs.
- After cleaning, the summary reads "N removed, M kept". A PNG's one-byte sRGB marker holds nothing and is no longer
  listed.
- New donation wording, shared by all the studio's apps: "No ads, no tracking. If you find this app useful, please
  consider making a small donation to help fund development. Thank you!"

## 0.1.1
- Links open in the same tab, and leaving the page after cleaning asks first, so clean copies aren't lost.
- File names and the hidden data found are marked so a browser's Translate button leaves them out (translation
  sends the page's text to an online service). The manual explains this, and that opening the web app is an
  ordinary website visit.
- **New home:** the website moved to Cloudflare Pages, with stricter security headers: no other site can show
  the app inside its own page, and browsers always use HTTPS.
- Shorter thank-you line at the bottom of the start screen.

## 0.1.0
- First version. Finds and removes hidden data in JPEG, PNG and WebP photos and PDF documents, entirely on the device:
  location, names, device details and serial numbers, dates and time zones, embedded thumbnails, motion-photo clips,
  edit history and document IDs. PDFs also lose document information, earlier saved versions, page thumbnails and
  camera data in placed photos, with a choice for attached files, scripts and comments.
- Lossless for photos: the picture data is copied unchanged. Rotation and colour profile are kept.
- Options: keep the date taken, keep copyright notices, give files plain names.
- Every clean copy is checked again before it is offered for saving.
- Start screen: everyday reasons to use it, and what it can't remove, with a plain no-warranty notice.
- Free, with no ads or tracking: a Ko-fi link in About, and a gentle request after 20, 50 and 100 uses.
- Android app: saving opens the folder the original came from, suggesting a name like `photo-unmarked.jpg` so the
  original can't be replaced by accident (otherwise the folder used last time). Files are opened with Android's own
  file picker, which grants access to the chosen files only.
- Android app: Share → Unmarked from any app, saving and sharing through Android's own screens, no internet permission.
