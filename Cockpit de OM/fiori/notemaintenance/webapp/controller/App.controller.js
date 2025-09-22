sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller"
], function (JSONModel, Controller) {
	"use strict";

	return Controller.extend("NoteMaintenance.OM-Cockpit-NoteMaintenance.controller.App", {
		onInit: function () {
			this.oOwnerComponent = this.getOwnerComponent();
			this.oRouter = this.oOwnerComponent.getRouter();
			this.oRouter.attachRouteMatched(this.onRouteMatched, this);
			// Inicio - Raphael Barros (C0615451) - 04.12.2020 - Navegação de retorno das aplicações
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
							//Inicio Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios nos cards
							oStorage.put("filterUserStatusNavigation", navigationParameters.filterUserStatus);
                            //Fim Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios nos cards
						}
					}
					var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
					oCrossAppNavigator.backToPreviousApp();
				});
			});
			// Fim - Raphael Barros (C0615451) - 04.12.2020 - Navegação de retorno das aplicações
		},

		onRouteMatched: function (oEvent) {
			var sRouteName = oEvent.getParameter("name"),
				oArguments = oEvent.getParameter("arguments");

			this._updateUIElements();

			// Save the current route name
			this.currentRouteName = sRouteName;
			this.currentNoteMaintenance = oArguments.noteMaintenance;
		},

		onStateChanged: function (oEvent) {
			var bIsNavigationArrow = oEvent.getParameter("isNavigationArrow"),
				sLayout = oEvent.getParameter("layout");

			this._updateUIElements();

			// Replace the URL with the new layout if a navigation arrow was used
			if (bIsNavigationArrow) {
				this.oRouter.navTo(this.currentRouteName, {
					layout: sLayout,
					noteMaintenance: this.currentNoteMaintenance
				}, true);
			}
		},

		_updateUIElements: function () {
			var oModel = this.oOwnerComponent.getModel(),
				oUIState;
			this.oOwnerComponent.getHelper().then(function (oHelper) {
				oUIState = oHelper.getCurrentUIState();
				oModel.setData(oUIState);
			});
		}
	});
});