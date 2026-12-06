import { readFile } from "node:fs/promises";
import categories from "../data/categories.json" with { type: "json" };
import { isValidInviteUrl } from "./validate-servers.mjs";

const fieldNames = [
  "Server name",
  "Server ID",
  "Description",
  "Fluxer invite URL",
  "Category",
  "Tags",
  "Language",
  "Region",
  "Icon URL (optional)",
  "Banner URL (optional)",
  "Website (optional)",
];

export function readIssueFields(body) {
  const sections = body.split(/^### /m).slice(1);
  const fields = new Map();

  for (const section of sections) {
    const newline = section.indexOf("\n");
    if (newline === -1) continue;

    const title = section.slice(0, newline).trim();
    const value = section.slice(newline + 1).trim();
    fields.set(title, value === "_No response_" ? "" : value);
  }

  return fields;
}

export function validateSubmissionBody(body) {
  const fields = readIssueFields(body);
  const errors = [];
  const value = (name) => fields.get(name) ?? "";
  const required = (name) => {
    const fieldValue = value(name);
    if (!fieldValue) errors.push(`${name} is required`);
    return fieldValue;
  };

  const name = required("Server name");
  const id = required("Server ID");
  const description = required("Description");
  const inviteUrl = required("Fluxer invite URL");
  const category = required("Category");
  required("Language");
  required("Region");

  if (name.length > 80) errors.push("Server name must be 80 characters or fewer");
  if (description.length > 500) errors.push("Description must be 500 characters or fewer");
  if (id.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    errors.push("Server ID must be a lowercase slug using letters, numbers, and hyphens");
  }
  if (!categories.includes(category)) errors.push(`Category must be one of: ${categories.join(", ")}`);
  if (inviteUrl && !isValidInviteUrl(inviteUrl)) {
    errors.push("Fluxer invite URL must be a supported HTTPS Fluxer invite link");
  }

  const tags = value("Tags")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  if (tags.length > 12) errors.push("Use no more than 12 comma-separated tags");
  if (tags.some((tag) => tag.length > 30)) errors.push("Tags must be 30 characters or fewer");
  if (new Set(tags).size !== tags.length) errors.push("Tags must not contain duplicates");

  for (const field of fieldNames.slice(8)) {
    const url = value(field);
    if (!url) continue;

    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
        errors.push(`${field} must use HTTPS and must not contain credentials`);
      }
    } catch {
      errors.push(`${field} must be a valid HTTPS URL`);
    }
  }

  return errors;
}

async function main() {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath) {
    throw new Error("GITHUB_EVENT_PATH is required to validate a GitHub issue submission");
  }

  const event = JSON.parse(await readFile(eventPath, "utf8"));
  const body = event.issue?.body;
  if (typeof body !== "string") {
    throw new Error("GitHub issue event does not contain an issue body");
  }

  const errors = validateSubmissionBody(body);
  if (errors.length > 0) {
    console.error("Submission needs changes:");
    for (const error of errors) console.error(`- ${error}`);
    process.exitCode = 1;
    return;
  }

  console.log("Submission fields and Fluxer invite URL are valid.");
}

if (process.env.GITHUB_EVENT_PATH) await main();
