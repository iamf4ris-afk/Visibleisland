
name: Build and Deploy Pages

on:
  push:
    branches:
      - main

  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: "3.x"

      - name: Build JinsB repository
        run: python3 build.py

      - name: Verify generated files
        run: |
          if [ ! -d "public" ]; then
            echo "ERROR: public directory was not generated"
            exit 1
          fi

          if [ ! -f "public/repo.json" ]; then
            echo "ERROR: public/repo.json is missing"
            exit 1
          fi

          if [ ! -f "public/index.html" ]; then
            echo "ERROR: public/index.html is missing"
            exit 1
          fi

          echo "Generated files:"
          find public -maxdepth 3 -type f

      - name: Configure GitHub Pages
        uses: actions/configure-pages@v5

      - name: Upload GitHub Pages artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: public

  deploy:
    needs: build
    runs-on: ubuntu-latest

    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}

    steps:
      - name: Deploy GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
