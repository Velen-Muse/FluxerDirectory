interface DirectoryCard extends HTMLElement {
  dataset: DOMStringMap & {
    name: string;
    category: string;
    language: string;
    region: string;
    tags: string;
    search: string;
  };
}

const PAGE_SIZE = 12;

export function initializeDirectory(): void {
  const root = document.querySelector<HTMLElement>("[data-directory]");
  if (!root) return;

  const form = root.querySelector<HTMLFormElement>("form");
  const search = root.querySelector<HTMLInputElement>("#directory-search");
  const tagSearch = root.querySelector<HTMLInputElement>("[data-filter='tag']");
  const category = root.querySelector<HTMLSelectElement>("[data-filter='category']");
  const language = root.querySelector<HTMLSelectElement>("[data-filter='language']");
  const region = root.querySelector<HTMLSelectElement>("[data-filter='region']");
  const sort = root.querySelector<HTMLSelectElement>("[data-sort]");
  const clearSearch = root.querySelector<HTMLButtonElement>(".clear-search");
  const results = root.querySelector<HTMLElement>("[data-results]");
  const count = root.querySelector<HTMLElement>("[data-result-count]");
  const noResults = root.querySelector<HTMLElement>("[data-no-results]");
  const emptyTitle = root.querySelector<HTMLElement>("[data-empty-title]");
  const emptyDescription = root.querySelector<HTMLElement>("[data-empty-description]");
  const pagination = root.querySelector<HTMLElement>("[data-pagination]");
  const pageStatus = root.querySelector<HTMLElement>("[data-page-status]");
  const previous = root.querySelector<HTMLButtonElement>("[data-page-prev]");
  const next = root.querySelector<HTMLButtonElement>("[data-page-next]");

  if (
    !form || !search || !tagSearch || !category || !language || !region || !sort ||
    !clearSearch || !results || !count || !noResults || !emptyTitle || !emptyDescription || !pagination || !pageStatus ||
    !previous || !next
  ) {
    throw new Error("Directory controls are incomplete; check the directory page markup.");
  }

  const cards = Array.from(results.querySelectorAll<DirectoryCard>("[data-server-card]"));
  const params = new URLSearchParams(window.location.search);
  search.value = params.get("q") ?? "";
  tagSearch.value = params.get("tag") ?? "";
  category.value = params.get("category") ?? "";
  language.value = params.get("language") ?? "";
  region.value = params.get("region") ?? "";
  sort.value = params.get("sort") ?? "newest";
  let page = 1;

  const updateQuery = () => {
    const updated = new URLSearchParams();
    const fields: Array<[string, string]> = [
      ["q", search.value.trim()],
      ["tag", tagSearch.value.trim()],
      ["category", category.value],
      ["language", language.value],
      ["region", region.value],
    ];

    for (const [key, value] of fields) {
      if (value) updated.set(key, value);
    }
    if (sort.value !== "newest") updated.set("sort", sort.value);

    const query = updated.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  };

  const render = () => {
    const query = search.value.trim().toLocaleLowerCase();
    const tagQuery = tagSearch.value.trim().toLocaleLowerCase();
    const filtered = cards.filter((card) => {
      const matchesSearch = !query || card.dataset.search.toLocaleLowerCase().includes(query);
      const matchesTag = !tagQuery || card.dataset.tags.toLocaleLowerCase().includes(tagQuery);
      return (
        matchesSearch &&
        matchesTag &&
        (!category.value || card.dataset.category === category.value) &&
        (!language.value || card.dataset.language === language.value) &&
        (!region.value || card.dataset.region === region.value)
      );
    });

    filtered.sort((first, second) => {
      if (sort.value === "name") return first.dataset.name.localeCompare(second.dataset.name);
      if (sort.value === "updated") {
        return (second.dataset.updated ?? "").localeCompare(first.dataset.updated ?? "");
      }
      return (
        (second.dataset.submitted ?? "").localeCompare(first.dataset.submitted ?? "") ||
        first.dataset.name.localeCompare(second.dataset.name)
      );
    });

    const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
    page = Math.min(Math.max(page, 1), Math.max(pageCount, 1));
    const start = (page - 1) * PAGE_SIZE;
    const visible = new Set(filtered.slice(start, start + PAGE_SIZE));

    for (const card of cards) {
      card.hidden = !visible.has(card);
      if (visible.has(card)) results.append(card);
    }

    count.textContent = String(filtered.length);
    noResults.hidden = filtered.length !== 0;
    if (cards.length === 0) {
      emptyTitle.textContent = "The directory is just getting started";
      emptyDescription.textContent = "No communities are listed yet. Check back soon—or suggest one below.";
    } else {
      emptyTitle.textContent = "No communities found";
      emptyDescription.textContent = "Try a different search or clear some filters.";
    }
    pagination.hidden = pageCount <= 1;
    pageStatus.textContent = pageCount > 0 ? `Page ${page} of ${pageCount}` : "";
    previous.disabled = page <= 1;
    next.disabled = page >= pageCount;
    clearSearch.hidden = search.value.length === 0;
    updateQuery();
  };

  form.addEventListener("input", () => {
    page = 1;
    render();
  });
  form.addEventListener("change", () => {
    page = 1;
    render();
  });
  form.addEventListener("reset", () => {
    window.setTimeout(() => {
      page = 1;
      render();
    }, 0);
  });
  clearSearch.addEventListener("click", () => {
    search.value = "";
    page = 1;
    search.focus();
    render();
  });
  previous.addEventListener("click", () => {
    page -= 1;
    render();
  });
  next.addEventListener("click", () => {
    page += 1;
    render();
  });

  render();
}
