// Names the branches Graft is released on. Keep it free of JSX and Node or claude-code imports:
// hooks/register.tsx, site/sim and vitest load it.

const VERSION = /^(?:next|v[1-9][0-9]*)$/;

export function isVersion(branch: string): boolean {
  return VERSION.test(branch);
}

// The branch's place in the order of versions: `main`, the line before `v1`, is 0 and `v10` is 10.
// Undefined for `next`, which is never compared, and for any other branch.
export function versionNumber(branch: string): number | undefined {
  if (branch === "main") {
    return 0;
  }

  return isVersion(branch) && branch !== "next" ? Number(branch.slice(1)) : undefined;
}

// The newest numbered version in `branches` that is newer than `branch`.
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
