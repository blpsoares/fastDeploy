<p align="center">
  <img src=".github/logo.png" alt="Embark" width="300" />
</p>

<p  align="center">
  Ship <strong>vibe-coded apps</strong> with zero-config CI/CD, Docker, and Cloud Run, Netlify or another of your choice deployment.
</p>


<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-818cf8?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Bun-1.3.9-000000?style=for-the-badge&logo=bun&logoColor=white" alt="Bun" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/tests-151%20passing-brightgreen?style=for-the-badge" alt="Tests pass" />
  <img src="https://img.shields.io/badge/coverage-77%25-yellow?style=for-the-badge" alt="Coverage" />
</p>
---

## What is Embark?

A monorepo framework that automates everything between **code** and **production**. Create a package, commit, push — it's deployed. Each package in the monorepo is published individually: a push only deploys new or changed packages, not everything.

### Key Concepts

- **One push ≠ deploy everything** — Only packages with actual changes are built and deployed. The rest stay untouched.
- **Each package = its own pipeline** — Every package gets a dedicated GitHub Actions workflow with path filters.
- **Choose your infra** — Cloud Run with auto-generated Docker + CI/CD, Netlify with just a config file, or bring your own. Per package.
- **Zero config** — Workflows, Dockerfiles, and README are auto-generated on commit. You just write code.
- **AI-Powered setup** — Connect your favorite AI (Claude, Gemini, Copilot) to auto-generate Dockerfiles tailored to your stack.
- **Embed anywhere** — Deploy frontend packages to Netlify or static hosts and embed them via `<iframe>` in any system, site, or dashboard.
- **Dev + AI teamwork** — Code with your team while AI handles boilerplate, tests, and deployment pipelines. Stay in control.

## Stack

| Tool | Role |
|------|------|
| [Bun](https://bun.sh) | Runtime, bundler, test runner, package manager |
| TypeScript | Strict mode, no `any` |
| GitHub Actions | Auto-generated CI/CD per package |
| Docker | Auto-generated Dockerfiles (AI or default) |
| Cloud Run | Serverless container deploy |
| Netlify | Static/JAMstack deploy (no Docker needed) |
| Husky | Git hooks (pre-commit & pre-push) |

## Getting Started

```bash
# clone & install
git clone https://github.com/blpsoares/embark.git
cd embark
bun install

# initialize (removes demo package, optionally removes .git)
bun run init

# create a new package (interactive)
bun run new-package

# commit — automations run automatically
git add . && git commit -m "feat: my new app"

# push — only changed packages deploy
git push origin main
```

## Creating a New Package

```bash
bun run new-package
```

The CLI will ask for **required fields**:
1. **name** — package name (camelCase or kebab-case)
2. **title** — human-readable title (e.g. "My Awesome App")
3. **subdomain** — subdomain for deployment (e.g. `my-app` → my-app.embark.dev)
4. **description** — package description
5. **deploy target** — Cloud Run, Netlify, or Other

Then creates the complete structure:
- `packages/<name>/` with `src/index.ts`, `package.json`, `tsconfig.json`
- `.embark.jsonc` with all required config fields
- `netlify.toml` (if Netlify was chosen)

Auto-adds to git. Just commit — pre-commit hooks handle workflows, Dockerfiles, and README.

## Deploy Targets

### Cloud Run (default)

Auto-generates a GitHub Actions workflow and Dockerfile. On push, builds a Docker image and deploys to Cloud Run.

```jsonc
// .embark.jsonc
{
  "deploy": "cloud-run",
  "name": "myApp",
  "title": "My App",
  "subdomain": "my-app",
  "description": "My awesome application"
}
```

### Netlify

Two options for Netlify deploys:

**Option 1: Manual deploy (default)** — Connect the repo on Netlify and every push auto-deploys via Netlify UI.

```jsonc
// .embark.jsonc
{
  "deploy": "netlify",
  "name": "myApp",
  "title": "My App",
  "subdomain": "my-app",
  "description": "My awesome application"
}
```

**Option 2: Workflow deploy** — Generates GitHub Actions workflow for CI/CD automation with Cloudflare DNS.

```jsonc
// .embark.jsonc
{
  "deploy": "netlify",
  "workflow": "generate",  // enables workflow generation
  "name": "myApp",
  "title": "My App",
  "subdomain": "my-app",
  "description": "My awesome application"
}
```

With `workflow: "generate"`, the workflow will:
- Build and deploy to Netlify
- Create subdomain on Cloudflare
- Register custom domain in Netlify

### Other (custom)

For packages deployed elsewhere (Vercel, Fly.io, AWS, etc.). No workflow, no Dockerfile — you manage your own pipeline.

```jsonc
// .embark.jsonc
{
  "deploy": "other",
  "name": "myApp",
  "title": "My App",
  "subdomain": "my-app",
  "description": "My awesome application"
}
```

You can **mix all three** in the same monorepo — APIs on Cloud Run, frontends on Netlify, custom infra elsewhere.

## AI CLIs for Dockerfile Generation

When generating Dockerfiles with AI, you can choose your favorite AI provider. Install any (or all) of these CLIs:

### Copilot (GitHub)

```bash
npm install -g @github/copilot
```

### Claude (Anthropic)

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

### Codex (OpenAI)

```bash
npm install -g @openai/codex
```

### Gemini (Google)

```bash
npm install -g @google/gemini-cli
```

**Usage:** When creating a new package or generating a Dockerfile, Embark will ask which AI provider you'd like to use. The CLI will send your `package.json` and file structure to the chosen provider, which will generate an optimized Dockerfile.

## Pre-commit Hooks

On `git commit`, these scripts run automatically:

| Order | Script | What it does |
|-------|--------|-------------|
| 1 | `ensure-deploy-config.ts` | Prompts for missing required fields in `.embark.jsonc` (name, title, subdomain, description, deploy) |
| 2 | `generate-workflows.ts` | Creates GitHub Actions workflow for new packages |
| 3 | `sync-workflows.ts` | Syncs existing workflows with template |
| 4 | `cleanup-orphan-workflows.ts` | Removes workflows for deleted/external packages |
| 5 | `generate-dockerfiles-ai.ts` | Generates Dockerfiles (AI or default) |
| 6 | `update-readme-packages.ts` | Updates the packages table in README |

## Pre-push Hooks

On `git push`, the full test suite runs. Push is blocked if tests fail.

## Structure

```
embark/
├── packages/                  # each folder is an independent app
│   └── embark/                # this website
├── scripts/                   # monorepo automations
│   ├── create-package.ts      # interactive CLI to create packages
│   ├── embark-config.ts       # shared deploy config reader
│   ├── ensure-deploy-config.ts # interactive prompt for missing/incomplete .embark.jsonc
│   ├── generate-workflows.ts  # auto GitHub Actions per package
│   ├── generate-dockerfiles.ts # default Dockerfile generation
│   ├── generate-dockerfiles-ai.ts # AI-powered Dockerfile generation
│   ├── sync-workflows.ts      # sync workflows with template
│   ├── cleanup-orphan-workflows.ts # remove orphaned workflows
│   ├── update-readme-packages.ts   # auto-update README table
│   └── __tests__/             # tests for all scripts
├── templates/
│   └── workflow.template.yml  # GitHub Actions base template
├── .github/workflows/         # auto-generated workflows (1 per package)
└── .husky/                    # git hooks
```

## Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `new-package` | `bun run new-package` | Interactively create a new package |
| `test` | `bun run test` | Run script tests with coverage |
| `sync-workflows` | `bun run sync-workflows` | Sync workflows with template |

## Tests

```bash
# run all tests with coverage
bun run test

# run a specific test
bun test scripts/__tests__/create-package.test.ts
```

Coverage threshold: **77%** (configured in `bunfig.toml`)

## Deploy

### Required GitHub Secrets

Configure secrets at **GitHub → Settings → Secrets and variables → Actions**.

#### GCP — Google Cloud Run

Required when `appDeployment: "gcp"`.

| Secret | Description |
|--------|-------------|
| `GCP_PROJECT_ID` | Google Cloud project ID |
| `GCP_SA_KEY` | Service account JSON (deploy permissions) |
| `GCP_REGION` | Cloud Run region (e.g. `us-central1`) |
| `DOMAIN` | Base domain (e.g. `embark.dev`) — used to set the `DOMAIN` env in the workflow |

#### Netlify

Required when `appDeployment: "netlify"`.

| Secret | Description |
|--------|-------------|
| `NETLIFY_TOKEN` | Netlify personal access token |
| `DOMAIN` | Base domain (e.g. `embark.dev`) |

#### Cloudflare (optional, when `cloudflareUse: true`)

Added on top of GCP or Netlify secrets. Required to create/update DNS CNAME records automatically.

| Secret | Description |
|--------|-------------|
| `CF_TOKEN` | Cloudflare API token (with DNS edit permissions) |
| `CF_ZONE_ID` | Zone ID of your domain in Cloudflare |
| `DOMAIN` | Base domain (e.g. `embark.dev`) — must match Cloudflare zone |

### Deploy Flow

```
commit → push to main
  → GitHub Actions detects which packages/ changed
    → Build Docker image (only for changed packages)
      → Push to Artifact Registry
        → Deploy to Cloud Run
```

**Unchanged packages are never rebuilt or redeployed.**

## Release (Monorepo Versioning)

When changes are pushed to `main` **outside of `packages/`** (scripts, workflows, templates, docs), a release workflow automatically:

1. **Bumps version** — patch increment (e.g., 1.0.0 → 1.0.1)
2. **Updates `package.json`** — root monorepo version
3. **Updates README badges** — version badge reflects new version
4. **Creates Git tag** — e.g., `v1.0.1`
5. **Creates GitHub Release** — with automatic changelog

> **Note**: Changes inside `packages/` do NOT trigger releases. Each package manages its own versioning independently.

## Packages

<!-- PACKAGES:START -->
| Package | Description |
|---------|-------------|
| `portifolio` | portifolio |
<!-- PACKAGES:END -->

### Embark Website

The embark website demonstrates Embark's capabilities with an interactive, fully-animated landing page:

**Features:**
- 🎨 **Interactive Terminal** — Simulate the entire pre-commit pipeline with keyboard navigation (↑↓ arrows + Enter)
- 🎬 **Animated Sections** — Scroll-triggered animations using Three.js, GSAP, and ScrollTrigger
- 📱 **Responsive Design** — Glassmorphism UI with neon accents and dark theme
- 💻 **Real Workflow Visualization** — Side-by-side dual terminals showing Netlify + Cloud Run deployments
- ⌨️ **Keyboard Interactive** — Try different deployment paths with full keyboard support
- 🔄 **Reset Button** — Replay the simulation anytime

**Tech Stack:**
- Vite + vanilla TypeScript
- Three.js for 3D animations
- GSAP + ScrollTrigger for scroll effects
- Custom CSS with CSS variables
- Responsive and performance-optimized

**Running Locally:**
```bash
bun run --filter @embark/embark dev
bun run --filter @embark/embark build
```

---

<p align="center">
  <img src=".github/logo.png" alt="Embark" width="64" style="display:block;margin:0.5rem auto 0.5rem;" />
  Made with vibes by <a href="https://github.com/blpsoares">@blpsoares</a>
</p>
