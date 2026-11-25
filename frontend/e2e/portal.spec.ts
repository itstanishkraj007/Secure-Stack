import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PUBLIC_ROUTES = ['/', '/features', '/login', '/accessibility'];

test.describe('Secure Stack Full-Stack Portal & WCAG 2.1 AA Verification', () => {
  test('Public routes load cleanly with zero console/page errors and pass axe-core', async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedResponses: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon')) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    for (const route of PUBLIC_ROUTES) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page.locator('#main-content')).toBeVisible();

      const axeResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      expect(axeResults.violations, `Axe violations on ${route}`).toEqual([]);
    }

    await page.goto('/non-existent-aicte-path', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /404/i })).toBeVisible();

    expect(consoleErrors, 'Console errors on public routes').toEqual([]);
    expect(pageErrors, 'Uncaught page errors').toEqual([]);
    expect(failedResponses, 'Failed network requests').toEqual([]);
  });

  test('Authenticated role switching updates desks and connects to live FastAPI workflows', async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // Sign in as Institution Nodal Desk
    await page.goto('/institution/dashboard', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Security Deposit Register/i })).toBeVisible();

    let axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(axe.violations, 'Axe violations on InstitutionDashboard').toEqual([]);

    // Navigate to FDR Submission & verify APH Clause 1.9 live calculator
    await page.goto('/institution/submit', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /APH Slab Verifier/i })).toBeVisible();
    await page.getByLabel('Campus Land Tenure (Clause 1.9)').selectOption('LEASED');
    await page.getByRole('button', { name: /Verify Statutory Slab/i }).click();
    await expect(page.getByText(/52,50,000/).first()).toBeVisible();

    // Switch role to Regional Scrutiny Officer via Sidebar select -> dashboard must change!
    await page.getByLabel('Active Role Desk').selectOption('SCRUTINY');
    await expect(page).toHaveURL(/\/scrutiny\/queue/);
    await expect(page.getByRole('heading', { name: /Exception & Discrepancy Scrutiny Queue/i })).toBeVisible();

    // Open Flagship Case SCR-2024-089
    await page.goto('/scrutiny/cases/SCR-2024-089', { waitUntil: 'networkidle' });
    await expect(page.getByText(/₹23,75,000/).first()).toBeVisible();
    axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(axe.violations, 'Axe violations on CaseDetail').toEqual([]);

    // Open Form DEF-1 modal & dismiss via Escape
    await page.getByRole('button', { name: /Form DEF-1 Deficit Memo/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Switch role to Clearance Bureau
    await page.getByLabel('Active Role Desk').selectOption('CLEARANCE');
    await expect(page).toHaveURL(/\/clearance/);
    await expect(page.getByRole('heading', { name: /Sequential 5-Gate Release Clearance/i })).toBeVisible();
    await page.getByRole('button', { name: /Compute Clause 2.22 Deduction/i }).click();
    await expect(page.getByText(/Net Sanctioned Release/i)).toBeVisible();

    axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(axe.violations, 'Axe violations on ClearanceHub').toEqual([]);

    // Switch role to Executive Command
    await page.getByLabel('Active Role Desk').selectOption('EXECUTIVE');
    await expect(page).toHaveURL(/\/executive/);
    await expect(page.getByRole('heading', { name: /National Deposit Surveillance/i })).toBeVisible();

    // Switch role to Audit Admin & verify cryptographic chain
    await page.getByLabel('Active Role Desk').selectOption('AUDIT_ADMIN');
    await expect(page).toHaveURL(/\/audit/);
    await expect(page.getByRole('heading', { name: /Tamper-Evident Cryptographic Audit Ledger/i })).toBeVisible();
    await page.getByRole('button', { name: /Verify Entire Chain/i }).click();
    await expect(page.getByText(/blocks.*intact|chain intact/i)).toBeVisible();

    axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(axe.violations, 'Axe violations on AuditLedger').toEqual([]);

    expect(consoleErrors, 'Console errors during role workflow E2E').toEqual([]);
    expect(pageErrors, 'Page errors during role workflow E2E').toEqual([]);
  });
});
