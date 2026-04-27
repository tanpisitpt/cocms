<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

# General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax

<!-- nx configuration end-->

<!-- SPECKIT START -->

## 📋 Active Feature Plan

**Current feature**: CMS Admin Dashboard — Content, Media & User Management
**Plan**: `specs/001-cms-admin-dashboard/plan.md`
**Spec**: `specs/001-cms-admin-dashboard/spec.md`
**Branch**: `001-cms-admin-dashboard`

For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan.

---

## 🟢 Implementation Philosophy: "The Contract"

### 1. Conflict Resolution & Sync

- **Standard over Spec:** If a `specification` or `plan` path contradicts Nx workspace structure, **STOP and ask.**
- **Zero Debt:** Always sync the code with the spec. If the spec is wrong, we update the spec first. If the Nx structure is standard, we follow Nx.

### 2. Scaffold-First Workflow (No "Thin Air" Files)

- **CLI over Manual:** NEVER create Nest.js or React components/apps/libs by manually creating files.
- **The Rule:** You must use `bunx nx g ...` for everything.
- **Predictable Config:** After generating, you must verify `tsconfig.json` paths and `project.json` targets match the intended architecture before adding logic.

### 3. Nest.js Architectural Boundaries

- **Controller:** Strictly for routing, request validation, and status codes. No business logic.
- **Service:** Business logic only.
- **Evolutionary Architecture:** Keep code in the App folder by default. Do not move to `libs/` unless the logic is required by more than one project (DRY principle).

### 4. The "Bun" Constraint

- **Execution:** All commands must be prefixed with `bun`.
- **Packages:** Use `bun install` or `bun add`. Never use `npm` or `yarn`.
- **Root-Only Installs (Constitution Principle VIII):** ALWAYS run `bun add <package>` from the **workspace root**. NEVER `cd apps/[project]` then `bun add`. No `node_modules/` should exist inside `apps/` or `libs/`.

### 5. TDD Mandatory Loop

**You are forbidden from writing implementation code until a failing test exists.**

1. **Red:** Create the `*.spec.ts` using the Nx generator or manually. Write a failing test case based on the task requirements.
2. **Green:** Write the minimum code required to pass that specific test.
3. **Refactor:** Clean up the implementation while keeping the test green.

- _Verify:_ Run `bunx nx test <project>` after every task.
<!-- SPECKIT END -->

<!-- additional -->

**Checking Project detail** :

**Don't** : Don't use pipe command like

```
bunx nx show project [project name] | bun -e "const d=await Bun.stdin.text(); const p=JSON.parse(d);
      console.log('projectType:', p.projectType); console.log('ta…)....
```

**Do** : use `bunx nx show project [project name] --json` and read that json file instead, no need to use bun script to parse it!

<!-- additional END -->

## 6. TypeScript & React Conventions

### Form Event Handlers

Use `React.SubmitEvent` for form submit handlers. `React.FormEvent` and `React.FormEvent<HTMLFormElement>` are deprecated in React 19.

```tsx
// ✅ Correct
function handleSubmit(e: React.SubmitEvent) {
  e.preventDefault();
}

// ❌ Deprecated
function handleSubmit(e: React.FormEvent) { ... }
function handleSubmit(e: React.FormEvent<HTMLFormElement>) { ... }
```

### Optional Select Values

Never use sentinel strings (e.g. `'__none__'`, `'__all__'`) in component state or API payloads. Store optional selections as `string | undefined`. Use the Shadcn `Select` placeholder for the unset state and a `Clear` button to reset:

```tsx
// ✅ Correct
const [parentId, setParentId] = useState<string | undefined>(undefined);

<div className="flex items-center gap-2">
  <Select value={parentId} onValueChange={setParentId}>
    <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
    <SelectContent>{options.map(...)}</SelectContent>
  </Select>
  {parentId && (
    <Button type="button" variant="ghost" size="sm" onClick={() => setParentId(undefined)}>
      Clear
    </Button>
  )}
</div>

// In payload — no guard needed, undefined is already falsy:
...(parentId ? { parent_id: parentId } : {})

// ❌ Wrong — sentinel leaks into state and payload
const [parentId, setParentId] = useState('');
<SelectItem value="__none__">None</SelectItem>
```
