# Saru

Saru is a paycheck-by-paycheck financial roadmap for building an emergency cushion, paying down debt, and funding a first home. It is a client-only Next.js application: all profile data and paycheck history stay in the browser through LocalStorage.

## Run locally

Requirements: Node.js 20.9 or newer and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Next.js (normally [http://localhost:3000](http://localhost:3000)).

Before publishing, verify the project with:

```bash
npm run lint
npm run build
```

## Deploy to Vercel

No database, environment variables, or external services are required.

1. Push this directory to a Git repository on GitHub, GitLab, or Bitbucket.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Keep the detected framework as **Next.js** and the default build settings.
4. Select **Deploy**.

For a CLI deployment, install and authenticate the Vercel CLI, then run:

```bash
npx vercel
```

Use `npx vercel --prod` for a production deployment after the project is linked.

## Data behavior

- The editable demo profile loads on first use.
- Changes persist only in the current browser.
- Settings can export/import a complete JSON backup.
- Clearing browser storage removes the local profile.

Built with Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, and Lucide React.
