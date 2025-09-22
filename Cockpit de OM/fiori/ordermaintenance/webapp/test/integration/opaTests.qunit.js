/* global QUnit */
QUnit.config.autostart = false;

sap.ui.getCore().attachInit(function () {
	"use strict";

	sap.ui.require([
		"OrderMaintenance/OM-Cockpit-OrderMaintenance/test/integration/AllJourneys"
	], function () {
		QUnit.start();
	});
});