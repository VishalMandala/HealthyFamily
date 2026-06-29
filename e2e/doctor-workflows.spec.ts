import { test, expect } from '@playwright/test';

test.describe('Doctor Workflows E2E', () => {
  test('should protect doctor routes from unauthorized access', async ({ page }) => {
    // Unauthenticated user should be redirected to login
    await page.goto('/dashboard/doctor');
    await expect(page).toHaveURL(/.*login/);
  });
  
  test('should allow a doctor to view their schedule and join a call', async ({ page }) => {
    test.skip('Requires authenticated doctor session and seed data', async () => {
      // Navigate to Doctor dashboard
      await page.goto('/dashboard/doctor');
      
      // Should see today's schedule
      await expect(page.locator('text=Today\'s Appointments')).toBeVisible();
      
      // Find an appointment ready to join
      const joinButton = page.locator('text=Join Call').first();
      await expect(joinButton).toBeVisible();
      
      // Click Join Call
      await joinButton.click();
      
      // Should navigate to telemedicine room
      await expect(page).toHaveURL(/.*telemedicine\/room\/[a-zA-Z0-9-]/);
      
      // Wait for room UI to load
      await expect(page.locator('text=End Call')).toBeVisible();
    });
  });
});
