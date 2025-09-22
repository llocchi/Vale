sap.ui.define([
	"sap/ui/core/mvc/Controller"
], function (Controller) {
	"use strict";

	return Controller.extend("UnifiedDiligence.OM-Cockpit-UnifiedDiligence.controller.App", {
		onInit: function () {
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
							oStorage.put("filtersFromPlannerDashboard", navigationParameters.filterPlannerDashboard);
							// Inicio - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios no card
							oStorage.put("filterUserStatusNavigation", navigationParameters.filterUserStatus);
							// Fim - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios no card
						}
					}
					var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
					oCrossAppNavigator.backToPreviousApp();
				});
			});
			// Fim - Raphael Barros (C0615451) - 04.12.2020 - Navegação de retorno das aplicações
		}
	});
});