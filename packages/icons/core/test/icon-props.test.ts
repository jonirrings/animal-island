import { describe, expect, it } from 'vite-plus/test';

import {
  BASE_STROKE_WIDTH,
  NAIVE_PALETTE,
  pickStrokeWidth,
  resolveStrokeWidth,
  safeDimension,
  scaleStrokeAttributes,
  scaledStroke,
} from '../src';

describe('safeDimension', () => {
  it('falls back for null and undefined', () => {
    expect(safeDimension(null, 24)).toBe(24);
    expect(safeDimension(undefined, 24)).toBe(24);
  });

  it('keeps zero, which is a legitimate way to hide an icon', () => {
    expect(safeDimension(0, 24)).toBe(0);
  });

  it('falls back for negative and non-finite numbers', () => {
    for (const value of [-1, -10, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(safeDimension(value, 24)).toBe(24);
    }
  });

  it('passes finite numbers through', () => {
    expect(safeDimension(32, 24)).toBe(32);
    expect(safeDimension(2.5, 24)).toBe(2.5);
  });

  it('passes valid strings through unchanged', () => {
    expect(safeDimension('2em', 24)).toBe('2em');
    expect(safeDimension('100%', 24)).toBe('100%');
    expect(safeDimension(' 1em ', 24)).toBe(' 1em ');
  });

  it('treats blank strings as missing', () => {
    for (const value of ['', ' ', '\t', '\n', '   ']) {
      expect(safeDimension(value, 24)).toBe(24);
    }
  });

  it('uses the given fallback, not a hard-coded 24', () => {
    expect(safeDimension(null, 32)).toBe(32);
    expect(safeDimension('', '1em')).toBe('1em');
  });
});

describe('resolveStrokeWidth', () => {
  it('falls back to the base width', () => {
    expect(resolveStrokeWidth(undefined)).toBe(BASE_STROKE_WIDTH);
    expect(resolveStrokeWidth(null)).toBe(BASE_STROKE_WIDTH);
  });

  it('keeps zero, which means no stroke', () => {
    expect(resolveStrokeWidth(0)).toBe(0);
  });

  it('treats numeric strings like numbers', () => {
    expect(resolveStrokeWidth('7')).toBe(7);
    expect(resolveStrokeWidth(' 2.5 ')).toBe(2.5);
  });

  it('falls back for malformed values', () => {
    for (const value of ['abc', '', '   ', '3.5px', -4, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(resolveStrokeWidth(value)).toBe(BASE_STROKE_WIDTH);
    }
  });
});

describe('scaledStroke', () => {
  it('keeps designed widths untouched at the default width', () => {
    const sw = scaledStroke(undefined);
    expect(sw(3.5)).toBe(3.5);
    expect(sw(4)).toBe(4);
    expect(sw(1.5)).toBe(1.5);
  });

  it('doubles every layer at 7 and keeps the hierarchy', () => {
    const sw = scaledStroke(7);
    expect(sw(3.5)).toBe(7);
    expect(sw(4)).toBe(8);
    expect(sw(1.5)).toBe(3);
  });

  it('scales down at 2', () => {
    const sw = scaledStroke(2);
    expect(sw(3.5)).toBeCloseTo(2);
    expect(sw(7)).toBeCloseTo(4);
  });

  it('zeroes every layer at 0', () => {
    expect(scaledStroke(0)(4)).toBe(0);
  });

  it('rounds to two decimals', () => {
    expect(scaledStroke(10)(4)).toBe(11.43);
    expect(scaledStroke(100)(4)).toBe(114.29);
    expect(scaledStroke(0.5)(3.5)).toBe(0.5);
  });

  it('keeps integer multiples exact', () => {
    expect(scaledStroke(7)(3.5)).toBe(7);
    expect(scaledStroke(7)(4)).toBe(8);
  });

  it('treats strings like numbers', () => {
    expect(scaledStroke('7')(4)).toBe(8);
  });

  it('falls back for malformed values', () => {
    for (const value of ['abc', '', '3.5px', -4, Number.NaN, null, undefined]) {
      expect(scaledStroke(value)(4)).toBe(4);
    }
  });
});

describe('NAIVE_PALETTE', () => {
  it('holds the ten inks the icon set is drawn with', () => {
    expect(Object.keys(NAIVE_PALETTE)).toHaveLength(10);
    expect(NAIVE_PALETTE.ink).toBe('#2A2A2A');
  });
});

describe('pickStrokeWidth', () => {
  it('reads both camelCase and kebab-case', () => {
    expect(pickStrokeWidth({ strokeWidth: 7 })).toBe(7);
    expect(pickStrokeWidth({ 'stroke-width': '2' })).toBe('2');
  });

  it('prefers camelCase when both are present', () => {
    expect(pickStrokeWidth({ strokeWidth: 7, 'stroke-width': 2 })).toBe(7);
  });

  it('returns undefined when absent', () => {
    expect(pickStrokeWidth({})).toBeUndefined();
  });
});

describe('scaleStrokeAttributes', () => {
  it('returns the same object at factor 1, so the default output is untouched', () => {
    const attributes = { 'stroke-width': '1.8' };
    expect(scaleStrokeAttributes(attributes, 1)).toBe(attributes);
  });

  it('scales kebab-case and camelCase widths', () => {
    expect(scaleStrokeAttributes({ 'stroke-width': '1.8' }, 2)['stroke-width']).toBe('3.6');
    expect(scaleStrokeAttributes({ strokeWidth: '4' }, 2)['strokeWidth']).toBe('8');
  });

  it('leaves non-numeric widths and other attributes alone', () => {
    expect(scaleStrokeAttributes({ 'stroke-width': 'thin', fill: '#fff' }, 2)).toEqual({
      'stroke-width': 'thin',
      fill: '#fff',
    });
  });

  it('does not mutate the input', () => {
    const attributes = { 'stroke-width': '1.8' };
    scaleStrokeAttributes(attributes, 2);
    expect(attributes['stroke-width']).toBe('1.8');
  });

  it('rounds to two decimals', () => {
    expect(scaleStrokeAttributes({ 'stroke-width': '1.5' }, 7 / 3.5)['stroke-width']).toBe('3');
  });
});
