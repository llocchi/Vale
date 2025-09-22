sap.ui.define([
	"sap/ui/core/UIComponent",
	'sap/ui/model/json/JSONModel',
	"sap/ui/Device",
	"PlannerDashboard/OM-Cockpit-PlannerDashboard/model/models"
], function (UIComponent, JSONModel, Device, models) {
	"use strict";

	return UIComponent.extend("PlannerDashboard.OM-Cockpit-PlannerDashboard.Component", {

		metadata: {
			manifest: "json",
			config: {
				fullWidth: true
			}
		},

		/**
		 * The component is initialized by UI5 automatically during the startup of the app and calls the init method once.
		 * @public
		 * @override
		 */
		init: function () {
			// call the base component's init function
			UIComponent.prototype.init.apply(this, arguments);

			var orderFilterModel = new JSONModel();
			this.setModel(orderFilterModel, "filterDashboard");
			
			var oModel = new JSONModel();
			this.setModel(oModel);

			// enable routing
			this.getRouter().initialize();

			// set the device model
			this.setModel(models.createDeviceModel(), "device");
		}
	});
});