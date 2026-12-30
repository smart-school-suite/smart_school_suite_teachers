import assert from "node:assert/strict";
import { test } from "node:test";
import { allMaterials, extensionOf, fileSize, fileType, materialLine, materialsSummary, nextPage, readyFile, shortDate, titleFrom } from "./materials.mjs";

const PDF = "application/pdf";
const pick = (change) => ({ name: "Week 1.pdf", mimeType: PDF, size: 2000, uri: "file:///a", ...change });

test("documents the school takes are ready to send", () => {
  assert.deepEqual(readyFile(pick()).file, { name: "Week 1.pdf", mimeType: PDF, size: 2000, uri: "file:///a", extension: "pdf" });
  // The type is said by the extension: phones often send a general one.
  assert.equal(readyFile(pick({ name: "A.PPTX", mimeType: "application/octet-stream" })).file.mimeType, "application/vnd.openxmlformats-officedocument.presentationml.presentation");
  // No extension, but a type the phone knows.
  assert.equal(readyFile(pick({ name: "Notes" })).file.name, "Notes.pdf");
  assert.equal(readyFile(pick({ name: undefined })).file.name, "Document.pdf");
});

test("other files are refused before anything is sent, with the reason", () => {
  for (const name of ["film.mp4", "app.apk", "all.zip", "notes.pdf.exe"]) assert.match(readyFile(pick({ name })).problem, /can’t be shared/);
  assert.match(readyFile(pick({ name: "photo", mimeType: "image/png" })).problem, /can’t be shared/);
  assert.match(readyFile(pick({ name: undefined, mimeType: undefined })).problem, /can’t be shared/);
  assert.match(readyFile(pick({ size: 0 })).problem, /empty/);
  assert.match(readyFile(pick({ size: undefined })).problem, /empty/);
  assert.equal(readyFile(pick({ size: 60 * 1024 * 1024 })).problem, "This file is 60 MB. The largest you can share is 50 MB.");
});

test("the school's own limits win", () => {
  assert.match(readyFile(pick({ size: 3 * 1024 * 1024 }), { max_file_size: 2 * 1024 * 1024 }).problem, /largest you can share is 2 MB/);
  assert.match(readyFile(pick(), { extensions: ["docx"] }).problem, /can’t be shared/);
});

test("names, sizes and dates read well", () => {
  assert.equal(extensionOf("a.b.DOCX "), "docx");
  assert.equal(extensionOf("README"), null);
  assert.equal(fileType(null), null);
  assert.equal(titleFrom("week_1-intro.v2.pdf"), "week 1-intro.v2");
  assert.deepEqual([812, 245760, 3.4e6, 5 * 1024 * 1024, null, "x"].map(fileSize), ["812 B", "240 KB", "3.2 MB", "5 MB", "0 B", ""]);
  const now = new Date("2026-12-30T10:00:00");
  assert.equal(shortDate("2026-11-09T10:00:00", now), "9 Nov");
  assert.equal(shortDate("2025-11-09T10:00:00", now), "9 Nov 2025");
  assert.equal(shortDate("soon", now), "");
  assert.equal(materialLine({ extension: "pdf", size_bytes: 2048, created_at: null }, now), "PDF · 2 KB");
  assert.equal(materialLine(null), "");
});

test("pages become one list, each material once", () => {
  assert.deepEqual(allMaterials([{ data: [{ id: 1 }, { id: 2 }] }, { data: [{ id: 2 }, { id: 3 }, null] }, {}]).map((m) => m.id), [1, 2, 3]);
  assert.deepEqual(allMaterials(undefined), []);
  assert.equal(nextPage({ meta: { pagination: { current_page: 1, last_page: 2 } } }), 2);
  assert.equal(nextPage({ meta: { pagination: { current_page: 2, last_page: 2 } } }), undefined);
  assert.equal(nextPage({}), undefined);
});

test("a course card says what was added and what to do next", () => {
  const now = new Date("2026-12-30T10:00:00");
  const say = (materials, uploads) => {
    const { status, title, hint, action } = materialsSummary(materials, uploads, now);
    return [status, title, hint, action];
  };
  const some = (count, hidden_count = 0) => ({ count, hidden_count, last_added_at: "2026-12-28T10:00:00" });
  assert.deepEqual(say(some(0)), ["empty", "No materials yet", "Share notes or slides", "Add"]);
  assert.deepEqual(say(some(1)), ["added", "1 material added", "Last added 28 Dec", "Manage"]);
  assert.deepEqual(say(some(4, 1)), ["added", "4 materials added", "1 hidden from students", "Manage"]);
  assert.equal(say(some(2, 2))[2], "Hidden from students");
  // What is happening now comes first; a finished upload is already counted.
  assert.deepEqual(say(some(4), [{ status: "uploading" }, { status: "failed" }]).slice(0, 2), ["busy", "Uploading 1 file"]);
  assert.deepEqual(say(some(0), [{ status: "failed" }, { status: "failed" }]), ["failed", "2 files not uploaded", "See what went wrong", "Review"]);
  assert.equal(say(some(1), [{ status: "completed" }])[0], "added");
  // An API that doesn't count them yet.
  assert.deepEqual(say(null), ["unknown", "Learning materials", null, "Open"]);
});
