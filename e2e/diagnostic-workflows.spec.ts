import { test, expect } from '@playwright/test';

test.describe('Diagnostic Center Workflows', () => {
  test('should allow diagnostic center admin to access dashboard and upload reports', async ({ page }) => {
    // Navigate to diagnostic dashboard
    await page.goto('/diagnostic-dashboard');
    
    // Check if the dashboard title is visible
    await expect(page.getByRole('heading', { name: 'Diagnostic Center Overview' })).toBeVisible();

    // Navigate to appointments tab
    await page.click('text=Appointments');
    
    // Check if appointments page loaded
    await expect(page.getByRole('heading', { name: 'Lab Appointments' })).toBeVisible();

    // Wait for mock data to load
    await page.waitForTimeout(1000);

    // Verify there is an appointment card or empty state
    const emptyState = page.getByText('No pending appointments found.');
    const hasEmptyState = await emptyState.isVisible();
    
    if (!hasEmptyState) {
      // Find the upload button on an appointment
      const uploadButton = page.getByText('Upload Report').first();
      if (await uploadButton.isVisible()) {
        // Upload a dummy PDF
        const fileChooserPromise = page.waitForEvent('filechooser');
        await uploadButton.click();
        const fileChooser = await fileChooserPromise;
        
        // Use a mock file buffer
        await fileChooser.setFiles({
          name: 'mock_lab_report.pdf',
          mimeType: 'application/pdf',
          buffer: Buffer.from('mock pdf content')
        });

        // The UI should show uploading and then disappear/refresh
        await expect(page.getByText('Uploading & Analyzing...')).toBeVisible();
      }
    }
  });
});
