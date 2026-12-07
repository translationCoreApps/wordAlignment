import fs from 'fs-extra';
import path from 'path-extra';
import { USER_RESOURCES_PATH } from '../common/constants';
import { getLatestVersion } from '../utils/resourcesHelpers';

const FALLBACK_LANGUAGE = 'en';

/**
 * Get the folder of the newest version of a language's lexicon.
 * @param {string} languageId - e.g. 'en', 'es-419'
 * @param {string} lexiconId - 'ugl' or 'uhl'
 * @returns {string|undefined} the version folder, or undefined if that language has no such lexicon
 */
function getLatestLexiconPath(languageId, lexiconId) {
  const lexiconPath = path.join(USER_RESOURCES_PATH, languageId, 'lexicons', lexiconId);

  if (!fs.existsSync(lexiconPath)) {
    return undefined;
  }
  return getLatestVersion(lexiconPath) || undefined;
}

/**
 * Read one entry from the newest version of a language's lexicon.
 * @param {string} languageId - e.g. 'en', 'es-419'
 * @param {string} lexiconId - 'ugl' or 'uhl'
 * @param {string} entryId
 * @returns {object|undefined} the entry, or undefined if that language has no such lexicon or entry
 */
function readLexiconEntry(languageId, lexiconId, entryId) {
  const latestVersionPath = getLatestLexiconPath(languageId, lexiconId);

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

// config.json contents by lexicon version folder, so each is read once per session
let lexiconConfigCache = {};

/**
 * Forget the cached lexicon configs (for tests).
 */
export function clearLexiconConfigCache() {
  lexiconConfigCache = {};
}

/**
 * Read the display settings in config.json at the root of the newest version of a language's lexicon.
 * @param {string} languageId - gateway language code, e.g. 'es-419'
 * @param {string} lexiconId - 'ugl' or 'uhl'
 * @returns {{font: string, fontSize: number}|{}} the settings given, or {} if there is no lexicon or config.json
 *   or it can't be read
 */
export function readLexiconConfig(languageId, lexiconId) {
  if (!languageId) {
    return {};
  }

  const latestVersionPath = getLatestLexiconPath(languageId, lexiconId);

  if (!latestVersionPath) {
    return {};
  }

  if (!lexiconConfigCache[latestVersionPath]) {
    const configPath = path.join(latestVersionPath, 'config.json');
    const config = {};

    if (fs.existsSync(configPath)) {
      try {
        const { font, fontSize } = fs.readJsonSync(configPath) || {};

        if (font !== undefined) {
          config.font = font;
        }

        if (fontSize !== undefined) {
          config.fontSize = fontSize;
        }
      } catch (error) {
        console.warn(`readLexiconConfig() - could not read ${configPath}`, error);
      }
    }
    lexiconConfigCache[latestVersionPath] = config;
  }
  return lexiconConfigCache[latestVersionPath];
}

/**
 * Get the lexiconConfigs prop that tc-ui-toolkit's ScripturePane and WordLexiconDetails take.
 * @param {string} languageId - gateway language code
 * @param {string} direction - gateway language direction, 'ltr' or 'rtl'
 * @returns {{ugl: object, uhl: object}} each lexicon's { font, fontSize } from its config.json, plus direction
 */
export function getLexiconConfigsForLanguage(languageId, direction) {
  return {
    ugl: { ...readLexiconConfig(languageId, 'ugl'), direction },
    uhl: { ...readLexiconConfig(languageId, 'uhl'), direction },
  };
}
