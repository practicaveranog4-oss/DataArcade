import { describe, it, expect } from 'vitest';
import { ubicarBoton } from './ubicarBoton.js';

const tablero = { x: 0, y: 0, w: 600, h: 400 };
const boton = { x: 200, y: 100, w: 150, h: 44 };
const cruza = (p, o) => p.x < o.x + o.w && p.x + 150 > o.x && p.y < o.y + o.h && p.y + 44 > o.y;

describe('ubicarBoton (MVP-28)', () => {
  it('si nada estorba, queda en su lugar', () => {
    expect(ubicarBoton(boton, [], [tablero])).toEqual({ x: 200, y: 100 });
  });

  it('si taparía un nodo, va al lugar libre más cercano', () => {
    const nodo = { x: 220, y: 130, w: 160, h: 56 };
    const p = ubicarBoton(boton, [nodo], [tablero]);
    expect(cruza(p, nodo)).toBe(false);
    expect(p).toEqual({ x: 200, y: 76 });
  });

  it('esquiva varios obstáculos a la vez', () => {
    const cajas = [{ x: 0, y: 60, w: 600, h: 30 }, { x: 150, y: 120, w: 160, h: 56 }, { x: 320, y: 120, w: 160, h: 56 }];
    const p = ubicarBoton(boton, cajas, [tablero]);
    expect(cajas.some((c) => cruza(p, c))).toBe(false);
  });

  it('prefiere lo visible y, si ahí no cabe, usa el resto del tablero', () => {
    const visible = { x: 0, y: 0, w: 300, h: 400 };
    expect(ubicarBoton(boton, [], [visible, tablero])).toEqual({ x: 150, y: 100 });
    expect(ubicarBoton(boton, [visible], [visible, tablero]).x).toBeGreaterThanOrEqual(304);
  });

  it('sin ningún lugar libre, queda en el preferido sin salirse', () => {
    expect(ubicarBoton({ ...boton, x: 580 }, [tablero], [tablero])).toEqual({ x: 450, y: 100 });
  });
});
