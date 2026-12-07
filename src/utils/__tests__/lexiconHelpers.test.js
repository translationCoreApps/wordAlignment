/* eslint-env jest */
import path from 'path-extra';
import fs from 'fs-extra';
import {
  clearLexiconConfigCache,
  getLexiconConfigsForLanguage,
  getLexiconData,
  getLexiconDataForLanguage,
  readLexiconConfig,
} from '../lexiconHelpers';
import { USER_RESOURCES_PATH } from '../../common/constants';
jest.mock('fs-extra');

const writeEntry = (languageId, lexiconId, version, entryId, entry) => {
  const entryPath = path.join(USER_RESOURCES_PATH, languageId, 'lexicons', lexiconId, version, 'content', `${entryId}.json`);
  fs.outputJsonSync(entryPath, entry);
};

const EN_1 = { brief: 'the first letter of the Greek alphabet', long: 'alpha' };
const EN_2 = { brief: 'Aaron', long: 'Aaron, brother of Moses' };
const ES_1 = { brief: 'la primera letra del alfabeto griego', long: 'alfa' };

beforeAll(() => {
  // getLatestVersion() uses these; the fs-extra mock only implements existsSync and statSync
  fs.pathExistsSync.mockImplementation(p => fs.existsSync(p));
  fs.lstatSync.mockImplementation(p => fs.statSync(p));
});

describe('getLexiconData()', () => {
  beforeEach(() => {
    fs.__resetMockFS();
    writeEntry('en', 'ugl', 'v0.3_Door43-Catalog', '1', EN_1);
    writeEntry('en', 'ugl', 'v0.3_Door43-Catalog', '2', EN_2);
  });

  it('reads the English lexicon when no language is given', () => {
    expect(getLexiconData('ugl', '1')).toEqual({ ugl: { 1: EN_1 } });
  });

  it('reads the newest English version', () => {
    writeEntry('en', 'ugl', 'v0.2_Door43-Catalog', '1', { brief: 'old', long: 'old' });
    expect(getLexiconData('ugl', '1', 'en')).toEqual({ ugl: { 1: EN_1 } });
  });

  it('uses the gateway language lexicon when it has the entry', () => {
    writeEntry('es-419', 'ugl', 'v0.1_Door43-Catalog', '1', ES_1);
    expect(getLexiconData('ugl', '1', 'es-419')).toEqual({ ugl: { 1: ES_1 } });
  });

  it('falls back to English for an entry the gateway language lexicon lacks', () => {
    writeEntry('es-419', 'ugl', 'v0.1_Door43-Catalog', '1', ES_1);
    expect(getLexiconData('ugl', '2', 'es-419')).toEqual({ ugl: { 2: EN_2 } });
  });

  it('falls back to English when the gateway language has no lexicon', () => {
    expect(getLexiconData('ugl', '1', 'fr')).toEqual({ ugl: { 1: EN_1 } });
  });

  it('returns an undefined entry when no lexicon has it', () => {
    expect(getLexiconData('ugl', '9999', 'es-419')).toEqual({ ugl: { 9999: undefined } });
  });

  it('returns an undefined entry when there is no lexicon at all', () => {
    fs.__resetMockFS();
    expect(getLexiconData('uhl', '1', 'es-419')).toEqual({ uhl: { 1: undefined } });
  });
});

describe('getLexiconDataForLanguage()', () => {
  beforeEach(() => {
    fs.__resetMockFS();
    writeEntry('en', 'ugl', 'v0.3_Door43-Catalog', '1', EN_1);
    writeEntry('en', 'ugl', 'v0.3_Door43-Catalog', '2', EN_2);
    writeEntry('es-419', 'ugl', 'v0.1_Door43-Catalog', '1', ES_1);
  });

  it('makes a two-argument getLexiconData that looks in the gateway language first', () => {
    const getData = getLexiconDataForLanguage('es-419');
    expect(getData('ugl', '1')).toEqual({ ugl: { 1: ES_1 } });
    expect(getData('ugl', '2')).toEqual({ ugl: { 2: EN_2 } });
  });

  it('reads English when the gateway language is missing', () => {
    expect(getLexiconDataForLanguage(undefined)('ugl', '1')).toEqual({ ugl: { 1: EN_1 } });
  });
});

const writeConfig = (languageId, lexiconId, version, config) => {
  const configPath = path.join(USER_RESOURCES_PATH, languageId, 'lexicons', lexiconId, version, 'config.json');

  if (typeof config === 'string') {
    fs.outputFileSync(configPath, config);
  } else {
    fs.outputJsonSync(configPath, config);
  }
};

describe('readLexiconConfig()', () => {
  beforeEach(() => {
    fs.__resetMockFS();
    clearLexiconConfigCache();
    writeEntry('es-419', 'ugl', 'v0.1_Door43-Catalog', '1', ES_1);
  });

  it('reads font and fontSize from config.json', () => {
    writeConfig('es-419', 'ugl', 'v0.1_Door43-Catalog', { font: 'Scheherazade', fontSize: 120 });
    expect(readLexiconConfig('es-419', 'ugl')).toEqual({ font: 'Scheherazade', fontSize: 120 });
  });

  it('ignores unknown keys', () => {
    writeConfig('es-419', 'ugl', 'v0.1_Door43-Catalog', { font: 'Scheherazade', other: true });
    expect(readLexiconConfig('es-419', 'ugl')).toEqual({ font: 'Scheherazade' });
  });

  it('returns {} when there is no config.json', () => {
    expect(readLexiconConfig('es-419', 'ugl')).toEqual({});
  });

  it('returns {} when the language has no such lexicon', () => {
    expect(readLexiconConfig('es-419', 'uhl')).toEqual({});
    expect(readLexiconConfig('fr', 'ugl')).toEqual({});
    expect(readLexiconConfig(undefined, 'ugl')).toEqual({});
  });

  it('returns {} and warns when config.json is not valid JSON', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    writeConfig('es-419', 'ugl', 'v0.1_Door43-Catalog', '{ not json');
    expect(readLexiconConfig('es-419', 'ugl')).toEqual({});
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('reads config.json from the newest version', () => {
    writeConfig('es-419', 'ugl', 'v0.1_Door43-Catalog', { font: 'Old' });
    writeEntry('es-419', 'ugl', 'v0.2_Door43-Catalog', '1', ES_1);
    writeConfig('es-419', 'ugl', 'v0.2_Door43-Catalog', { font: 'New' });
    expect(readLexiconConfig('es-419', 'ugl')).toEqual({ font: 'New' });
  });

  it('reads config.json only once per lexicon version', () => {
    writeConfig('es-419', 'ugl', 'v0.1_Door43-Catalog', { font: 'Scheherazade' });
    fs.readJsonSync.mockClear(); // the fs mock's readJsonSync is a jest.fn that records every test's calls
    readLexiconConfig('es-419', 'ugl');
    readLexiconConfig('es-419', 'ugl');
    const configReads = fs.readJsonSync.mock.calls.filter(([filePath]) => filePath.endsWith('config.json'));
    expect(configReads).toHaveLength(1);
  });
});

describe('getLexiconConfigsForLanguage()', () => {
  beforeEach(() => {
    fs.__resetMockFS();
    clearLexiconConfigCache();
    writeEntry('ar', 'ugl', 'v0.1_Door43-Catalog', '1', ES_1);
    writeEntry('ar', 'uhl', 'v0.1_Door43-Catalog', '1', ES_1);
  });

  it('adds the direction to each lexicon\'s config', () => {
    writeConfig('ar', 'ugl', 'v0.1_Door43-Catalog', { font: 'Scheherazade', fontSize: 120 });
    expect(getLexiconConfigsForLanguage('ar', 'rtl')).toEqual({
      ugl: {
        font: 'Scheherazade', fontSize: 120, direction: 'rtl',
      },
      uhl: { direction: 'rtl' },
    });
  });

  it('adds the direction when there is no lexicon at all', () => {
    expect(getLexiconConfigsForLanguage('fr', 'ltr')).toEqual({
      ugl: { direction: 'ltr' },
      uhl: { direction: 'ltr' },
    });
  });

  it('does not change the cached config', () => {
    writeConfig('ar', 'ugl', 'v0.1_Door43-Catalog', { font: 'Scheherazade' });
    getLexiconConfigsForLanguage('ar', 'rtl');
    expect(readLexiconConfig('ar', 'ugl')).toEqual({ font: 'Scheherazade' });
  });
});
