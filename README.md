# 🍳 FlavorCraft – Smart Recipe Discovery

A fast, distraction-free recipe discovery web app built for **FlavorCraft Labs**.
Search, filter and save recipes – no ads, no backstories, just cooking.

🔗 **Live site:** [smart-recipe-discovery-team-beta.vercel.app](https://smart-recipe-discovery-team-beta.vercel.app)
📋 **Project board:** [GitHub Projects](https://github.com/users/aw3stm/projects/16)
🎨 **Figma:** [Smart Recipe Book](https://www.figma.com/design/zKc6KGbs9nj3EL9FScD2Rh/Smart-Recipe-Book?node-id=0-1&t=NnraqUur4AlSj4lO-1)

---

## 📖 About the project

FlavorCraft Labs wants to reduce "recipe fatigue" and food waste for home cooks.
Our MVP lets users discover recipes by search, category and dietary preference,
view clear step-by-step instructions, and save favourites. It's optimised for mobile
and kitchen use.

Built over 3 one-week sprints as a Noroff school project, with
**Monde Sineke** as Product Owner.

**Data source:** [Noroff Recipe Book API](https://docs.noroff.dev/docs/v2/recipe-book/recipes)

---

## Features

- [x] Recipe feed with live API data
- [x] Real-time (debounced) search
- [x] Category / dietary filtering
- [x] Recipe detail page (ingredients, steps, prep time, tags)
- [x] Favourites saved in localStorage
- [x] Register and log in with a Noroff student account
- [x] Responsive header with mobile menu and logged-in/logged-out states
- [x] Footer with cookie settings and cookie policy
- [x] Dynamic SEO: page titles, meta descriptions, Open Graph tags
- [x] Schema.org/Recipe JSON-LD
- [x] Analytics & heatmaps
- [x] Lighthouse 90+ in Performance, Accessibility and SEO

---

## Team Beta

| Name            | Role                       | GitHub
| --------------- | -------------------------- | --------------- |
| Anna Vestman    | Scrum Master               | aw3stm          |
| Ellen Jensen    | Lead Designer / Researcher | Elljens         |
| Lene Johansen   | Frontend Developer         | 8headswillroll8 |
| Mia Stubb-Olsen | Frontend Developer         | miastubb        |
| Pål Omland      | Frontend Developer         | DYNNIwav        |
| Ole Håvard      | QA Lead                    | OleKoderNo      |
| Steffen Heltne  | SEO & Analytics Specialist | ND-Nitro        |

---

## Tech stack

- **Framework:** Next.js 16.4.6 (App Router)
- **Language:** TypeScript (strict mode)
- **UI library:** React 19.3.0
- **Styling:** Tailwind CSS 4.3.3
- **Hosting:** Vercel
- **Analytics:** To be confirmed
- **Linting:** ESLint with Next.js configuration
- **Formatting:** Prettier with Tailwind CSS plugin
- **Testing:** Vitest, React Testing Library and jsdom
- **Project management:** GitHub Projects
- **Package manager:** npm

---

## Getting started

### Prerequisites

- Node.js: 24.18.0 (supported major version: 24.x)
- npm: 11.16.0 (supported major version: 11.x)

The Node.js version is documented in `.nvmrc`, and the supported
versions are declared in `package.json`.

### Installation

```bash
git clone https://github.com/aw3stm/smart-recipe-discovery-team-beta.git
cd smart-recipe-discovery-team-beta
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Environment configuration

Authenticated requests to protected Noroff API endpoints require a Noroff API key.

1. Create a `.env.local` file in the project root using `.env.example` as a template.
2. Obtain the shared Noroff API key from the team through an approved secure channel.
3. Replace the placeholder with the actual API key:

   ```dotenv
   NOROFF_API_KEY=your_noroff_api_key_here
   ```

4. Restart the development server after changing environment variables.

For more information, see the [Noroff API key documentation](https://docs.noroff.dev/docs/v2/auth/api-key).

#### Security requirements

- Never commit `.env.local` or actual API credentials.
- `.env.example` must contain placeholder values only.
- `NOROFF_API_KEY` must only be accessed server-side.
- Never prefix the API key with `NEXT_PUBLIC_`.
- Production and Preview deployments require `NOROFF_API_KEY` to be configured in Vercel.
- If a credential is exposed, notify the team and revoke and replace it immediately.

### Scripts

| Command                | Description                              |
| ---------------------- | ---------------------------------------- |
| `npm run dev`          | Start the development server             |
| `npm run build`        | Create a production build                |
| `npm run start`        | Start the production server              |
| `npm run lint`         | Run ESLint                               |
| `npm run format`       | Format project files with Prettier       |
| `npm run format:check` | Check formatting without modifying files |
| `npm run typecheck`    | Check TypeScript without emitting files  |
| `npm run test`         | Run all automated tests once             |
| `npm run test:watch`   | Run tests in watch mode                  |
| `npm run check`        | Run the complete verification pipeline   |

### Project structure

```text
smart-recipe-discovery-team-beta/
├── app/                 # Routes, pages, layouts and global CSS
├── components/
│   ├── auth/            # Register and login forms
│   ├── consent/         # Cookie consent and settings
│   ├── icons/           # One SVG icon component per file
│   ├── layout/          # SiteHeader, MainNav, SiteFooter, SkipLink
│   └── ui/              # Shared UI (Button, Input, Alert)
├── context/             # React context (AuthContext)
├── lib/                 # API services and shared application logic
├── types/               # Shared TypeScript definitions
├── utils/               # Pure utility functions
├── public/              # Static assets
├── docs/                # Project documentation
├── .nvmrc               # Node.js version
├── eslint.config.mjs    # ESLint configuration
├── next.config.ts       # Next.js configuration
├── vitest.config.mts    # Vitest configuration
├── vitest.setup.ts      # Shared test setup
├── tsconfig.json        # TypeScript configuration
└── package.json         # Dependencies and scripts
```

---

## Authentication

Users register and log in with a Noroff student email (`@stud.noroff.no`)
through the [Noroff Auth API](https://docs.noroff.dev/docs/v2/auth/register).

- API calls live in `lib/auth.ts` (`registerUser`, `loginUser`).
- Logged-in state is shared through `AuthContext`. Use the `useAuth()` hook
  to read `user`, `login()` and `logout()`.
- The header updates immediately after login and logout, without a page reload.
- Logging out redirects to the home page.
- "My Pantry" is only shown to logged-in users.

---

## Design system

Design tokens are defined in `app/globals.css` with Tailwind's `@theme`,
so use token classes instead of hard-coded values.

| Token        | Example class                   | Use                       |
| ------------ | ------------------------------- | ------------------------- |
| Colors       | `bg-primary`, `text-primary`    | Brand pink, buttons, links |
| Fonts        | `font-logo`                     | Montserrat for the logo   |
| Text sizes   | `text-h4`, `text-small`         | Typography scale          |
| Shape        | `rounded-card`                  | Cards                     |

Use the shared `Button` component (`components/ui/Button.tsx`) for buttons.
Icons go in `components/icons/` as one named export per file, with
`aria-hidden="true"`.

---

## Accessibility

We aim for WCAG 2.1 AA. Every component should follow these rules:

- Touch targets are at least **44×44px** (`min-h-11`).
- All interactive elements have a visible focus ring.
- The current page is marked with `aria-current="page"`.
- Icons are decorative (`aria-hidden="true"`), and every link and button has visible text or an `aria-label`.
- Links are underlined or otherwise not distinguished by color alone.
- External links that open in a new tab say so to screen readers.
- Dialogs and menus move focus in when opened, return it when closed, and close on Escape.
- A skip link lets keyboard users jump to the main content.

---

## Testing conventions

Automated testing supports the team's QA process and helps prevent
regressions throughout development.

- Use Vitest for unit tests.
- Use React Testing Library for component tests.
- Colocate tests alongside the files they test.
- Use `.test.ts` for utility tests and `.test.tsx` for component tests.
- Use the default Node environment for pure logic tests.
- Add `// @vitest-environment jsdom` to tests requiring a browser environment.
- Prefer accessible role and label queries when testing components.
- Focus on meaningful behaviour rather than implementation details.
- Wrap components that use `useAuth()` in `<AuthProvider>` when rendering them in tests.

The shared test setup (`vitest.setup.ts`) configures DOM matchers,
automatic React component cleanup, and a `window.matchMedia` mock
(jsdom does not implement it).

---

## Code quality and verification

Before submitting a pull request, run:

```bash
npm run check
```

The verification pipeline runs the following checks in order:

1. TypeScript
2. ESLint
3. Prettier
4. Automated tests
5. Production build

All checks must pass before the code is ready for review.
Automated checks complement, but do not replace, manual QA.

---

## Git workflow

We use **feature branches** and **pull requests**. Nobody pushes directly to `main`.

1. Pick an issue from the **Sprint Backlog** and move it to **In Progress**
2. Pull the latest `main` and create a branch:
   ```bash
   git checkout main
   git pull
   git checkout -b feat/recipe-search
   ```
3. Commit using **Conventional Commits** (see below)
4. Run `npm run check`
5. Push and open a PR. Link the issue with `Closes #12`
6. Move the issue to **In Review / QA**
7. You need a **QA sign-off** (`qa-approved` label)
8. Merge, delete the branch, move the issue to **Done**

### Branch naming

| Type    | Example                  |
| ------- | ------------------------ |
| Feature | `feat/recipe-search`     |
| Bug fix | `fix/empty-search-state` |
| Styling | `style/recipe-card`      |
| Docs    | `docs/readme-setup`      |
| Tests   | `test/site-header`       |
| Chore   | `chore/eslint-config`    |

### Commit messages

Write in the imperative ("add", not "added"):

```text
feat: add debounced search input
fix: handle API error on recipe feed
style: adjust recipe card spacing
docs: add setup instructions
refactor: extract RecipeCard component
test: mock window.matchMedia in test setup
chore: install prettier
```

---

## Definition of Done

A ticket is **Done** when:

- [x] Code is merged into `main` via an approved PR
- [x] `npm run check` passes
- [x] Tested and approved by QA
- [x] Works on mobile, tablet and desktop
- [x] Meets the accessibility rules above
- [x] No console errors or leftover `console.log`
- [x] Acceptance criteria are met
- [x] Deployed to the live site

---

## 🤝 Working agreement

- Daily standup at **10:00** in **#daily-standup** (Discord)
- Update the board **before** standup
- Stuck for more than 1 hour? Ask in the team channel
- Never merge your own PR
- Review open PRs within **3 hours** on workdays
- Communicate absence or delays to the Scrum Master as early as possible

---

## Daily written standup

We do a **written standup every day** (Mon–Fri) in **#daily-standup**.
Post your update **before 10:00**. It takes 2 minutes.

### Template

```text
**Standup – [Your name] – [Date]**

Last 24h: What did I work on?
Next 24h: What will I work on?
Blockers: Is anything stopping me, or do I need help?
```

### Example

```text
**Standup – Anna – 25 Nov**

Last 24h: Built the RecipeCard component (#14), opened PR
Next 24h: Start on category filter (#16)
Blockers: Need final colours from design before styling the filter buttons
```

### Guidelines

- Keep it short, 1–2 lines per question
- Reference issue numbers (e.g. `#14`) so we can follow progress on the board
- If you have a blocker, the Scrum Master follows up the same day
- Nothing to report? Post anyway, e.g. "Off today" or "No progress, back tomorrow"

---

## Sprints

| Sprint   | Dates           | Goal                                                   |
| -------- | --------------- | ------------------------------------------------------ |
| Sprint 1 | 24/11 – 1/12    | Research, design and core search/display               |
| Sprint 2 | 1/12 – 8/12     | Detail page, favourites, SEO and analytics             |
| Sprint 3 | 8/12 – 20/12    | Data-driven refinements, QA, Lighthouse and final demo |

Sprint reviews and retrospectives are documented in [`/docs/sprints.md`](./docs/sprints.md).

---

## Research & design

- **Customer interviews & personas:** [`/docs/research`](./docs/research)
- **Wireframes & design:** [Figma](https://www.figma.com/design/zKc6KGbs9nj3EL9FScD2Rh/Smart-Recipe-Book?node-id=0-1&t=NnraqUur4AlSj4lO-1)
- **QA test plan:** [`/docs/qa`](./docs/qa)

---

## Lighthouse results

| Category       | Score |
| -------------- | ----- |
| Performance    | 100   |
| Accessibility  | 100   |
| Best Practices | 96    |
| SEO            | 100   |

---

## Technical decisions

- ESLint 9 is retained due to peer dependency incompatibilities
  between ESLint 10 and the installed React ESLint plugin.
  Revisit this decision when compatible plugin versions are available.
- Cache Components and Partial Prefetching are disabled initially
  to simplify rendering and caching behaviour.
- The committed package lockfile ensures consistent dependency
  installation across development environments.
- Formatting is standardised using Prettier, including automatic
  Tailwind CSS class sorting.
- Auth state is read from `localStorage` with `useSyncExternalStore`
  (not `useEffect` + `setState`), which avoids extra renders and keeps
  multiple tabs in sync.

---

## Resources

- [Noroff API documentation](https://docs.noroff.dev/docs/v2)
- [Next.js documentation](https://nextjs.org/docs)
- [Tailwind CSS documentation](https://tailwindcss.com/docs)
- [WCAG 2.1 quick reference](https://www.w3.org/WAI/WCAG21/quickref/)

---

## License

This project was created for educational purposes at Noroff.