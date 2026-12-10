import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { ScripturePane } from 'tc-ui-toolkit';
import { getAvailableScripturePaneSelections } from '../utils/resourcesHelpers';
import {
  getContextId,
  getGatewayLanguageDirection,
  getSelections,
} from '../state/selectors';
import { getLexiconConfigsForLanguage, getLexiconDataForLanguage } from '../utils/lexiconHelpers';

const ScripturePaneContainer = (props) => {
  const {
    tc: {
      showPopover,
      setToolSettings,
      projectDetailsReducer,
      makeSureBiblesLoadedForTool,
      resourcesReducer: { bibles },
      settingsReducer: { toolsSettings },
      gatewayLanguageCode,
    },
    contextId,
    translate,
    selections,
    editTargetVerse,
    handleModalOpen,
    complexScriptFonts,
    addObjectPropertyToManifest,
    autoOpenExpandedScripturePane,
    gatewayLanguageDirection,
  } = props;
  // lexicon popups use the gateway language's lexicon, falling back to English for each entry
  const getLexiconData = useMemo(() => getLexiconDataForLanguage(gatewayLanguageCode), [gatewayLanguageCode]);
  // font, size and direction for the gateway language's lexicon text in the lexicon popover
  const lexiconConfigs = useMemo(
    () => getLexiconConfigsForLanguage(gatewayLanguageCode, gatewayLanguageDirection),
    [gatewayLanguageCode, gatewayLanguageDirection]);

  const currentPaneSettings = (toolsSettings && toolsSettings.ScripturePane)
    ? toolsSettings.ScripturePane.currentPaneSettings
    : [];

  // build the title
  const { target_language, project } = projectDetailsReducer.manifest;
  let expandedScripturePaneTitle = project.name;

  if (target_language && target_language.book && target_language.book.name) {
    expandedScripturePaneTitle = target_language.book.name;
  }

  if (Object.keys(bibles).length > 0 && contextId) {
    return (
      <ScripturePane
        autoOpenExpandedScripturePane={autoOpenExpandedScripturePane}
        currentPaneSettings={currentPaneSettings}
        contextId={contextId}
        bibles={bibles}
        expandedScripturePaneTitle={expandedScripturePaneTitle}
        showPopover={showPopover}
        editTargetVerse={editTargetVerse}
        projectDetailsReducer={projectDetailsReducer}
        translate={translate}
        getLexiconData={getLexiconData}
        lexiconConfigs={lexiconConfigs}
        selections={selections}
        setToolSettings={setToolSettings}
        handleModalOpen={handleModalOpen}
        complexScriptFonts={complexScriptFonts}
        addObjectPropertyToManifest={addObjectPropertyToManifest}
        getAvailableScripturePaneSelections={(resourceList) => {
          getAvailableScripturePaneSelections(resourceList, contextId, bibles);
        }}
        makeSureBiblesLoadedForTool={() => makeSureBiblesLoadedForTool(contextId)}
      />
    );
  } else {
    return <div/>;
  }
};

ScripturePaneContainer.propTypes = {
  contextId: PropTypes.object,
  handleModalOpen: PropTypes.func,
  translate: PropTypes.func.isRequired,
  editTargetVerse: PropTypes.func.isRequired,
  complexScriptFonts: PropTypes.object.isRequired,
  tc: PropTypes.shape({
    settingsReducer: PropTypes.object.isRequired,
    resourcesReducer: PropTypes.object.isRequired,
    projectDetailsReducer: PropTypes.object.isRequired,
    showPopover: PropTypes.func.isRequired,
    setToolSettings: PropTypes.func.isRequired,
    makeSureBiblesLoadedForTool: PropTypes.func.isRequired,
    gatewayLanguageCode: PropTypes.string,
  }).isRequired,
  autoOpenExpandedScripturePane: PropTypes.number, // expanded SP is opened if this changes value
  gatewayLanguageDirection: PropTypes.string,
};

ScripturePaneContainer.defaultProps = { handleModalOpen: () => {} };

const mapStateToProps = (state, ownProps) => ({
  contextId: getContextId(state),
  selections: getSelections(state),
  addObjectPropertyToManifest: ownProps.tc.addObjectPropertyToManifest,
  gatewayLanguageDirection: getGatewayLanguageDirection(ownProps),
});

export default connect( mapStateToProps )(ScripturePaneContainer);
