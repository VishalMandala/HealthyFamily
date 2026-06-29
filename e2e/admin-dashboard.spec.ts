import { test, expect } from '@playwright/test';

test.describe('Admin Dashboard E2E', () => {
  test('should protect admin routes from unauthorized access', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/.*login/);
  });
  
  test('should allow super-admin to view pending verifications and approve', async ({ page }) => {
    test.skip('Requires authenticated admin session and seed data', async () => {
      await page.goto('/admin');
      
      // Navigate to Verifications tab
      await page.click('text=Verifications');
      await expect(page).toHaveURL(/.*admin\/verifications/);
      
      // Should see a pending doctor
      await expect(page.locator('text=Pending Doctors')).toBeVisible();
      
      // Click Approve
      const approveButton = page.locator('text=Approve').first();
      await expect(approveButton).toBeVisible();
      await approveButton.click();
      
      // Wait for success toast or UI update
      await expect(page.locator('text=Verification status updated successfully')).toBeVisible();
    });
  });
});
