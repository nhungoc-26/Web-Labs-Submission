import { expect, test } from '@playwright/test';

const posts = [
  {
    _id: '665f00000000000000000001',
    authorUid: 'u1',
    authorName: 'community_mod',
    caption: 'Bài mẫu: quy trình gửi bằng chứng',
    mediaUrl: null,
    likes: [],
    verifiedBy: ['mod1'],
    createdAt: '2026-12-10T09:00:00.000Z',
  },
];

test.describe('with API', () => {
  test.beforeEach(async ({ page }) => {
    // The API is mocked so the E2E suite runs without Mongo/Firebase in CI.
    await page.route('**/api/v2/posts', (route) => route.fulfill({ json: { posts } }));
  });

  test('feed renders with semantic, labelled controls and no console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('#JusticeForHimassTanVuu');
    await expect(page.getByRole('navigation', { name: /stories/i })).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(page.getByRole('button', { name: /thích bài của community_mod/i })).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByText('✓ Đã xác minh')).toBeVisible();

    // Every form control has an accessible name.
    for (const control of await page.locator('input, textarea').all()) {
      await expect(control).toHaveAccessibleName(/.+/);
    }
    expect(errors).toEqual([]);
  });

  test('sign-in opens a native, labelled <dialog>', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Đăng nhập' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Email')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

test('falls back to labelled sample data when the API is unreachable', async ({ page }) => {
  await page.route('**/api/v2/posts', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('status').filter({ hasText: 'dữ liệu mẫu' })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(3);
  const like = page.getByRole('button', { name: /^Thích bài của viewer_01/ });
  await like.click();
  await expect(page.getByRole('button', { name: /^Bỏ thích bài của viewer_01/ })).toHaveAttribute('aria-pressed', 'true');
});
