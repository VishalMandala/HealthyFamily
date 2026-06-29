import { test, expect } from '@playwright/test';

test.describe('Patient Onboarding and Flow', () => {
  test('should allow a user to navigate to the landing page and click login', async ({ page }) => {
    await page.goto('/');
    
    // Expect the title to contain "HealthyFamily" or similar
    await expect(page).toHaveTitle(/HealthyFamily|Home/);

    // Look for a login or get started button
    const getStartedButton = page.locator('text=Get Started').first();
    if (await getStartedButton.isVisible()) {
      await getStartedButton.click();
      await expect(page).toHaveURL(/.*login|.*register/);
    }
  });

  test('should fail to access dashboard without login', async ({ page }) => {
    // Attempting to go directly to dashboard should redirect to login
    await page.goto('/dashboard');
    
    // Check if redirected to login
    await expect(page).toHaveURL(/.*login/);
  });
});
