import { describe, it, expect } from 'vitest';
import { crearMemoria, nombrePantalla } from './memoriaPantallas.js';
import { crearSesion, estadoActual, registrar, reasignar, reiniciar, deshacer, puedeDeshacer, lineas } from './accionesLista.js';

const LIBRE = nombrePantalla('listas');
const NIVEL_1 = nombrePantalla('listas', 1);
const CONFIGURACION = { locales: ['aux'], lista: [3, 5, 7], doble: true };
const conUnPaso = (sesion = crearSesion(CONFIGURACION)) =>
  registrar(sesion, reasignar(estadoActual(sesion), { variable: 'aux' }, { nodo: 'n1' }));

describe('Memoria de pantallas', () => {
  it('distingue la Práctica libre, cada nivel y cada minijuego', () => {
    expect(LIBRE).toBe('listas/libre');
    expect(NIVEL_1).toBe('listas/nivel-1');
    expect(nombrePantalla('pilas-colas', 1)).not.toBe(NIVEL_1);
  });

  it('una pantalla sin usar no tiene nada guardado', () => {
    const memoria = crearMemoria();
    expect(memoria.leer(LIBRE)).toBeNull();
    expect(memoria.ultimaVariante(LIBRE)).toBeNull();
  });

  it('recupera la sesión con su código C y su historial de Deshacer', () => {
    const memoria = crearMemoria();
    memoria.guardar(NIVEL_1, { sesion: conUnPaso() });
    const { sesion } = memoria.leer(NIVEL_1);
    expect(lineas(sesion)).toEqual(['aux = list->head;']);
    expect(puedeDeshacer(sesion)).toBe(true);
    expect(lineas(deshacer(sesion))).toEqual([]);
  });

  it('reiniciar una pantalla no toca las demás', () => {
    const memoria = crearMemoria();
    memoria.guardar(LIBRE, { sesion: conUnPaso() });
    memoria.guardar(NIVEL_1, { sesion: conUnPaso() });
    memoria.guardar(NIVEL_1, { sesion: reiniciar(memoria.leer(NIVEL_1).sesion) });
    expect(lineas(memoria.leer(NIVEL_1).sesion)).toEqual([]);
    expect(lineas(memoria.leer(LIBRE).sesion)).toHaveLength(1);
  });

  it('guarda cada variante por separado y recuerda la última', () => {
    const memoria = crearMemoria();
    memoria.guardar(LIBRE, 'doble a medias', 'doble');
    memoria.guardar(LIBRE, 'simple a medias', 'simple');
    expect(memoria.leer(LIBRE, 'doble')).toBe('doble a medias');
    expect(memoria.leer(LIBRE, 'simple')).toBe('simple a medias');
    expect(memoria.ultimaVariante(LIBRE)).toBe('simple');
  });

  it('dos memorias no comparten nada (cada visita parte de cero)', () => {
    crearMemoria().guardar(LIBRE, 'algo');
    expect(crearMemoria().leer(LIBRE)).toBeNull();
  });
});
