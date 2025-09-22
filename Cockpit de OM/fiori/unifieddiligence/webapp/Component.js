sap.ui.define([
	"sap/ui/core/UIComponent",
	"sap/ui/model/json/JSONModel",
	"sap/ui/Device",
	"UnifiedDiligence/OM-Cockpit-UnifiedDiligence/model/models"
], function (UIComponent, JSONModel, Device, models) {
	"use strict";

	return UIComponent.extend("UnifiedDiligence.OM-Cockpit-UnifiedDiligence.Component", {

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
			var filterModel = new JSONModel(this, true);
			this.setModel(filterModel, "filter");
			
			var oModel = new JSONModel();
			this.setModel(oModel);
			
			// call the base component's init function
			UIComponent.prototype.init.apply(this, arguments);

			// enable routing
			this.getRouter().initialize();

			// set the device model
			this.setModel(models.createDeviceModel(), "device");
		}
	});
});