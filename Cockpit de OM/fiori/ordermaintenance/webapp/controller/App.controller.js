sap.ui.define([
	"sap/ui/core/mvc/Controller"
], function (Controller) {
	"use strict";

	return Controller.extend("OrderMaintenance.OM-Cockpit-OrderMaintenance.controller.App", {
		onInit: function () {
			this.oOwnerComponent = this.getOwnerComponent();
			this.oRouter = this.oOwnerComponent.getRouter();
			this.oRouter.attachRouteMatched(this.onRouteMatched, this);
			// Inicio - Raphael Barros (C0615451) - 26.11.2020 - Navegação de retorno das aplicações
			var context = this;
			this.getOwnerComponent().getService("ShellUIService").then(function (oShellService) {
				
				oShellService.setBackNavigation(function () {
					var oModelNavigation = sap.ui.getCore().getModel("NavigationParameters");
					if(oModelNavigation){
						var navigationParameters = oModelNavigation.getData();
						if(navigationParameters){
							// limpa o conteudo do model
							oModelNavigation.setData(null);
							//Seta storage pra retorno
							var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);
							oStorage.put("filtersBeforeNavigation", navigationParameters.filter);
						}
					}
					var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
					oCrossAppNavigator.backToPreviousApp();
				});
			});
			// Fim - Raphael Barros (C0615451) - 26.11.2020 - Navegação de retorno das aplicações
		},
		
		onRouteMatched: function (oEvent) {
			var sRouteName = oEvent.getParameter("name"),
				oArguments = oEvent.getParameter("arguments");
			
			this._updateUIElements();

			// Save the current route name
			this.currentRouteName = sRouteName;
			this.currentOrderMaintenance = oArguments.orderMaintenance;
		},
		
		onStateChanged: function (oEvent) {
			var bIsNavigationArrow = oEvent.getParameter("isNavigationArrow"),
				sLayout = oEvent.getParameter("layout");

			this._updateUIElements();

			// Replace the URL with the new layout if a navigation arrow was used
			if (bIsNavigationArrow) {
				this.oRouter.navTo(this.currentRouteName, {layout: sLayout, orderMaintenance: this.currentOrderMaintenance}, true);
			}
		},
		
		_updateUIElements: function () {
			var oModel = this.oOwnerComponent.getModel(),
				oUIState;
			this.oOwnerComponent.getHelper().then(function(oHelper) {
				oUIState = oHelper.getCurrentUIState();
				oModel.setData(oUIState);
			});
		}
	});
});