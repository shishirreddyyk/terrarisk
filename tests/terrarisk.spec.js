import { test, expect } from '@playwright/test';

// End-to-end tests for TerraRisk, written the way a QA engineer tests an app
// they did not build: resilient role- and text-based locators, real user
// interactions, and assertions on observable behavior (the rendered UI and the
// network calls), not implementation details.

const API = /\/api\/earthquakes/;

test.describe('TerraRisk - application shell', () => {
  test('loads with the masthead, map, and all control panels', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('.wordmark')).toHaveText(/TerraRisk/);
    await expect(page.getByText('Live seismic risk, mapped')).toBeVisible();

    await expect(page.locator('.map canvas')).toBeVisible();

    await expect(page.locator('.panel--controls')).toBeVisible();
    await expect(page.locator('.panel--stats')).toBeVisible();
    await expect(page.locator('.panel--legend')).toBeVisible();
  });

  test('renders every control a user can drive', async ({ page }) => {
    await page.goto('/');

    for (const label of ['1h', '24h', '7d', '30d']) {
      await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Points', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Heatmap', exact: true })).toBeVisible();
    await expect(page.locator('#minmag')).toBeVisible();
    await expect(page.getByRole('button', { name: /Refresh now|Updating/ })).toBeVisible();
  });
});

test.describe('TerraRisk - live data', () => {
  test('calls the data API on load and renders summary stats', async ({ page }) => {
    const [response] = await Promise.all([
      page.waitForResponse((r) => API.test(r.url()) && r.status() === 200),
      page.goto('/'),
    ]);

    const body = await response.json();
    expect(body).toHaveProperty('features');
    expect(body).toHaveProperty('stats');

    await expect(page.getByText('Events', { exact: true })).toBeVisible();
    await expect(page.getByText('Max magnitude', { exact: true })).toBeVisible();
    await expect(page.getByText('Avg depth', { exact: true })).toBeVisible();

    const eventsValue = page.locator('.stat').filter({ hasText: 'Events' }).locator('.stat__value');
    await expect(eventsValue).not.toHaveText('—');
  });

  test('legend communicates all five risk bands', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.panel--legend').getByText('Magnitude')).toBeVisible();
    await expect(page.locator('.legend__item')).toHaveCount(5);
    for (const band of ['Minor', 'Light', 'Moderate', 'Strong', 'Major']) {
      await expect(page.locator('.legend__item').getByText(band, { exact: true })).toBeVisible();
    }
  });
});

test.describe('TerraRisk - user interactions refetch and update', () => {
  test('changing the magnitude floor updates the readout and refetches', async ({ page }) => {
    await page.goto('/');
    await page.waitForResponse((r) => API.test(r.url()));

    const [request] = await Promise.all([
      page.waitForRequest((r) => API.test(r.url()) && r.url().includes('minMag=5')),
      page.locator('#minmag').fill('5'),
    ]);
    expect(request.url()).toContain('minMag=5');

    await expect(page.locator('.field__value')).toHaveText('M 5.0');
  });

  test('switching the time window requests the matching feed', async ({ page }) => {
    await page.goto('/');
    await page.waitForResponse((r) => API.test(r.url()));

    const [request] = await Promise.all([
      page.waitForRequest((r) => API.test(r.url()) && r.url().includes('window=week')),
      page.getByRole('button', { name: '7d', exact: true }).click(),
    ]);
    expect(request.url()).toContain('window=week');
  });

  test('toggling to the heatmap marks the heatmap control active', async ({ page }) => {
    await page.goto('/');

    const points = page.getByRole('button', { name: 'Points', exact: true });
    const heatmap = page.getByRole('button', { name: 'Heatmap', exact: true });

    await expect(points).toHaveClass(/is-active/);

    await heatmap.click();
    await expect(heatmap).toHaveClass(/is-active/);
    await expect(points).not.toHaveClass(/is-active/);
  });

  test('refresh re-requests the current view', async ({ page }) => {
    await page.goto('/');
    // Wait for the app's initial render rather than racing its first fetch.
    await expect(page.locator('.panel--stats')).toBeVisible();

    // Arm the listener BEFORE clicking, so we never miss the request.
    const requestPromise = page.waitForRequest((r) => API.test(r.url()));
    await page.getByRole('button', { name: /Refresh now/ }).click();
    const request = await requestPromise;

    expect(API.test(request.url())).toBe(true);
  });
});