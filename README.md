# Fluxer Commons

Fluxer Commons is an open-source, static directory for discovering Fluxer communities. Server listings are individual JSON files in this repository. There is no application backend or hosted database.

## Local development

Requirements: Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Before opening a pull request, run:

```sh
npm run verify
```

This validates the server database, tests issue-form validation, checks Astro and TypeScript diagnostics, and builds the static site.

## Server records

Each listing belongs in `data/servers/<id>.json`. The filename must match its unique lowercase `id`. The JSON Schema is at `data/schema/server.schema.json`; allowed categories are in `data/categories.json`.

Required fields:

| Field | Description |
| --- | --- |
| `id` | Stable lowercase slug used in the filename and profile URL |
| `name` | Public community name |
| `description` | Short, accurate description (500 characters maximum) |
| `inviteUrl` | HTTPS invite hosted on `fluxer.gg` or `fluxer.com` |
| `category` | One of the categories listed in `data/categories.json` |
| `tags` | Array of up to 12 short tags; use an empty array if none apply |
| `language` | Primary language |
| `region` | Geographic region or `Global` |
| `submittedAt` | Submission date in `YYYY-MM-DD` format |
| `updatedAt` | Last reviewed/updated date in `YYYY-MM-DD` format |
| `featured` | Boolean set by maintainers; submissions should use `false` |

Optional fields are `iconUrl`, `bannerUrl`, and `website`. They must be HTTPS URLs. Only add assets you have permission to use. Do not commit access tokens, private data, or images directly copied from another directory.

The repository intentionally starts with no server listings. Do not add a sample listing or an unverified invite link to production data.

## Submitting a community

Use **Issues → Submit a server** to suggest a listing. GitHub Actions checks required fields, category, tags, and invite URL format. A passing issue is an intake request, not a published listing: a maintainer reviews it and the resulting JSON change must be proposed and approved in a pull request.

Contributors can also open a pull request directly with a JSON file. The pull-request workflow validates every listing, detects duplicate IDs, tests the submission validator, type-checks the site, and runs a production build. Merging to `main` is the only way a listing reaches the deployed site.

Maintainers decide whether to accept, edit, or reject a submission. Featured status is not offered in the issue form and must be assigned by a maintainer. Enable branch protection for `main` and require maintainer approval before merging; GitHub repository owners and required reviewers are repository-specific and must be configured by the fork owner.

If you change categories, update both sources:

1. `data/categories.json`
2. `.github/ISSUE_TEMPLATE/submit-server.yml`

The JSON Schema is intentionally category-agnostic; the database validator checks each category against `data/categories.json`.

## GitHub Pages

1. In repository **Settings → Pages**, choose **GitHub Actions** as the build and deployment source.
2. Keep the included Pages workflow enabled. Merges to `main` run validation, build the static site, and deploy it.
3. The workflow supplies the repository name as the default project-site base path and repository identity for the submission link.
4. For a custom domain or a `username.github.io` user site, configure the domain in repository **Settings → Pages**, then set repository Actions variables:
   - `SITE_URL`: the canonical site origin, such as `https://directory.example`
   - `BASE_PATH`: `/` for a domain/user site, or the project path such as `/repository-name`

The site can also be hosted elsewhere as the contents of `dist/`. Set `SITE_URL` and `BASE_PATH` before building if it is served below a path.

## Design and data boundaries

- Profile pages are generated at build time, one page per JSON listing.
- Search and filters run in the visitor's browser over the static directory.
- Directory counts and dates are derived from repository data. Member counts, votes, and live activity are not shown because the project has no live data source.
- Images are referenced by HTTPS URL and are not proxied or downloaded by the site.
- Invite validation accepts observed Fluxer short links (`fluxer.gg/<code>`) and `/invite/<code>` paths on `fluxer.gg` or `fluxer.com`. Update the validator if Fluxer changes its public invite-link formats.
- The directory is community-maintained; maintainers should periodically verify invite links and remove stale listings.

## Project structure

```text
data/                       Server JSON files, categories, and schema
src/components/             Shared Astro components
src/lib/                    Static data loading and site helpers
src/pages/                  Homepage, directory, profiles, and 404
src/scripts/                Browser-side search, filters, sorting, and pagination
src/styles/                 Global responsive styles
scripts/                    Database and issue-form validation
.github/ISSUE_TEMPLATE/     Community submission form
.github/workflows/          Validation and GitHub Pages deployment
tests/                      Focused validation tests
```
