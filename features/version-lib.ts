// Names the branches Graft is released on. Keep it free of JSX and Node or claude-code imports:
// hooks/register.tsx, site/sim and vitest load it.

const VERSION = /^(?:next|v[1-9][0-9]*)$/;

export function isVersion(branch: string): boolean {
  return VERSION.test(branch);
}
