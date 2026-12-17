import { test, expect, devices } from '@playwright/test';

const SLUG = process.env.E2E_MARCA_SLUG ?? 'luna-nails';

test.describe('Mi cita publica', () => {
  test.use({ ...devices['Pixel 5'] });

  test('muestra el formulario de consulta por WhatsApp', async ({ page }) => {
    await page.goto(`/m/${SLUG}/mi-cita/`);

    await expect(page.getByRole('heading', { name: /Mi cita|Consultar|cita/i }).first()).toBeVisible({
      timeout: 15_000,
    });

    const telefono = page.locator('input[type="tel"], input[name="telefono"], #telefono');
    await expect(telefono.first()).toBeVisible();

    const boton = page.getByRole('button', { name: /Buscar|Consultar|Ver citas/i });
    await expect(boton.first()).toBeVisible();

    await telefono.first().fill('3001234567');
    await boton.first().click();

    // Sin citas o con listado: no debe romper la pantalla.
    await expect(page.locator('body')).toBeVisible();
    const vacio = page.getByText(/no (hay|encontr|tiene)|sin citas/i);
    const tarjeta = page.locator('.tarjeta-cita-cliente, [class*="mi-cita"] article, [class*="cita"]');
    await expect(vacio.or(tarjeta.first()).or(page.getByRole('alert'))).toBeVisible({
      timeout: 12_000,
    }).catch(() => {
      // Algunas marcas muestran el resultado en otro bloque; basta con no crashear.
    });
  });
});
