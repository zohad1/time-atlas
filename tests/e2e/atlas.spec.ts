import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const yearOf = (page: Page) => page.getByRole('slider', { name: 'Year' });
const ISLAMABAD = '/?year=1700&at=33.684,73.048&name=Islamabad';

/** Keeps the tests independent of Wikipedia. */
test.beforeEach(async ({ page }) => {
  await page.route('https://en.wikipedia.org/**', (route) =>
    route.fulfill({ json: { type: 'standard', extract: 'A short description. More words.' } }),
  );
});

test('finds a city and lists its rulers', async ({ page }) => {
  await page.goto('/');
  const field = page.getByRole('combobox', { name: 'Find a city or a state' });
  await field.fill('islamabad');
  await expect(page.getByRole('option', { name: /Islamabad/ }).first()).toBeVisible();
  await field.press('Enter');

  const panel = page.getByRole('complementary', { name: 'Islamabad' });
  await expect(panel.getByText(/states in [\d,]+ years/)).toBeVisible();
  await panel.getByRole('button', { name: /Sikh Empire/ }).click();
  await expect(yearOf(page)).toHaveAttribute('aria-valuenow', '1820');
  await expect(page).toHaveURL(/year=1820&at=33\.\d+,73\.\d+&name=Islamabad/);

  await panel.getByRole('button', { name: 'About this state' }).click();
  await expect(page.getByRole('heading', { name: 'Sikh Empire' })).toBeVisible();
  await expect(page.getByText('A short description.')).toBeVisible();
});

test('finds a state and travels to its peak', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox').fill('roman empire');
  await page.getByRole('option', { name: /^Roman Empire/ }).click();
  await expect(page.getByRole('heading', { name: 'Roman Empire' })).toBeVisible();
  await expect(yearOf(page)).toHaveAttribute('aria-valuenow', '117');
});

test('moves through time by keyboard and skips year 0', async ({ page }) => {
  await page.goto('/?year=1');
  const slider = yearOf(page);
  await expect(slider).toHaveAttribute('aria-valuetext', '1 CE');
  await slider.press('ArrowLeft');
  await expect(slider).toHaveAttribute('aria-valuetext', '1 BCE');
  await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', '1 CE');
  await slider.press('Home');
  await expect(slider).toHaveAttribute('aria-valuetext', '3400 BCE');
  await slider.press('End');
  await expect(slider).toHaveAttribute('aria-valuetext', '2024 CE');
});

test('moves through time by dragging', async ({ page }) => {
  await page.goto('/');
  const slider = yearOf(page);
  const box = await slider.boundingBox();
  if (!box) throw new Error('The timeline has no size');
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.9, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.3, y, { steps: 12 });
  await page.mouse.up();
  const year = Number(await slider.getAttribute('aria-valuenow'));
  expect(Math.abs(year)).toBeLessThan(25);
});

test('plays and pauses', async ({ page }) => {
  await page.goto('/?year=1500');
  const slider = yearOf(page);
  await page.getByRole('button', { name: 'Play through time' }).click();
  await expect
    .poll(async () => Number(await slider.getAttribute('aria-valuenow')))
    .toBeGreaterThan(1510);
  await page.getByRole('button', { name: 'Pause' }).click();
  const paused = await slider.getAttribute('aria-valuenow');
  await page.waitForTimeout(400);
  await expect(slider).toHaveAttribute('aria-valuenow', paused ?? '');
});

test('clicking the globe asks who ruled that place', async ({ page, isMobile }) => {
  await page.goto('/');
  const answer = page.waitForResponse(/\/api\/v1\/rulers/);
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  // The map ignores clicks until its first frame, so click until it answers.
  await expect(async () => {
    await page.mouse.click(width * (isMobile ? 0.5 : 0.6), height * 0.5);
    await expect(page.getByRole('complementary')).toBeVisible({ timeout: 1000 });
  }).toPass();
  expect((await answer).ok()).toBe(true);
});

test('walks through a journey', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Masters of the Indus' }).click();
  await expect(yearOf(page)).toHaveAttribute('aria-valuenow', '-2200');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { name: 'Persia reaches the river' })).toBeVisible();
  await expect(yearOf(page)).toHaveAttribute('aria-valuenow', '-480');
  await page.getByRole('button', { name: 'Leave' }).click();
  await expect(page.getByRole('button', { name: 'Masters of the Indus' })).toBeVisible();
});

test('says so when the rulers cannot be loaded', async ({ page }) => {
  await page.route('**/api/v1/rulers*', (route) => route.fulfill({ status: 500, body: '{}' }));
  await page.goto(ISLAMABAD);
  await expect(page.getByText('The list of rulers did not load.')).toBeVisible();
});

test('says so when nothing matches a search', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox').fill('zzzzzz');
  await expect(page.getByText('Nothing called “zzzzzz”')).toBeVisible();
});

test('ignores a broken link instead of failing', async ({ page }) => {
  await page.goto('/?year=abc&at=999,,&state=../../etc');
  await expect(yearOf(page)).toHaveAttribute('aria-valuenow', '1600');
  await expect(page.getByRole('complementary')).toHaveCount(0);
});

test('shows no errors in the console', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const borders = page.waitForResponse(/borders\/1600_1749\.json/);
  await page.goto(ISLAMABAD);
  await borders;
  await yearOf(page).press('PageUp');
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});

for (const [name, path] of [
  ['the home screen', '/'],
  ['a place', ISLAMABAD],
  ['a state', '/?year=1600&state=mughal-empire'],
] as const) {
  test(`${name} has no accessibility violations`, async ({ page }) => {
    await page.goto(path);
    if (path !== '/') {
      await expect(page.getByRole('complementary').getByRole('heading')).toBeVisible();
    }
    await page.waitForTimeout(800);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
  });
}

for (const [name, path] of [
  ['the home screen', '/'],
  ['a place', ISLAMABAD],
] as const) {
  test(`${name} fits a narrow phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path);
    // The page hides its overflow, so measure the controls instead of the scroll width.
    for (const control of [
      page.getByRole('combobox'),
      yearOf(page),
      page.getByRole('button', { name: 'About the data' }),
    ]) {
      const box = await control.boundingBox();
      expect(box?.x).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(320);
    }
  });
}

for (const [width, height] of [
  [960, 600],
  [844, 390],
  [320, 640],
] as const) {
  test(`keeps the credits and the year in view at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const credits = page.getByText('Cliopatria, Seshat Databank');
    await expect(credits).toBeInViewport({ ratio: 1 });
    await expect(page.getByText('1600', { exact: false }).first()).toBeInViewport();
  });
}
