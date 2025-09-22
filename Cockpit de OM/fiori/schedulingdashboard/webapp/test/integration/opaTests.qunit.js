/* global QUnit */
QUnit.config.autostart = false;

sap.ui.getCore().attachInit(function () {
	"use strict";

	sap.ui.require([
		"Scheduling/OM-Cockpit-SchedulingDashboard/test/integration/AllJourneys"
	], function () {
		QUnit.start();
	});
});