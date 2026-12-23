// Keep free of JSX and Node or claude-code imports: hooks/register.tsx and vitest load it.

const VERSION = /^v[1-9][0-9]*$/;

// `main` is 0 because it is the line before `v1`.
export function versionNumber(branch: string): number | undefined {
  if (branch === "main") {
    return 0;
  }

  return VERSION.test(branch) ? Number(branch.slice(1)) : undefined;
}

export function newestVersionAfter(
  branch: string,
  branches: readonly string[],
): string | undefined {
  const from = versionNumber(branch);
  if (from === undefined) {
    return undefined;
  }

  return branches
    .filter((name) => (versionNumber(name) ?? 0) > from)
    .sort((a, b) => versionNumber(b)! - versionNumber(a)!)[0];
}
