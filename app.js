const DATA_URL = "data/software.json";
const grid = document.getElementById("software-grid");
const searchInput = document.getElementById("search-input");
const filters = document.getElementById("category-filters");
const statusMessage = document.getElementById("status-message");
let softwareItems = [];
let activeCategory = "all";

document.getElementById("year").textContent = new Date().getFullYear();

async function getLatestRelease(repository) {
  const response = await fetch(`https://api.github.com/repos/${repository}/releases/latest`, {
    headers: { Accept: "application/vnd.github+json" }
  });
  if (!response.ok) return null;
  return response.json();
}

function chooseAsset(release, item) {
  const assets = release?.assets || [];
  if (!assets.length) return null;
  if (item.preferredAsset) {
    const preferred = assets.find(asset => asset.name.toLowerCase().includes(item.preferredAsset.toLowerCase()));
    if (preferred) return preferred;
  }
  const priorities = item.platforms || [];
  for (const platform of priorities) {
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
  const title = release?.name || release?.tag_name || "First release coming soon";
  const link = asset
    ? `<a class="download-link" href="${asset.browser_download_url}" target="_blank" rel="noopener">Download ↗</a>`
    : release?.html_url
      ? `<a class="download-link" href="${release.html_url}" target="_blank" rel="noopener">View release ↗</a>`
      : '<span class="download-link disabled">Coming soon</span>';
  const platforms = (item.platforms || []).join(" · ") || "Platform details soon";
  card.innerHTML = `
    <div class="card-top"><div class="app-icon"></div><span class="category-tag"></span></div>
    <h3></h3><p></p>
    <div class="card-bottom"><span class="platforms"></span>${link}</div>`;
  card.querySelector(".app-icon").textContent = item.shortName || item.name.slice(0, 2).toUpperCase();
  card.querySelector(".category-tag").textContent = item.category || "Software";
  card.querySelector("h3").textContent = item.name;
  card.querySelector("p").textContent = item.description || "More information coming soon.";
  card.querySelector(".platforms").textContent = release ? `${platforms} · ${title}` : platforms;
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
    statusMessage.textContent = "Release information is retrieved from the linked public GitHub repositories.";
    await Promise.all(softwareItems.map(async item => {
      if (!item.repository) return;
      item.release = await getLatestRelease(item.repository).catch(() => null);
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
