// Module "domain": pure rules, no I/O. Justified by R-001.

export class EmptyNameError extends Error {
  constructor() {
    super("A name is required to build a greeting");
    this.name = "EmptyNameError";
  }
}

export function greet(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) throw new EmptyNameError();
  return `Hello, ${trimmed}!`;
}
