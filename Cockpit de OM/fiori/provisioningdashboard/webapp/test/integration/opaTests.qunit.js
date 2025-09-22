/* global QUnit */
QUnit.config.autostart = false;

sap.ui.getCore().attachInit(function () {
	"use strict";

	sap.ui.require([
		"Provisioning/OM-Cockpit-ProvisioningDashboard/test/integration/AllJourneys"
	], function () {
		QUnit.start();
	});
});