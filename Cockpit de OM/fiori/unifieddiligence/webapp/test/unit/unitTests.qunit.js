/* global QUnit */
QUnit.config.autostart = false;

sap.ui.getCore().attachInit(function () {
	"use strict";

	sap.ui.require([
		"UnifiedDiligence/OM-Cockpit-UnifiedDiligence/test/unit/AllTests"
	], function () {
		QUnit.start();
	});
});