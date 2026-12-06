import test from "node:test";
import assert from "node:assert/strict";
import {
  isValidInviteUrl,
  validateServerRecord,
} from "../scripts/validate-servers.mjs";
import { validateSubmissionBody } from "../scripts/validate-submission.mjs";

test("accepts Fluxer invite URL formats used by the reference listing", () => {
  assert.equal(isValidInviteUrl("https://fluxer.gg/hangout"), true);
});

test("rejects non-Fluxer and insecure invite URLs", () => {
  assert.equal(isValidInviteUrl("http://fluxer.gg/hangout"), false);
  assert.equal(isValidInviteUrl("https://example.com/invite/hangout"), false);
});

test("validates server records against the schema and expected filename", () => {
  const record = {
    id: "test-community",
    name: "Test community",
    description: "Test-only record used to exercise the schema validator.",
    inviteUrl: "https://fluxer.gg/hangout",
    category: "Community",
    tags: ["conversation"],
    language: "English",
    region: "Global",
    submittedAt: "2026-12-06",
    updatedAt: "2026-12-06",
    featured: false,
  };

  assert.deepEqual(validateServerRecord(record, "test-community.json"), []);
  assert.ok(validateServerRecord(record, "another-name.json").some((error) => error.includes("filename")));
});

test("validates issue-form submissions without trusting issue content", () => {
  const body = `### Server name
My Community

### Server ID
my-community

### Description
A place to meet people.

### Fluxer invite URL
https://fluxer.gg/hangout

### Category
Community

### Tags
chat, friends

### Language
English

### Region
Global

### Icon URL (optional)
_No response_

### Banner URL (optional)
_No response_

### Website (optional)
_No response_`;

  assert.deepEqual(validateSubmissionBody(body), []);
});

test("rejects unknown categories, duplicate tags, and invalid invite URLs", () => {
  const body = `### Server name
My Community

### Server ID
my-community

### Description
A place to meet people.

### Fluxer invite URL
https://example.com/invite/community

### Category
Unknown

### Tags
chat, chat

### Language
English

### Region
Global`;

  assert.deepEqual(validateSubmissionBody(body), [
    "Category must be one of: Community, Gaming, Technology, Music, Art & Creativity, Education, Entertainment, Support, Roleplay, Social, Other",
    "Fluxer invite URL must be a supported HTTPS Fluxer invite link",
    "Tags must not contain duplicates",
  ]);
});
