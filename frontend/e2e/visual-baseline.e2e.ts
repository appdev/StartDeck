import { expect, test } from "@playwright/test";

test("TAPD baseline keeps native controls, scoped theme and nested dialogs", async ({
  page,
}, testInfo) => {
  await page.goto("/e2e/fixtures/visual-baseline.html");
  await page.getByRole("button", { name: "配置参数" }).click();
  const panel = page.getByRole("dialog", {
    name: "TAPD 缺陷参数",
    exact: true,
  });
  const surface = panel.locator('[data-sd-design="baseline"]');
  await expect(surface).toBeVisible();
  await expect(panel.locator(".sd-window-control-dot")).toHaveCount(0);
  await expect(
    panel.getByRole("button", { name: "关闭", exact: true }),
  ).toBeVisible();
  const input = panel.locator('input[placeholder="workspace_id"]');
  await expect(input).toHaveCSS("min-height", "36px");
  await expect(input).toHaveCSS("border-radius", "8px");
  await expect(surface.locator(".sd-window-title-layer")).toHaveCSS(
    "justify-content",
    "flex-start",
  );
  await expect(page.locator("[data-legacy-control]")).toHaveCSS(
    "min-height",
    "40px",
  );

  for (const [scheme, color] of [
    ["light", "rgb(252, 252, 251)"],
    ["dark", "rgb(34, 40, 36)"],
  ] as const) {
    await page.evaluate(
      (theme) => (document.documentElement.dataset.sdTheme = theme),
      scheme,
    );
    await expect(surface).toHaveCSS("background-color", color);
  }
  const scheme = testInfo.project.name.endsWith("dark") ? "dark" : "light";
  await page.evaluate(
    (theme) => (document.documentElement.dataset.sdTheme = theme),
    scheme,
  );
  await expect(panel.locator('input[type="password"]')).toHaveAttribute(
    "autocomplete",
    "new-password",
  );
  await panel.getByRole("button", { name: "删除凭据", exact: true }).click();
  const confirm = page.getByRole("alertdialog", {
    name: "确认删除 TAPD 凭据？",
    exact: true,
  });
  await expect(confirm).toBeVisible();
  await expect(
    confirm.getByRole("button", { name: "取消", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(confirm).toBeVisible();
  await expect(panel).toBeVisible();
  await confirm.getByRole("button", { name: "取消", exact: true }).click();
  await expect(confirm).not.toBeVisible();
  await expect(
    panel.getByRole("button", { name: "删除凭据", exact: true }),
  ).toBeFocused();
  await panel.getByRole("button", { name: "关闭", exact: true }).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(
    panel.getByRole("button", { name: "保存配置", exact: true }),
  ).toBeFocused();
  await expect
    .poll(() =>
      panel.evaluate(
        (el) => el.getBoundingClientRect().right <= innerWidth + 1,
      ),
    )
    .toBe(true);
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
  await page.screenshot({ path: testInfo.outputPath("tapd-baseline.png") });
  await page.keyboard.press("Escape");
  await expect(panel).not.toBeVisible();
  await expect(page.getByRole("button", { name: "配置参数" })).toBeFocused();
});
