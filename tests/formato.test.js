'use strict';

const {
  formatearNombre,
  formatearCreditos,
  formatearCiclo,
  formatearTipo,
  resumenCurso,
  totalCreditos,
  agruparPorCiclo,
  ordenarPorCreditos,
  listaRequisitos,
} = require('../src/util/formato');

describe('formato – formatearNombre', () => {
  test('capitaliza la primera letra de cada palabra', () => {
    expect(formatearNombre('programación avanzada')).toBe('Programación Avanzada');
  });

  test('convierte mayúsculas a título', () => {
    expect(formatearNombre('CÁLCULO')).toBe('Cálculo');
  });
});

describe('formato – formatearCreditos', () => {
  test('muestra un decimal y la etiqueta créditos', () => {
    expect(formatearCreditos(5)).toBe('5.0 créditos');
  });

  test('respeta decimales existentes', () => {
    expect(formatearCreditos(3.5)).toBe('3.5 créditos');
  });
});

describe('formato – formatearCiclo', () => {
  test('devuelve Ciclo N para un número', () => {
    expect(formatearCiclo(6)).toBe('Ciclo 6');
  });

  test('devuelve Electivo para null', () => {
    expect(formatearCiclo(null)).toBe('Electivo');
  });

  test('devuelve Electivo para undefined', () => {
    expect(formatearCiclo(undefined)).toBe('Electivo');
  });
});

describe('formato – formatearTipo', () => {
  test('capitaliza obligatorio', () => {
    expect(formatearTipo('obligatorio')).toBe('Obligatorio');
  });

  test('devuelve Electivo para cualquier otro valor', () => {
    expect(formatearTipo('electivo')).toBe('Electivo');
    expect(formatearTipo('otro')).toBe('Electivo');
  });
});

describe('formato – resumenCurso', () => {
  test('combina id, nombre y créditos', () => {
    const curso = { id: '1INF25', name: 'Programación 1', credits: 5 };
    expect(resumenCurso(curso)).toBe('1INF25 · Programación 1 · 5.0 créditos');
  });
});

describe('formato – totalCreditos', () => {
  test('suma los créditos de todos los cursos', () => {
    const cursos = [{ credits: 5 }, { credits: 3.5 }, { credits: 2 }];
    expect(totalCreditos(cursos)).toBeCloseTo(10.5);
  });

  test('devuelve 0 con arreglo vacío', () => {
    expect(totalCreditos([])).toBe(0);
  });
});

describe('formato – agruparPorCiclo', () => {
  test('agrupa cursos por ciclo formateado', () => {
    const cursos = [
      { id: 'B', name: 'B', credits: 3, cycle: 5, type: 'obligatorio' },
      { id: 'A', name: 'A', credits: 4, cycle: 5, type: 'obligatorio' },
      { id: 'C', name: 'C', credits: 2, cycle: null, type: 'electivo' },
    ];
    const grupos = agruparPorCiclo(cursos);
    expect(Object.keys(grupos)).toEqual(expect.arrayContaining(['Ciclo 5', 'Electivo']));
    // dentro del ciclo, ordenados por id
    expect(grupos['Ciclo 5'].map((c) => c.id)).toEqual(['A', 'B']);
  });
});

describe('formato – ordenarPorCreditos', () => {
  test('ordena de mayor a menor créditos y por id ascendente en empate', () => {
    const cursos = [
      { id: 'B', credits: 3 },
      { id: 'A', credits: 5 },
      { id: 'C', credits: 3 },
    ];
    const ordenados = ordenarPorCreditos(cursos);
    expect(ordenados.map((c) => c.id)).toEqual(['A', 'B', 'C']);
  });
});

describe('formato – listaRequisitos', () => {
  test('une los códigos ordenados con coma', () => {
    expect(listaRequisitos(['1MAT10', '1INF25'])).toBe('1INF25, 1MAT10');
  });

  test('devuelve Sin requisitos para arreglo vacío', () => {
    expect(listaRequisitos([])).toBe('Sin requisitos');
  });
});
