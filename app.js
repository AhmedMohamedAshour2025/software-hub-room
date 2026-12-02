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

function chooseAsset(release, item) {
  const assets = release?.assets || [];
  if (!assets.length) return null;

  if (item.preferredAsset) {
    const preferred = assets.find(asset =>
      asset.name.toLowerCase().includes(item.preferredAsset.toLowerCase())
    );
    if (preferred) return preferred;
  }

  for (const platform of item.platforms || []) {
    const match = assets.find(asset => {
      const name = asset.name.toLowerCase();
      if (platform.toLowerCase() === "android") return name.endsWith(".apk");
      if (platform.toLowerCase() === "windows") return name.endsWith(".zip") || name.endsWith(".exe");
      return false;
    });
    if (match) return match;
  }

  return assets[0];
}

function makeCard(item) {
  const card = document.createElement("article");
  card.className = "software-card";
  const release = item.release;
  const asset = chooseAsset(release, item);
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

  const action = document.createElement(release && asset ? "a" : "span");
  action.className = `download-link${release && asset ? "" : " disabled"}`;

  if (release && asset) {
    action.href = asset.browser_download_url;
    action.target = "_blank";
    action.rel = "noopener";
    action.textContent = "Download ↗";
  } else if (release?.html_url) {
    action.textContent = "View release ↗";
    action.classList.remove("disabled");
    action.addEventListener("click", () => window.open(release.html_url, "_blank", "noopener"));
    action.style.cursor = "pointer";
  } else {
    action.textContent = "Coming soon";
    action.setAttribute("aria-label", "Download will be available when the release is published");
  }

  bottom.append(platformInfo, action);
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
