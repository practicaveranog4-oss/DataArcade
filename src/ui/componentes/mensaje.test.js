import { describe, it, expect } from 'vitest';
import { htmlMensaje, esc } from './mensaje.js';

describe('htmlMensaje', () => {
  it('arma título, textos, lista y un enlace externo seguro', () => {
    const html = htmlMensaje({
      tipo: 'exito',
      titulo: '¡Felicidades!',
      textos: ['Texto'],
      lista: ['uno', 'dos'],
      acciones: [{ texto: 'Prográmalo en IDE C', href: 'https://ejemplo.cl/?ej=a&b', externo: true }],
    });
    expect(html).toContain('<p class="mensaje-titulo"><span class="mensaje-icono" aria-hidden="true">★</span><span>¡Felicidades!</span></p>');
    expect(html).toContain('<ul class="mensaje-lista"><li>uno</li><li>dos</li></ul>');
    expect(html).toContain('href="https://ejemplo.cl/?ej=a&amp;b" target="_blank" rel="noopener noreferrer"');
    expect(html).toContain('(se abre en otra pestaña)');
  });

  it('sin título, el primer texto lleva el ícono', () => {
    expect(htmlMensaje({ tipo: 'error', textos: ['Mal'] })).toBe(
      '<p class="mensaje-titulo-suave"><span class="mensaje-icono" aria-hidden="true">✗</span><span>Mal</span></p>',
    );
  });

  it('esc escapa HTML', () => {
    expect(esc('<a href="x">&\'')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
  });
});
