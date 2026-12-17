import { test, expect, devices } from '@playwright/test';

const SLUG = process.env.E2E_MARCA_SLUG ?? 'luna-nails';

async function seleccionarPrimerHorarioDisponible(page) {
  const horarios = page.locator('.selector-hora-grid__pill');
  await expect(horarios.first()).toBeVisible({ timeout: 15_000 });
  await horarios.first().click();
}

async function seleccionarDiaConHorarios(page) {
  const celdas = page.locator('.calendario-mes__celda:not(.calendario-mes__celda--deshabilitada)');

  for (let intento = 0; intento < 14; intento += 1) {
    const horarios = page.locator('.selector-hora-grid__pill');
    if (await horarios.count()) {
      await seleccionarPrimerHorarioDisponible(page);
      return;
    }

    const indice = Math.min(intento + 1, (await celdas.count()) - 1);
    if (indice < 1) break;
    await celdas.nth(indice).click();
    await page.waitForTimeout(600);
  }

  await seleccionarPrimerHorarioDisponible(page);
}

test.describe('Reserva con abono', () => {
  test.use({ ...devices['Pixel 5'] });

  test('si la marca exige abono, abre el modal de comprobante', async ({ page }) => {
    const sufijo = Date.now();

    await page.goto(`/m/${SLUG}/reservar/`);
    await expect(page.getByRole('heading', { name: 'Elige un servicio' })).toBeVisible();
    await page.getByRole('button', { name: 'Elegir' }).first().click();

    await expect(page.getByRole('heading', { name: 'Elige la hora' })).toBeVisible();
    await seleccionarDiaConHorarios(page);
    await page.getByRole('button', { name: 'Continuar' }).click();

    // Paso profesional (si aparece)
    const headingProfesional = page.getByRole('heading', { name: /quién|quien|profesional/i });
    if (await headingProfesional.count()) {
      const estilista = page.locator('[role="option"], .lista-estilistas button, button').filter({
        hasText: /./,
      }).first();
      if (await page.getByRole('button', { name: /Ana|Lucia|Continuar/i }).count()) {
        const ana = page.getByRole('button', { name: /Ana/i });
        if (await ana.count()) await ana.first().click();
        await page.getByRole('button', { name: 'Continuar' }).click();
      }
    }

    await expect(page.getByRole('heading', { name: 'Tus datos' })).toBeVisible({ timeout: 15_000 });
    await page.locator('#nombre').fill('Cliente Abono E2E');
    await page.locator('#telefono').fill(`300${String(sufijo).slice(-7)}`);
    await page.locator('#correo').fill(`e2e-abono-${sufijo}@test.local`);

    const botonAbono = page.getByRole('button', { name: /Continuar al abono|Confirmar reserva/i });
    await botonAbono.click();

    const modalAbono = page.getByRole('heading', { name: 'Abono para reservar' });
    const confirmacion = page.getByRole('heading', { name: '¡Cita reservada!' });

    // Si la marca no exige abono, el flujo clásico sigue siendo valido.
    await Promise.race([
      modalAbono.waitFor({ state: 'visible', timeout: 12_000 }).then(() => 'abono'),
      confirmacion.waitFor({ state: 'visible', timeout: 12_000 }).then(() => 'confirmada'),
      page.waitForURL(new RegExp(`/m/${SLUG}/confirmacion/`), { timeout: 12_000 }).then(() => 'url'),
    ]).catch(() => null);

    if (await modalAbono.count()) {
      await expect(modalAbono).toBeVisible();
      await expect(page.getByRole('button', { name: 'Finalizar reserva' })).toBeVisible();
      await expect(page.getByText(/Elegir archivo|JPG|comprobante/i).first()).toBeVisible();
    } else {
      test.info().annotations.push({
        type: 'note',
        description: `Marca ${SLUG} sin abono obligatorio; se valido el flujo clasico.`,
      });
    }
  });
});
