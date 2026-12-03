import fs from 'fs-extra';
import path from 'path-extra';
import { USER_RESOURCES_PATH } from '../common/constants';
import { getLatestVersion } from '../utils/resourcesHelpers';

const FALLBACK_LANGUAGE = 'en';

/**
 * Read one entry from the newest version of a language's lexicon.
 * @param {string} languageId - e.g. 'en', 'es-419'
 * @param {string} lexiconId - 'ugl' or 'uhl'
 * @param {string} entryId
 * @returns {object|undefined} the entry, or undefined if that language has no such lexicon or entry
 */
function readLexiconEntry(languageId, lexiconId, entryId) {
  const lexiconPath = path.join(USER_RESOURCES_PATH, languageId, 'lexicons', lexiconId);

  if (!fs.existsSync(lexiconPath)) {
    return undefined;
  }

  const latestVersionPath = getLatestVersion(lexiconPath);

  if (!latestVersionPath) {
    return undefined;
  }

  const entryPath = path.join(latestVersionPath, 'content', entryId + '.json');
  return fs.existsSync(entryPath) ? fs.readJsonSync(entryPath, 'utf8') : undefined;
}

/**
 * Get a lexicon entry from the gateway language's lexicon if it has the entry, else from English.
 * @param {string} lexiconId - 'ugl' or 'uhl'
 * @param {string} entryId
 * @param {string} [languageId='en'] - gateway language to try first
 * @returns {object} { [lexiconId]: { [entryId]: entry } }; the entry is undefined if no lexicon has it
 */
export function getLexiconData(lexiconId, entryId, languageId = FALLBACK_LANGUAGE) {
  try {
    const languages = (languageId && languageId !== FALLBACK_LANGUAGE) ? [languageId, FALLBACK_LANGUAGE] : [FALLBACK_LANGUAGE];
    let entryData;

    for (const language of languages) {
      entryData = readLexiconEntry(language, lexiconId, entryId);

      if (entryData) {
        break;
      }
    }
    return { [lexiconId]: { [entryId]: entryData } };
  } catch (error) {
    console.error('Error with getLexiconData()s');
    console.error(error);
  }
}

/**
 * Make a getLexiconData(lexiconId, entryId), as tc-ui-toolkit calls it, that looks in the gateway
 * language first.
 * @param {string} languageId - gateway language code
 * @returns {function(string, string): object}
 */
export function getLexiconDataForLanguage(languageId) {
  return (lexiconId, entryId) => getLexiconData(lexiconId, entryId, languageId);
}
