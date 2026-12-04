import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// The theme lives in one :root block of src/app/globals.css; components only
// read these variables. Pinning the exact values here keeps the palette from
// drifting by accident.
const css = readFileSync(join(__dirname, "../src/app/globals.css"), "utf8");
const root = css.slice(css.indexOf(":root"), css.indexOf("}", css.indexOf(":root")));
const token = (name: string) => new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(root)?.[1]?.toUpperCase();

describe("warm light theme tokens", () => {
  const expected: Record<string, string> = {
    "--color-background": "#F5F0E8", // page background
    "--color-surface": "#FFFFFF", // cards
    "--color-elevated": "#FFFFFF", // inputs
    "--color-border": "#E2DCD3", // card/input border
    "--color-accent": "#C83228", // primary buttons, active links
    "--color-white": "#EAE4DA", // secondary buttons
    "--color-star": "#F5C451", // star icons
    "--color-text": "#1F1C1A", // headings + primary text
    "--color-text-secondary": "#5E5852", // muted body text
  };
  for (const [name, hex] of Object.entries(expected)) {
    it(`${name} is ${hex}`, () => assert.equal(token(name), hex));
  }
  it("declares a light colour scheme and a flat page background", () => {
    assert.match(root, /color-scheme:\s*light/);
    assert.match(css, /html\s*\{[^}]*background:\s*var\(--color-background\)/);
  });
  it("no dark page gradient is left", () => {
    assert.doesNotMatch(css, /#3A3A3A|#040404/i);
  });
});
