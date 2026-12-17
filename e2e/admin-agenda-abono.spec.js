import { test, expect, devices } from '@playwright/test';

const CORREO = process.env.E2E_ADMIN_CORREO ?? 'admin@lunanails.test';
const CONTRASENA = process.env.E2E_ADMIN_CONTRASENA ?? 'Admin123!';

test.describe('Agenda admin y abono', () => {
  test.use({ ...devices['Pixel 5'] });

  test('entra a agenda y puede abrir comprobante si hay pendiente de abono', async ({ page }) => {
    await page.goto('/admin/');
    await page.locator('#correo').fill(CORREO);
    await page.locator('#contrasena').fill(CONTRASENA);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page).toHaveURL(/\/admin\/panel\/?$/);

    await page.goto('/admin/agenda/');
    await expect(page.getByRole('heading', { name: 'Agenda' })).toBeVisible({ timeout: 15_000 });

    const enlaceComprobante = page.getByRole('button', { name: /Ver comprobante de abono/i });
    if (await enlaceComprobante.count()) {
      await enlaceComprobante.first().click();
      await expect(page.getByRole('heading', { name: /Comprobante de abono/i })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Validar abono' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Rechazar abono' })).toBeVisible();
      await page.getByRole('button', { name: 'Cerrar' }).first().click();
    } else {
      // Sin citas pendientes de abono el panel igualmente debe ser usable.
      await expect(page.getByRole('button', { name: /Dia|Semana/i }).first()).toBeVisible();
      test.info().annotations.push({
        type: 'note',
        description: 'No habia citas esperando abono en la agenda demo.',
      });
    }
  });
});
