const DATA_URL = "data/software.json";
const grid = document.getElementById("software-grid");
const searchInput = document.getElementById("search-input");
const filters = document.getElementById("category-filters");
const statusMessage = document.getElementById("status-message");
let softwareItems = [];
let activeCategory = "all";

document.getElementById("year").textContent = new Date().getFullYear();

async function getRelease(item) {
  const endpoint = item.releaseTag
    ? `https://api.github.com/repos/${item.repository}/releases/tags/${encodeURIComponent(item.releaseTag)}`
    : `https://api.github.com/repos/${item.repository}/releases/latest`;

  const response = await fetch(endpoint, {
    headers: { Accept: "application/vnd.github+json" }
  });
  if (!response.ok) return null;
  return response.json();
}

function getPlatformAssets(release, item) {
  const assets = release?.assets || [];
  if (!assets.length) return [];

  if (item.preferredAsset) {
    const preferred = assets.find(asset =>
      asset.name.toLowerCase().includes(item.preferredAsset.toLowerCase())
    );
    if (preferred) return [{ platform: item.platforms?.[0] || "Download", asset: preferred }];
  }

  const matches = [];
  for (const platform of item.platforms || []) {
    const match = assets.find(asset => {
      const name = asset.name.toLowerCase();
      if (platform.toLowerCase() === "android") return name.endsWith(".apk");
      if (platform.toLowerCase() === "windows") return name.endsWith(".zip") || name.endsWith(".exe");
      return false;
    });
    if (match) matches.push({ platform, asset: match });
  }

  if (!matches.length && assets.length) matches.push({ platform: "Download", asset: assets[0] });
  return matches;
}

function makeCard(item) {
  const card = document.createElement("article");
  card.className = "software-card";
  const release = item.release;
  const platformAssets = getPlatformAssets(release, item);
  const platforms = (item.platforms || []).join(" · ") || "Platform details soon";

  const cardTop = document.createElement("div");
  cardTop.className = "card-top";

  const icon = document.createElement("div");
  icon.className = "app-icon";
  icon.textContent = item.shortName || item.name.slice(0, 2).toUpperCase();

  const category = document.createElement("span");
  category.className = "category-tag";
  category.textContent = item.category || "Software";
  cardTop.append(icon, category);

  const title = document.createElement("h3");
  title.textContent = item.name;

  const description = document.createElement("p");
  description.textContent = item.description || "More information coming soon.";

  const bottom = document.createElement("div");
  bottom.className = "card-bottom";

  const platformInfo = document.createElement("span");
  platformInfo.className = "platforms";
  platformInfo.textContent = release
    ? `${platforms} · ${release.name || release.tag_name}`
    : `${platforms} · Release coming soon`;

  const actions = document.createElement("div");
  actions.className = "download-actions";

  if (platformAssets.length) {
    platformAssets.forEach(({ platform, asset }) => {
      const link = document.createElement("a");
      link.className = "download-link";
      link.href = asset.browser_download_url;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = item.platforms?.length > 1 ? `${platform} ↗` : "Download ↗";
      link.setAttribute("aria-label", `Download ${item.name} for ${platform}`);
      actions.append(link);
    });
  } else if (release?.html_url) {
    const link = document.createElement("a");
    link.className = "download-link";
    link.href = release.html_url;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "View release ↗";
    actions.append(link);
  } else {
    const pending = document.createElement("span");
    pending.className = "download-link disabled";
    pending.textContent = "Coming soon";
    actions.append(pending);
  }

  bottom.append(platformInfo, actions);
  card.append(cardTop, title, description, bottom);
  return card;
}

function render() {
  const query = searchInput.value.trim().toLowerCase();
  const visible = softwareItems.filter(item => {
    const matchesCategory = activeCategory === "all" || item.category === activeCategory;
    const haystack = `${item.name} ${item.description} ${item.category}`.toLowerCase();
    return matchesCategory && haystack.includes(query);
  });

  grid.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "empty-card";
    empty.textContent = "No software matched your search. Try another keyword or category.";
    grid.append(empty);
    return;
  }
  visible.forEach(item => grid.append(makeCard(item)));
}

function renderFilters() {
  const categories = [...new Set(softwareItems.map(item => item.category).filter(Boolean))];
  filters.innerHTML = "";

  ["all", ...categories].forEach(category => {
    const button = document.createElement("button");
    button.className = `filter${activeCategory === category ? " active" : ""}`;
    button.dataset.category = category;
    button.textContent = category === "all" ? "All tools" : category;
    button.addEventListener("click", () => {
      activeCategory = category;
      renderFilters();
      render();
    });
    filters.append(button);
  });
}

async function init() {
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error("Could not load the software directory.");
    const data = await response.json();
    softwareItems = (data.software || []).filter(item => item.enabled !== false);
    document.getElementById("software-count").textContent = String(softwareItems.length).padStart(2, "0");
    statusMessage.textContent = "Release information is retrieved automatically from the linked public GitHub releases.";

    await Promise.all(softwareItems.map(async item => {
      if (!item.repository) return;
      item.release = await getRelease(item).catch(() => null);
    }));

    renderFilters();
    render();
  } catch (error) {
    grid.innerHTML = '<div class="empty-card">The software collection could not be loaded right now. Please refresh the page.</div>';
    statusMessage.textContent = error.message;
  }
}

searchInput.addEventListener("input", render);
init();
