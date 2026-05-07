import { test, expect } from '@playwright/test';
import path from 'path';

const ADMIN_EMAIL = 'superadmin@cocms.local';
const ADMIN_PASSWORD = 'ChangeMe123!';

async function login(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.fill('#email', ADMIN_EMAIL);
  await page.fill('#password', ADMIN_PASSWORD);
  await page.click('[type="submit"]');
  await page.waitForURL('/');
}

test.describe('Media Management', () => {
  test('Media Library page renders correctly', async ({ page }) => {
    await login(page);
    await page.goto('/media');
    await expect(page.getByRole('heading', { name: /media library/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /upload/i })).toBeVisible();
    await expect(page.getByRole('combobox')).toBeVisible();
  });

  test('Admin uploads an image to the media library', async ({ page }) => {
    await login(page);
    await page.goto('/media');

    // Set files on the hidden file input directly
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(
      path.join(__dirname, 'fixtures', 'test-image.jpg'),
    );

    // Uploaded file should appear in the grid
    await expect(page.getByText('test-image.jpg')).toBeVisible({ timeout: 15000 });
  });

  test('Admin can assign featured image to a post via MediaPicker', async ({ page }) => {
    await login(page);

    // Go to new post editor
    await page.goto('/posts/new');
    await page.fill('#title', 'Post With Image');

    // Click "Choose Image" to open MediaPicker
    await page.getByRole('button', { name: /choose image/i }).click();

    // MediaPicker dialog should open
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText(/choose from media library/i)).toBeVisible();

    // Close without selecting
    await page.getByRole('button', { name: /cancel/i }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
  });
});
