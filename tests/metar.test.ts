/*
 * Tests for the METAR reader: wind, visibility, weather, clouds, temperatures, pressure and the
 * trend in Polish and English, and the gendered Polish weather words.
 */
import { describe, expect, it } from 'vitest';
import { readMetar } from '../src/lib/metar';

const text = (raw: string, locale: 'pl' | 'en') =>
  Object.fromEntries(readMetar(raw, locale).map((line) => [line.label, line.text]));

describe('readMetar', () => {
  it('reads a CAVOK report in Polish', () => {
    const lines = text('METAR EPWA 012300Z 18003KT 160V220 CAVOK M07/M09 Q1033 NOSIG', 'pl');
    expect(lines['Wiatr']).toBe('z kierunku 180°, 3 kt');
    expect(lines['Zmienny kierunek']).toBe('od 160° do 220°');
    expect(lines['Widzialność']).toContain('CAVOK');
    expect(lines['Temperatura i punkt rosy']).toBe('-7°C, punkt rosy -9°C');
    expect(lines['Ciśnienie (QNH)']).toBe('1033 hPa');
    expect(lines['Prognoza na 2 godziny']).toBe('bez istotnych zmian (NOSIG)');
  });

  it('reads weather and clouds with Polish genders', () => {
    const lines = text(
      'METAR EPKK 012300Z 24012G25KT 2500 -FZDZ BR BKN004 OVC010CB M01/M02 Q1012',
      'pl',
    );
    expect(lines['Wiatr']).toBe('z kierunku 240°, 12 kt, w porywach 25 kt');
    expect(lines['Widzialność']).toBe('2,5 km');
    expect(lines['Zjawiska']).toBe('słaba marznąca mżawka, zamglenie');
    expect(lines['Chmury']).toContain('poprzerywane na 400 ft');
    expect(lines['Chmury']).toContain('(cumulonimbus)');
  });

  it('reads US groups in English', () => {
    const lines = text('METAR KJFK 012351Z 31010KT 10SM TSRA FEW250 05/M03 A3012', 'en');
    expect(lines['Weather']).toBe('thunderstorm with rain');
    expect(lines['Visibility']).toBe('16.1 km');
    expect(lines['Pressure (QNH)']).toContain('inHg');
  });
});
