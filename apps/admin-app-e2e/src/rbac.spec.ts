import { test, expect } from '@playwright/test';

const ADMIN_EMAIL = 'superadmin@cocms.local';
const ADMIN_PASSWORD = 'ChangeMe123!';

test.describe('Role-Based Access Control', () => {
  test('Unauthenticated user is redirected to /login when accessing /users', async ({ page }) => {
    // Attempt to access /users without logging in
    await page.goto('/users');
    await expect(page).toHaveURL(/\/login/);
  });

  test('Unauthenticated user is redirected to /login when accessing any protected route', async ({ page }) => {
    await page.goto('/posts');
    await expect(page).toHaveURL(/\/login/);
  });

  test('Admin can access /users route', async ({ page }) => {
    await page.goto('/login');
    await page.fill('#email', ADMIN_EMAIL);
    await page.fill('#password', ADMIN_PASSWORD);
    await page.click('[type="submit"]');
    await page.waitForURL('/');

    await page.goto('/users');
    await expect(page.getByRole('heading', { name: /users/i })).toBeVisible();
  });

  test('Login page renders correctly', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /login/i })).toBeVisible();
    await expect(page.locator('#email')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  });
});
