// Course materials: which files can be shared, and how they read on screen.
// No imports, so the tests run it as it is.

const OFFICE = "application/vnd.openxmlformats-officedocument.";

/** The files the school takes, with the type each is sent as. The API checks the file itself again. */
export const FILE_TYPES = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: `${OFFICE}wordprocessingml.document`,
  ppt: "application/vnd.ms-powerpoint",
  pptx: `${OFFICE}presentationml.presentation`,
  xls: "application/vnd.ms-excel",
  xlsx: `${OFFICE}spreadsheetml.sheet`,
};

const MB = 1024 * 1024;
/** Used until the API has said its own. */
export const DEFAULT_LIMITS = { max_file_size: 50 * MB, extensions: Object.keys(FILE_TYPES) };

/** "Week 1.PDF" -> "pdf"; null without one. */
export const extensionOf = (name) => {
  const match = /\.([A-Za-z0-9]{1,8})$/.exec(String(name ?? "").trim());
  return match ? match[1].toLowerCase() : null;
};

/** What a picked file is. Some phones give a name without its extension, but know the type. */
export const fileType = (file) => {
  const extension = extensionOf(file?.name);
  if (extension) return FILE_TYPES[extension] ? extension : null;
  return Object.keys(FILE_TYPES).find((key) => FILE_TYPES[key] === file?.mimeType) ?? null;
};

/** 812 -> "812 B", 245760 -> "240 KB", 3.4e6 -> "3.2 MB". */
export const fileSize = (bytes) => {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n < 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < MB) return `${Math.round(n / 1024)} KB`;
  return `${Number((n / MB).toFixed(1))} MB`;
};

/**
 * A picked file made ready to send ({ file }), or why it can't be ({ problem }).
 * `file` is what the document picker gives, with a `size`.
 */
export const readyFile = (file, limits) => {
  const { max_file_size: most, extensions } = { ...DEFAULT_LIMITS, ...limits };
  const extension = fileType(file);
  if (!extension || !extensions.includes(extension)) {
    return { problem: "This kind of file can’t be shared. Choose a PDF, Word, PowerPoint or Excel file." };
  }
  if (!(file.size > 0)) return { problem: "This file is empty or can’t be read. Choose another one." };
  if (file.size > most) return { problem: `This file is ${fileSize(file.size)}. The largest you can share is ${fileSize(most)}.` };
  const name = String(file.name ?? "").trim() || "Document";
  return {
    file: { ...file, name: extensionOf(name) ? name : `${name}.${extension}`, extension, mimeType: FILE_TYPES[extension] },
  };
};

/** The title a file suggests: "week_1-intro.pdf" -> "week 1-intro". */
export const titleFrom = (name) =>
  String(name ?? "")
    .replace(/\.[A-Za-z0-9]{1,8}$/, "")
    .replace(/_+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 150);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "9 Nov", with the year when it isn't this one. */
export const shortDate = (iso, now = new Date()) => {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  const day = `${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return date.getFullYear() === now.getFullYear() ? day : `${day} ${date.getFullYear()}`;
};

/** "PDF · 2.4 MB · 9 Nov" */
export const materialLine = (material, now) =>
  [String(material?.extension ?? "").toUpperCase(), fileSize(material?.size_bytes), shortDate(material?.created_at, now)].filter(Boolean).join(" · ");

/** Every loaded page of materials as one list, each once. */
export const allMaterials = (pages) => {
  const seen = new Set();
  return (pages ?? [])
    .flatMap((page) => (Array.isArray(page?.data) ? page.data : []))
    .filter((m) => m?.id && !seen.has(m.id) && seen.add(m.id));
};

/** The page after this one, or undefined at the end. */
export const nextPage = (page) => {
  const { current_page: now, last_page: last } = page?.meta?.pagination ?? {};
  return now && last && now < last ? now + 1 : undefined;
};

/**
 * What a course card says about its materials, and what its button does:
 * { status: "empty" | "added" | "busy" | "failed" | "unknown", title, hint, action }.
 * `materials` is the API's { count, hidden_count, last_added_at }; `uploads` are the course's.
 */
export const materialsSummary = (materials, uploads = [], now) => {
  const count = Number(materials?.count) || 0;
  const action = count ? "Manage" : "Add";
  const files = (n) => `${n} ${n === 1 ? "file" : "files"}`;
  const going = uploads.filter((u) => u.status !== "failed" && u.status !== "completed").length;
  const failed = uploads.filter((u) => u.status === "failed").length;
  if (going) return { status: "busy", title: `Uploading ${files(going)}`, hint: "You can keep using the app", action: "View" };
  if (failed) return { status: "failed", title: `${files(failed)} not uploaded`, hint: "See what went wrong", action: "Review" };
  if (!materials) return { status: "unknown", title: "Learning materials", hint: null, action: "Open" };
  if (!count) return { status: "empty", title: "No materials yet", hint: "Share notes or slides", action };
  const hidden = Number(materials.hidden_count) || 0;
  const added = shortDate(materials.last_added_at, now);
  return {
    status: "added",
    title: `${count} ${count === 1 ? "material" : "materials"} added`,
    hint: hidden ? (hidden === count ? "Hidden from students" : `${hidden} hidden from students`) : added && `Last added ${added}`,
    action,
  };
};

/** Where a course's materials are. */
export const materialsPage = (course) => ({ pathname: "/course-materials/[courseId]", params: { courseId: course.id, title: course.title } });
