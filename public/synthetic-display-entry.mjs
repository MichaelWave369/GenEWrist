import {mountSyntheticPanel} from "./synthetic-display/panel.mjs";
mountSyntheticPanel(document.getElementById("synthetic-display-panel"),{
  closeSource:document.getElementById("settings-dialog"),
  resetSources:[document.getElementById("reset-button")]
});
