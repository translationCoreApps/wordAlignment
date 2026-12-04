/* eslint-env jest */
import path from 'path-extra';
import fs from 'fs-extra';
import { getLexiconData, getLexiconDataForLanguage } from '../lexiconHelpers';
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
