<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/a3373bd6-cd3e-425e-890f-193dcc698442

## Run Locally

**Prerequisites:**  Node.js

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run the app:
   ```bash
   npm run dev
   ```

## Deploying to GitHub Pages

### Option 1: Automated GitHub Actions (Recommended)
1. Push this repository to GitHub.
2. In your GitHub repository, navigate to **Settings** > **Pages**.
3. Under **Build and deployment** > **Source**, select **GitHub Actions**.
4. The included workflow (`.github/workflows/deploy.yml`) will automatically build the project and deploy it to GitHub Pages whenever you push to `main`/`master`.

### Option 2: Deploy with npm command
1. In your `package.json`, ensure your repository name is ready.
2. Run:
   ```bash
   npm run deploy
   ```
   This compiles the project (`npm run build`) and publishes the `dist` folder directly to the `gh-pages` branch.
