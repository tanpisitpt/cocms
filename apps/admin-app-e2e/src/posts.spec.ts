import { test, expect } from '@playwright/test';

const ADMIN_EMAIL = 'superadmin@cocms.local';
const ADMIN_PASSWORD = 'ChangeMe123!';

async function login(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.fill('#email', ADMIN_EMAIL);
  await page.fill('#password', ADMIN_PASSWORD);
  await page.click('[type="submit"]');
  await page.waitForURL('/');
}

test.describe('Post Management', () => {
  test('Admin creates a post and publishes it, then verifies it in the list', async ({ page }) => {
    await login(page);

    // Navigate to New Post
    await page.goto('/posts/new');
    await expect(page.getByRole('heading', { name: /new post/i })).toBeVisible();

    // Fill in title (slug auto-fills)
    await page.fill('#title', 'E2E Published Post');

    // Change status to Published via Shadcn Select
    await page.locator('#status').click();
    await page.getByRole('option', { name: 'Published' }).click();

    // Submit
    await page.click('[type="submit"]');

    // Should redirect to /posts
    await page.waitForURL('/posts');

    // Verify the post appears in the list
    await expect(page.getByText('E2E Published Post')).toBeVisible();
  });

  test('Admin edits a post title', async ({ page }) => {
    await login(page);

    // Create a post first
    await page.goto('/posts/new');
    await page.fill('#title', 'Post To Edit');
    await page.click('[type="submit"]');
    await page.waitForURL('/posts');

    // Find and click Edit
    const row = page.getByText('Post To Edit').locator('../..');
    await row.getByRole('link', { name: /edit/i }).click();

    await page.fill('#title', 'Edited Post Title');
    await page.click('[type="submit"]');
    await page.waitForURL('/posts');

    await expect(page.getByText('Edited Post Title')).toBeVisible();
  });
});
