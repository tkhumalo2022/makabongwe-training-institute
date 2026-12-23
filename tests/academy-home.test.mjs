import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (file) => readFile(new URL(file, root), "utf8");

test("academy homepage uses real public routes and CMS content", async () => {
  const page = await read("app/page.tsx");
  const layout = await read("app/layout.tsx");
  for (const route of ["programmes", "enrol", "agriseta", "about", "services", "partners", "contact"]) {
    assert.match(page, new RegExp('href="/' + route + '(?:["#])'));
    await access(new URL("app/" + route + "/page.tsx", root));
  }
  assert.match(page, /getDeliverySteps\(\)/);
  assert.match(page, /getServices\(\)/);
  assert.match(layout, /academy-baseline\.css/);
  assert.doesNotMatch(page, /api\/|process\.env|<form|\/admin/);
  for (const file of ["hero-agriculture.webp", "poultry-programme.webp", "agriseta-logo.png"]) {
    await access(new URL("public/images/" + file, root));
  }
});

test("academy design includes responsive and accessible interaction styles", async () => {
  const css = await read("app/academy-baseline.css");
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /@media/);
});

test("academy film uses local assets, user-controlled playback and truthful attribution", async () => {
  const page = await read("app/page.tsx");
  assert.match(page, /<video[^>]*controls muted playsInline preload="none"/);
  assert.doesNotMatch(page, /autoPlay|autoplay|<iframe/);
  assert.match(page, /illustrative footage/);
  assert.match(page, /poster="\/images\/hands-planting-seedlings.jpg"/);
  await access(new URL("public/videos/hands-planting-seedlings.mp4", root));
  await access(new URL("public/images/hands-planting-seedlings.jpg", root));
});
