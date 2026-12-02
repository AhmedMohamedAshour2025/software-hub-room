# Software Hub Room

A responsive, static software directory for independent desktop and mobile applications.

## Features
- Responsive landing page and software cards.
- Search and category filters.
- Release and download links loaded from public GitHub repositories.
- Product catalog maintained in `data/software.json`.
- GitHub Pages deployment workflow.

## Add a product
Add an object to the `software` array in `data/software.json`:

```json
{
  "id": "my-tool",
  "name": "My Tool",
  "shortName": "MT",
  "category": "Engineering",
  "description": "A short product description.",
  "repository": "OWNER/REPOSITORY",
  "platforms": ["Windows", "Android"],
  "preferredAsset": "",
  "enabled": true
}
```

The repository should be public and contain at least one published GitHub Release for automatic release details and downloads to appear. Upload Android APK files directly as release assets. For Flutter Windows builds, package the complete release folder (including the executable, DLLs, and data folder) as a ZIP and attach that ZIP to the release.

## Publish with GitHub Pages
1. Open repository **Settings → Pages**.
2. Under **Build and deployment**, select **GitHub Actions** as the source.
3. Push to the `main` branch. The workflow in `.github/workflows/pages.yml` publishes the site.
4. GitHub will show the published site address under Settings → Pages.

The site does not contain application installers; it links to release assets in each product repository.
