import { test, expect } from '@playwright/test';

test.describe('Prescription Checkout Flow', () => {
  test('should protect checkout routes from unauthorized access', async ({ page }) => {
    // Unauthenticated user should be redirected to login
    await page.goto('/checkout/test-appt-123');
    await expect(page).toHaveURL(/.*login/);
  });
  
  test('should allow a patient to complete checkout for a pending appointment', async ({ page }) => {
    // Note: Requires authenticated session and seeded database.
    test.skip('Requires authenticated session and seed data', async () => {
      // Navigate to Telemedicine dashboard
      await page.goto('/dashboard/telemedicine');
      
      // Find an appointment with a 'Pay Now' button
      const payButton = page.locator('text=Pay Now').first();
      await expect(payButton).toBeVisible();
      
      // Click Pay Now
      await payButton.click();
      
      // Should navigate to checkout page
      await expect(page).toHaveURL(/.*checkout\/[a-zA-Z0-9-]/);
      
      // Wait for checkout UI to load
      await expect(page.locator('text=Complete Payment')).toBeVisible();
      
      // Complete mock payment
      await page.click('button:has-text("Pay with UPI")');
      await page.fill('input[placeholder="Enter 12-digit UTR"]', '123456789012');
      await page.click('button:has-text("Submit Payment")');
      
      // Should redirect back to telemedicine dashboard upon success
      await expect(page).toHaveURL(/.*dashboard\/telemedicine/);
      
      // The appointment should now have a 'Join Call' button instead of 'Pay Now'
      await expect(page.locator('text=Join Call').first()).toBeVisible();
    });
  });
});
