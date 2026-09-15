# Adithyan KG — Portfolio source

Complete source of the portfolio, including the animated portrait and project artwork.

## Technology
- HyperText Markup Language: index.html
- Cascading Style Sheets: style.css
- JavaScript: script.js
- Static images and downloadable résumé
- Fonts loaded from Google Fonts, with local fallback fonts

No package installation, build command, backend, database, or secret key is required.
The portrait is a generated raster image with layered perspective and pointer-driven motion; it is not a rotatable three-dimensional mesh.

## Run locally on Windows
Install Python if needed. Extract this archive, open a terminal in the adithyan-portfolio folder, then run:

    py -m http.server 8000 --bind 127.0.0.1 --directory dist

Open http://localhost:8000 . Stop the server with Control+C.
On Linux or macOS, use python3 instead of py.
Serve the dist folder as the web root; opening index.html directly is not sufficient because asset paths begin with /.

## Create your GitHub repository
Create an empty repository named adithyan-portfolio under your own GitHub account. Do not initialize it with a README, license, or ignore file.
From the extracted adithyan-portfolio folder:

    git init
    git add .
    git commit -m "Initial portfolio"
    git branch -M main
    git remote add origin https://github.com/YOUR_USERNAME/adithyan-portfolio.git
    git push -u origin main

Replace YOUR_USERNAME with your account name. Authenticate using Git's normal browser sign-in or credential manager. This download does not create a GitHub repository automatically.

## Host with Netlify: manual upload
1. Sign in at https://app.netlify.com/drop .
2. Drag the extracted dist folder into the deployment area.
3. Open the site address Netlify returns.
4. To update, upload the revised dist folder through the existing project's Deploys page.

Upload dist, which contains index.html, not the parent folder.

## Host with Netlify: automatic updates from GitHub
1. Push this project to your GitHub repository.
2. In Netlify, add a project and import the existing GitHub repository.
3. Select the main branch.
4. Leave the build command empty; set the publish directory to dist.
5. Deploy. Future pushes to the connected branch trigger deployments.

The included netlify.toml also specifies the publish directory.

## Other static hosting
Serve the contents of dist at the domain root on your static host. For hosting at a subpath, change the leading-slash asset links in index.html to the correct subpath or relative links first.

## Edit
- Text, project stories, links: dist/index.html
- Colors, layout, animation styles: dist/style.css
- Pointer tilt, motion control, scroll reveals: dist/script.js
- Images and résumé: replace files inside dist, keeping names or updating links

## Official documentation
https://docs.netlify.com/start/quickstarts/netlify-drop-quickstart/
https://docs.netlify.com/manage/projects/add-new-project/
https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github
