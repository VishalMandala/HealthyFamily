import { test, expect } from '@playwright/test';

test.describe('Hospital Management E2E', () => {
  test('should protect hospital routes from unauthorized access', async ({ page }) => {
    await page.goto('/hospital-dashboard/dashboard');
    await expect(page).toHaveURL(/.*login/);
  });
  
  test('should allow a hospital admin to view appointments', async ({ page }) => {
    test.skip('Requires authenticated hospital session and seed data', async () => {
      // Navigate to Hospital dashboard
      await page.goto('/hospital-dashboard/dashboard');
      
      // Should see metrics
      await expect(page.locator('text=Total Appointments')).toBeVisible();
      
      // Navigate to Roster
      await page.click('text=Doctors Roster');
      await expect(page).toHaveURL(/.*hospital-dashboard\/doctors/);
      
      // Add a doctor
      await page.click('text=Add Doctor');
      await page.fill('input[name="search"]', 'Dr. Smith');
      await page.click('button:has-text("Add to Roster")');
      
      // Doctor should appear in the roster list
      await expect(page.locator('text=Dr. Smith').first()).toBeVisible();
    });
  });
});
