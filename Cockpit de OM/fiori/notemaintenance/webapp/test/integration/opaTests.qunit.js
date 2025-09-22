/* global QUnit */
QUnit.config.autostart = false;

sap.ui.getCore().attachInit(function () {
	"use strict";

	sap.ui.require([
		"NoteMaintenance/OM-Cockpit-NoteMaintenance/test/integration/AllJourneys"
	], function () {
		QUnit.start();
	});
});