/* global QUnit */
QUnit.config.autostart = false;

sap.ui.getCore().attachInit(function () {
	"use strict";

	sap.ui.require([
		"Scheduling/OM-Cockpit-SchedulingDashboard/test/unit/AllTests"
	], function () {
		QUnit.start();
	});
});