import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import categories from "../data/categories.json" with { type: "json" };
import schema from "../data/schema/server.schema.json" with { type: "json" };

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const serversDirectory = path.join(root, "data", "servers");
const categorySet = new Set(categories);
const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);
const validateSchema = ajv.compile(schema);

export function isValidInviteUrl(value) {
  let url;

  try {
    url = new URL(value);
  } catch {
    return false;
  }

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    url.search ||
    url.hash
  ) {
    return false;
  }

  const pathSegments = url.pathname.split("/").filter(Boolean);
  const isShortInvite =
    url.hostname === "fluxer.gg" &&
    pathSegments.length === 1 &&
    /^[a-zA-Z0-9_-]+$/.test(pathSegments[0]);
  const isLongInvite =
    (url.hostname === "fluxer.gg" || url.hostname === "fluxer.com") &&
    pathSegments.length === 2 &&
    pathSegments[0] === "invite" &&
    /^[a-zA-Z0-9_-]+$/.test(pathSegments[1]);

  return isShortInvite || isLongInvite;
}

function isHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function validateServerRecord(record, filename) {
  const errors = [];

  if (!validateSchema(record)) {
    for (const error of validateSchema.errors ?? []) {
      errors.push(`${error.instancePath || "/"} ${error.message}`);
    }
  }

  if (!categorySet.has(record.category)) {
    errors.push(`unknown category "${record.category}"`);
  }

  if (!isValidInviteUrl(record.inviteUrl)) {
    errors.push("inviteUrl must be an HTTPS Fluxer invite URL");
  }

  for (const field of ["iconUrl", "bannerUrl", "website"]) {
    const value = record[field];
    if (value === undefined) continue;

    if (!isHttpsUrl(value)) errors.push(`${field} must be a valid HTTPS URL`);
  }

  if (filename !== `${record.id}.json`) {
    errors.push(`filename must be "${record.id}.json"`);
  }

  return errors;
}

async function validateDatabase() {
  const entries = (await readdir(serversDirectory, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => entry.name)
    .sort();
  const seenIds = new Set();
  const errors = [];

  for (const filename of entries) {
    const filePath = path.join(serversDirectory, filename);
    let record;

    try {
      record = JSON.parse(await readFile(filePath, "utf8"));
    } catch (error) {
      errors.push(`${filename}: invalid JSON (${error.message})`);
      continue;
    }

    if (!record || typeof record !== "object" || Array.isArray(record)) {
      errors.push(`${filename}: server record must be a JSON object`);
      continue;
    }

    if (typeof record.id === "string") {
      if (seenIds.has(record.id)) {
        errors.push(`${filename}: duplicate server id "${record.id}"`);
      }
      seenIds.add(record.id);
    }

    for (const error of validateServerRecord(record, filename)) {
      errors.push(`${filename}: ${error}`);
    }
  }

  if (errors.length > 0) {
    console.error(`Server database validation failed (${errors.length} issue(s)):`);
    for (const error of errors) console.error(`- ${error}`);
    process.exitCode = 1;
    return;
  }

  console.log(`Validated ${entries.length} server record(s).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await validateDatabase();
}
