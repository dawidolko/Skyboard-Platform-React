/*
 * Unit tests for the OurAirports RFC-4180 CSV parser and shape assertions.
 */
import { describe, expect, it } from 'vitest';
import { assertShape, parseCsv, parseCsvLine } from '../scripts/fetch/lib/csv.mjs';

describe('OurAirports CSV parser', () => {
  it('parses quoted fields, escaped quotes and UTF-8 BOM cleanly', () => {
    const line = '1,"EPWA","Warsaw ""Chopin"" Airport",52.1657,20.9671';
    expect(parseCsvLine(line)).toEqual([
      '1',
      'EPWA',
      'Warsaw "Chopin" Airport',
      '52.1657',
      '20.9671',
    ]);

    const csv =
      '\uFEFFident,name,iso_country\r\nEPWA,"Warsaw Chopin",PL\r\nEPKK,"Kraków, Balice",PL\r\n';
    const rows = parseCsv(csv);
    expect(rows).toEqual([
      { ident: 'EPWA', name: 'Warsaw Chopin', iso_country: 'PL' },
      { ident: 'EPKK', name: 'Kraków, Balice', iso_country: 'PL' },
    ]);
    expect(() => assertShape(false, 'empty')).toThrow(/Upstream data shape error/);
  });
});
