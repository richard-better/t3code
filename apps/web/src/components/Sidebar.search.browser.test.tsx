import type * as Context from "effect/Context";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import "~/index.css";

import * as primaryAuth from "~/environments/primary/auth";
import {
  ENVIRONMENT_ID,
  installFakeEnvironment,
  threadWithHistory,
  type FakeDriver,
} from "../../test/fakeEnvironment";
import { openApp } from "../../test/openApp";

vi.mock("~/environments/primary/auth", { spy: true });
vi.mock("~/components/ThreadRouteView", () => ({ ThreadRouteView: () => null }));

vi.mock("../../../../packages/client-runtime/src/connection/driver.ts", async (importOriginal) => {
  const [actual, { fakeDriver }, Layer] = await Promise.all([
    importOriginal<{ readonly ConnectionDriver: Context.Key<unknown, FakeDriver> }>(),
    import("../../test/fakeEnvironment"),
    import("effect/Layer"),
  ]);
  return { ...actual, layer: Layer.succeed(actual.ConnectionDriver, fakeDriver) };
});

const first = threadWithHistory("search-first", 1);
const second = threadWithHistory("search-second", 1);

it("keeps navigation in the project rail and opens thread search from the palette", async () => {
  using _environment = installFakeEnvironment([first, second]);
  using _auth = vi
    .spyOn(primaryAuth, "resolveInitialServerAuthGateState")
    .mockResolvedValue({ status: "authenticated" });
  await page.viewport(1400, 900);
  await using screen = await openApp(`/${ENVIRONMENT_ID}/${second.id}`);
  const rail = screen.getByRole("navigation", { name: "Projects" });
  await expect.element(rail.getByRole("button", { name: "Settings", exact: true })).toBeVisible();
  await expect.element(rail.getByRole("button", { name: "Usage", exact: true })).toBeVisible();
  await expect
    .element(screen.getByRole("combobox", { name: "Search threads" }))
    .not.toBeInTheDocument();
  using _platform = vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
  await userEvent.keyboard("{Meta>}k{/Meta}");
  await userEvent.fill(
    page.getByRole("combobox", { name: "Search commands, projects, and threads..." }),
    "search-first",
  );
  await expect
    .element(page.getByRole("option", { name: new RegExp(first.title) }).first())
    .toBeVisible();
});
