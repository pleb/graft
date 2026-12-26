// Keep free of JSX and Node or claude-code imports: hooks/register.tsx, site/sim and vitest load it.

const VERSION = /^(?:next|v[1-9][0-9]*)$/;

export function isVersion(branch: string): boolean {
  return VERSION.test(branch);
}

// `main` is 0 because it is the line before `v1`. `next` is undefined because it has no place in the order.
export function versionNumber(branch: string): number | undefined {
  if (branch === "main") {
    return 0;
  }

  return isVersion(branch) && branch !== "next" ? Number(branch.slice(1)) : undefined;
}

// From `next`, every numbered version counts: a branch list can't show which ones hold its work.
export function newestVersionAfter(
  branch: string,
  branches: readonly string[],
): string | undefined {
  const from = branch === "next" ? 0 : versionNumber(branch);
  if (from === undefined) {
    return undefined;
  }

  return branches
    .filter((name) => (versionNumber(name) ?? 0) > from)
    .sort((a, b) => versionNumber(b)! - versionNumber(a)!)[0];
}
