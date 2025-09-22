sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"./Base",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"./Formatter",
	"sap/m/MessageToast",
	"sap/ui/export/Spreadsheet",
	'sap/ui/export/library',
	'sap/ui/core/Fragment',
	"sap/m/Button",
	"sap/m/ButtonType",
	"sap/m/Dialog",
	"sap/m/DialogType",
	"sap/m/Text",
	"sap/m/MessageBox",
	"sap/m/library"
], function (JSONModel, Base, Filter, FilterOperator, Formatter, MessageToast, Spreadsheet, exportLibrary, Fragment, Button, ButtonType,
	Dialog, DialogType, Text, MessageBox, mobileLibrary) {
	"use strict";

	return Base.extend("UnifiedDiligence.OM-Cockpit-UnifiedDiligence.controller.List", {
		formatter: Formatter,

		onInit: function () {
			this.oView = this.getView();
			this.oRouter = this.getOwnerComponent().getRouter();

			var oModel = this.getOwnerComponent().getModel();

			oModel.setProperty("/ReserveSectionVisible", false);
			oModel.setProperty("/RequisitionSectionVisible", false);

			this.oView.setBusy(true);
			this.oRouter.getRoute("RouteListDiligence").attachPatternMatched(this._onDiligenceMatchedDashboard, this);
			// Inicio - Raphael Barros (C0615451) - Navegação das listas para o Diligenciamento  
			this.oRouter.getRoute("RouteListDiligence").attachPatternMatched(this._onDiligenceMatchedList, this);
			// Fim - Raphael Barros (C0615451) - Navegação das listas para o Diligenciamento  
			//Início - 18.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro
			this.initTipoNotaModel();
			//Fim - 18.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro
			// Início - Raphael Barros () - 
			// this.getLimitExport();
			this.limitExport = 5000;
			// Fim - Raphael Barros () - 
		},
		onBeforeRendering: function () {
			this.fetchingVariantsDefault();

			var oFilterModel = this._getModelFilter();

			//Inicio - 02/03/2023 - Marcell Abreu - INC01399147
			//oFilterModel.setProperty("/Rejected", false);
			//Início - Gabriel Silva - C0621885 - 17/09/2024 - Apontamento para novo campo
			oFilterModel.setProperty("/ItemEliminado", true);
			//Fim - Gabriel Silva - C0621885 - 17/09/2024 - Apontamento para novo campo
			oFilterModel.setProperty("/PedidoRejeitado", true);
			//
			//Fim - 02/03/2023 - Marcell Abreu - INC01399147
		},

		_onDiligenceMatchedDashboard: function (oEvent) {

			var params = this.getOwnerComponent().getComponentData().startupParameters;
			var bool = false;
			var origin;
			if (params.origin) {
				origin = params.origin[0];
			}

			for (var key in params) {
				if (params.hasOwnProperty(key) && key === "filterName") {
					bool = true;
				}
			}
			// Inicio - Raphael Barros (C0615451) - Navegação das listas para o Diligenciamento  

			if (bool == true && ((origin == "ProvisioningDashboard") || (origin == "PlannerDashboard"))) {
				this.getView().byId("formFiltros").setVisible(true);
				this.getView().byId("filterBar").setVisible(false);
				this.getView().byId("variantManagement").setVisible(false);
				this.getView().byId("flexBoxButtonNewSearch").setVisible(true);
				// this.getView().byId("flexBoxButtonSearch").setVisible(false);

				//Get Storage object to use
				var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);
				//Get data from Storage
				var arrayFilter = JSON.parse(oStorage.get(params.filterName[0]));

				this.getView().getModel("filter").setData(arrayFilter);

				if (arrayFilter.list === "1") { // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					this.searchReserveDashboard(arrayFilter.filters);
				} else if (arrayFilter.list === "0") {
					this.searchRequisitionDashboard(arrayFilter.filters);
				} else {
					// Início - Raphael Barros (C0615451) - 12.03.2021 - Remoção de filtro duplicado de idioma
					var objFilterRequisitions = JSON.parse(oStorage.get(params.filterName[0]));
					this.searchReserveDashboard(arrayFilter.filters);
					this.searchRequisitionDashboard(objFilterRequisitions.filters);
					// Fim - Raphael Barros (C0615451) - 12.03.2021 - Remoção de filtro duplicado de idioma
				}
				// Inicio - Raphael Barros (C0615451) - 04.12.2020 - Navegação de retorno das aplicações

				var navigationParams = {};
				navigationParams.filterName = params.viewFilter[0];
				navigationParams.filter = oStorage.get(params.viewFilter[0]);
				// Inicio - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios no card
				navigationParams.filterUserStatus = oStorage.get(params.UserStatusFilter[0]);
				// Fim - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios no card

				var oModelNavigation = new JSONModel(navigationParams);
				sap.ui.getCore().setModel(oModelNavigation, "NavigationParameters");
				oStorage.remove(params.viewFilter[0]);
				// Fim - Raphael Barros (C0615451) - 04.12.2020 - Navegação de retorno das aplicações
				//Remove data from Storage
				oStorage.remove(params.filterName[0]);
				// Início - Ricardo Ferreira (C0622403) - 18/07/2022 - Navegação de retorno das aplicações com status dos usuarios no card
				oStorage.remove(params.UserStatusFilter[0]);
				// Fim - Ricardo Ferreira (C0622403) - 18/07/2022 - Navegação de retorno das aplicações com status dos usuarios no card

				this.getOwnerComponent().getComponentData().startupParameters = "";

				this.getView().setBusy(false);
			} else {
				this.getView().setBusy(false);
			}

			// Fim - Raphael Barros (C0615451) - Navegação das listas para o Diligenciamento  

		},
		// Inicio - Raphael Barros (C0615451) - Navegação das listas para o Diligenciamento  
		_onDiligenceMatchedList: function (oEvent) {

			var params = this.getOwnerComponent().getComponentData().startupParameters;
			var bool = false;
			var origin;
			if (params.origin) {
				origin = params.origin[0];
			}

			for (var key in params) {
				if (params.hasOwnProperty(key) && key === "filterName") {
					bool = true;
				}
			}

			if ((bool == true) && (origin == "OrderMaintenance")) {
				this.getView().byId("formFiltros").setVisible(true);
				this.getView().byId("filterBar").setVisible(false);
				this.getView().byId("variantManagement").setVisible(false);
				this.getView().byId("flexBoxButtonNewSearch").setVisible(true);

				//Get Storage object to use
				var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);
				//Get data from Storage
				var arrayFilter = JSON.parse(oStorage.get(params.filterName[0]));

				this.getView().getModel("filter").setData(arrayFilter);

				if (arrayFilter.list === "1") { // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					this.searchReserveDashboard(arrayFilter.filters);
				} else if (arrayFilter.list === "0") {
					this.searchRequisitionDashboard(arrayFilter.filters);
				} else {
					// Início - Raphael Barros (C0615451) - 12.03.2021 - Remoção de filtro duplicado de idioma
					var objFilterRequisitions = JSON.parse(oStorage.get(params.filterName[0]));
					this.searchReserveDashboard(arrayFilter.filters);
					this.searchRequisitionDashboard(objFilterRequisitions.filters);
					// Fim - Raphael Barros (C0615451) - 12.03.2021 - Remoção de filtro duplicado de idioma
				}
				// Inicio - Raphael Barros (C0615451) - 04.12.2020 - Navegação de retorno das aplicações

				var navigationParams = {};
				navigationParams.filterName = params.viewFilter[0];
				navigationParams.filter = oStorage.get(params.viewFilter[0]);
				navigationParams.filterNamePlannerDashboard = params.plannerDashboardFilter[0];
				navigationParams.filterPlannerDashboard = oStorage.get(params.plannerDashboardFilter[0]);
				// Inicio - Ricardo Ferreira (C0622403) - 12.08.2022 - Navegação de retorno das aplicações com status dos usuarios no card
				navigationParams.filterUserStatus = oStorage.get(params.UserStatusFilter[0]);
				// Fim - Ricardo Ferreira (C0622403) - 12.08.2022 - Navegação de retorno das aplicações com status dos usuarios no card

				var oModelNavigation = new JSONModel(navigationParams);
				sap.ui.getCore().setModel(oModelNavigation, "NavigationParameters");
				oStorage.remove(params.viewFilter[0]);
				oStorage.remove(params.plannerDashboardFilter[0]);

				// Fim - Raphael Barros (C0615451) - 04.12.2020 - Navegação de retorno das aplicações
				//Remove data from Storage
				oStorage.remove(params.filterName[0]);
				// Início - Ricardo Ferreira (C0622403) - 12.08.2022 - Navegação de retorno das aplicações com status dos usuarios no card
				oStorage.remove(params.UserStatusFilter[0]);
				// Fim - Ricardo Ferreira (C0622403) - 12.08.2022 - Navegação de retorno das aplicações com status dos usuarios no card

				this.getOwnerComponent().getComponentData().startupParameters = "";

				this.getView().setBusy(false);
			} else {
				this.getView().setBusy(false);
			}

		},
		// Fim - Raphael Barros (C0615451) - Navegação das listas para o Diligenciamento  
		_onTableUpdateFinished: function (oEvent) {

			this.getView().setBusy(false);
		},
		searchReserveDashboard: function (aFilters, onPressBool) {
			//Início - Gabriel Aquino - C0621885 - 09/11/2023 - Inclusão de filtro ItemRejeitado.
			aFilters = this.removeItemRejeitado(aFilters);
			//
			aFilters = this.removePedidoRejeitado(aFilters);
			//
			//Fim - Gabriel Aquino - C0621885 - 09/11/2023 - Inclusão de filtro ItemRejeitado.
			var table = this.getView().byId("reservesTable");
			var oModel = this.getView().getModel();

			// Inicio - 23/09/2020 - Marcell Abreu - Tratamento visibilidade tabFilter
			oModel.setProperty("/ReserveSectionVisible", true);
			this.getView().setBusy(true);
			// Fim - 23/09/2020 - Marcell Abreu - Tratamento visibilidade tabFilter

			if (onPressBool) {
				oModel.setProperty("/RequisitionSectionVisible", false);
			}
			// Início - Gabriel Aquino (C0621885) - 28/01/2021 - Inclusão do idioma na chamada dos serviços de lista. 
			var serviceLanguage = this.getLanguageServices();
			aFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			// Fim - Gabriel Aquino (C0621885) - 28/01/2021 - Inclusão do idioma na chamada dos serviços de lista. 
			table.bindItems({
				path: "oModelCockpitOM_BWHANA>/ReservaSetT",
				template: this.getView().byId("columnListItemReserves"),
				templateShareable: true,
				filters: aFilters
			});

			this.countReserve(aFilters);
		},

		searchRequisitionDashboard: function (aFilters, onPressBool) {
			var table = this.getView().byId("requisitionsTable");
			var oModel = this.getView().getModel();

			// Inicio - 23/09/2020 - Marcell Abreu - Tratamento visibilidade tabFilter
			oModel.setProperty("/RequisitionSectionVisible", true);
			this.getView().setBusy(true);
			// Fim - 23/09/2020 - Marcell Abreu - Tratamento visibilidade tabFilter

			if (onPressBool) {
				oModel.setProperty("/ReserveSectionVisible", false);
			}
			// Início - Gabriel Aquino - (C0621885) - 28/01/2021 - Incluisão do idioma na chamada dos serviços de lista. 
			var serviceLanguage = this.getLanguageServices();
			aFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			// Fim - Gabriel Aquino - (C0621885) - 28/01/2021 - Incluisão do idioma na chamada dos serviços de lista.
			table.bindItems({
				path: "oModelCockpitOM_BWHANA>/RequisicaoSetT",
				template: this.getView().byId("columnListItemRequisitions"),
				templateShareable: true,
				filters: aFilters
			});

			this.countRequisition(aFilters);
		},

		countReserve: function (aFilters) {
			var jModel = this._getModelFilter();
			var oModel = this.getView().getModel("oModelCockpitOM_BWHANA");
			var context = this; // Marcell Abreu 24/08/2020
			oModel.read("/ReservaSetT/$count", {
				filters: aFilters,
				success: function (oData, response) {
					//jModel.setProperty("/countReserve", "(" + oData + ")");
					jModel.setProperty("/countReserve", oData);
					context.countList = oData; // Marcell Abreu 24/08/2020
					var oModelLimitExport = sap.ui.getCore().getModel("LimitExport");
					if (oModelLimitExport) {
						context.limitExport = oModelLimitExport.getData().LOW;
					}
				},
				error: function (oData, response) {
					//jModel.setProperty("/countReserve", "(0)");
					jModel.setProperty("/countReserve", 0);
					context.countList = oData; // Marcell Abreu 24/08/2020
				}
			});
		},

		countRequisition: function (aFilters) {
			var jModel = this._getModelFilter();
			var oModel = this.getView().getModel("oModelCockpitOM_BWHANA");
			var context = this; // Raphael Barros (C0615451) - 09/03/2021
			oModel.read("/RequisicaoSetT/$count", {
				filters: aFilters,
				success: function (oData, response) {
					//	jModel.setProperty("/countRequisition", "(" + oData + ")");
					jModel.setProperty("/countRequisition", oData);
					var oModelLimitExport = sap.ui.getCore().getModel("LimitExport");
					if (oModelLimitExport) {
						context.limitExport = oModelLimitExport.getData().LOW;
					}
				},
				error: function (oData, response) {
					//	jModel.setProperty("/countRequisition", "(0)");
					jModel.setProperty("/countRequisition", 0);
				}
			});
		},
		// Inicio - Marcell Abreu - 24/08/2020
		getResourceBundle: function () {
			return this.getOwnerComponent().getModel("i18n").getResourceBundle();
		},

		onDisplayDates: function (oEvent) {
			var oButton = oEvent.getSource();
			// create popover
			if (!this._oPopoverDates) {
				Fragment.load({
					id: "popoverDates",
					name: "UnifiedDiligence.OM-Cockpit-UnifiedDiligence.view.PopoverDates",
					controller: this
				}).then(function (oPopover) {
					this._oPopoverDates = oPopover;
					this.getView().addDependent(this._oPopoverDates);
					this._oPopoverDates.openBy(oButton);
				}.bind(this));
			} else {
				this._oPopoverDates.openBy(oButton);
			}
		},
		onConfigColumnsReserve: function (oEvent) {
			var oButton = oEvent.getSource();
			// create popover
			if (!this._oPopover) {
				Fragment.load({
					id: "popoverConfigFieldsReserve",
					name: "UnifiedDiligence.OM-Cockpit-UnifiedDiligence.view.PopoverConfigFieldsReserve",
					controller: this
				}).then(function (oPopover) {
					this._oPopover = oPopover;
					this.getView().addDependent(this._oPopover);
					this._oPopover.openBy(oButton);
				}.bind(this));
			} else {
				this._oPopover.openBy(oButton);
			}
		},

		// Início - Gabriel Aquino - C0621885 - 05/01/2023 - Unificação do arquivo de exportação de Reservas e Requisições.
		onExportUnified: function () {
			var aFiltersReserve = this.getFiltersReserve();
			var aFiltersRequisition = this.getFiltersRequisition();
			var serviceLanguage = this.getLanguageServices();
			aFiltersReserve.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			aFiltersRequisition.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			var oModel = this.getView().getModel("oModelCockpitOM_BWHANA");
			var oModelFilters = this._getModelFilter();
			this.getView().setBusy(true);
			var bFormFiltrosVisible = this.getView().byId("formFiltros").getVisible();
			var selectedKeysSearchType = oModelFilters.getProperty("/selectedKeysSearchType");

			if (bFormFiltrosVisible) {
				//Start - C0657875 - Clayton Pereira - INC02612477 - 24.05.2024
				if(this.byId("reservesTable").getBinding("items")){
					aFiltersReserve = this.byId("reservesTable").getBinding("items").aApplicationFilters;
				}
				if(this.byId("requisitionsTable").getBinding("items")){
					aFiltersRequisition = this.byId("requisitionsTable").getBinding("items").aApplicationFilters;
				}
				//aFiltersReserve = this.byId("reservesTable").getBinding("items").aApplicationFilters;
				//aFiltersRequisition = this.byId("requisitionsTable").getBinding("items").aApplicationFilters;
				//End - C0657875 - Clayton Pereira - INC02612477 - 24.05.2024
				this.loadExportUnified(oModel, aFiltersReserve, aFiltersRequisition);
				
				if(selectedKeysSearchType){
					if (selectedKeysSearchType.length > 1 || selectedKeysSearchType.length == 0) {
						this.loadExportUnified(oModel, aFiltersReserve, aFiltersRequisition);
					} else {
						if (selectedKeysSearchType[0] == 1) {
							this.loadExportReserve(oModel, aFiltersReserve);
						} else {
							this.loadExportRequisition(oModel, aFiltersRequisition);
						}
					}
				}
			} else {
				if (selectedKeysSearchType.length > 1 || selectedKeysSearchType.length == 0) {
					this.loadExportUnified(oModel, aFiltersReserve, aFiltersRequisition);
				} else {
					if (selectedKeysSearchType[0] == 1) {
						this.loadExportReserve(oModel, aFiltersReserve);
					} else {
						this.loadExportRequisition(oModel, aFiltersRequisition);
					}
				}
			}
		},
		// Fim - Gabriel Aquino - C0621885 - 05/01/2023 - Unificação do arquivo de exportação de Reservas e Requisições.

		// Início - Gabriel Aquino - C0621885 - 06/06/2023 - Pop-up de confirmação de exportação.
		// Função chamada no botão de exportação.
		/*onExportPress: function () {
			var oExportDialog = this.byId("exportDialog");
			oExportDialog.open();
		},*/
		onExportPress: function () {
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			var oExportDialog = this.byId("exportDialog");
			oExportDialog.open();
			var oExportDialog = new Dialog({
				title: i18nModel.getText("titleExportarPlanilha"),
				content: new Text({
					text: this.getView().getModel("i18n").getResourceBundle().getText("popUpConfirmExport"),
				}),
				beginButton: new Button({
					text: this.getView().getModel("i18n").getResourceBundle().getText("textSIM"),
					press: function () {
						this.onExportConfirmation();
					}
				}),
				endButton: new Button({
					text: this.getView().getModel("i18n").getResourceBundle().getText("textNAO"),
					press: function () {
						this.onExportCancel();
					}
				}),
			})
		},

		onExportConfirmation: function () {
			// Continua a exportação.
			var oExportDialog = this.byId("exportDialog");
			oExportDialog.close();
			this.onExportUnified();
		},

		onExportCancel: function () {
			// Fecha a pop-up e não faz nada.
			var oExportDialog = this.byId("exportDialog");
			oExportDialog.close();
			return;
		},
		// Fim - Gabriel Aquino - C0621885 - 06/06/2023 - Pop-up de confirmação de exportação.

		//Ricardo Magno - (C0622403) - Inicio - 26/10/2021 - Export da Lista para excel.
		onExportReserve: function () {
			// Inicio - Raphael Barros (C0615451) - Adequação dos apontamentos dos textos (TASK 140645)
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// FIm -Raphael Barros (C0615451) - Adequação dos apontamentos dos textos (TASK 140645)
			// Início - Raphael Barros (C0615451) - Limite de registros para exportação
			// var messageDialog = i18nModel.getText("txtDialogVolumeLista1") + " " + this.limitExport + " " + i18nModel.getText(
			// 	"txtDialogVolumeLista2");
			var messageDialog = i18nModel.getText("txtDialogVolumeListaLimite");
			if (this.limitExport && this.limitExport < this.countList) {
				if (!this.oApproveReserveDialog) {
					this.oApproveReserveDialog = new Dialog({
						type: DialogType.Message,
						tItle: i18nModel.getText("buttonExport"),
						//title: "Exportar",
						content: new Text({
							text: messageDialog

						}),
						beginButton: new Button({
							type: ButtonType.Emphasized,
							text: i18nModel.getText("buttonExportConfirmar"),
							//text: "Confirmar",
							press: function () {
								this.onExportReserveConfirm();
								this.oApproveReserveDialog.close();
							}.bind(this)
						}),
						endButton: new Button({
							text: i18nModel.getText("buttonExportCancelar"),
							//text: "Cancelar",
							press: function () {
								this.oApproveReserveDialog.close();
							}.bind(this)
						})
					});
				}
				this.oApproveReserveDialog.open();
			} else if (this.limitExport) {
				this.onExportReserveConfirm();
			} else {
				//MessageToast.show(i18nModel.getText("txtDialogError"));
				MessageToast.show(i18nModel.getText("txtCountListEmptyError"));
			}
			// Fim - Raphael Barros (C0615451) - Limite de registros para exportação

		},
		onExportReserveConfirm: function () {
			var aFilters = this.getFiltersReserve();

			// Início - Gabriel Aquino (C0621885) - 06/12/2021 - Inclusão do idioma na chamada dos serviços de lista. 
			var serviceLanguage = this.getLanguageServices();
			aFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			// Fim - Gabriel Aquino (C0621885) - 06/12/2021 - Inclusão do idioma na chamada dos serviços de lista. 

			var oModel = this.getView().getModel("oModelCockpitOM_BWHANA");
			this.getView().setBusy(true);

			//var jModel = this.getView().getModel("filter");
			var bFormFiltrosVisible = this.getView().byId("formFiltros").getVisible();

			if (bFormFiltrosVisible) {
				aFilters = this.byId("reservesTable").getBinding("items").aApplicationFilters;
				this.loadExportReserve(oModel, aFilters);
				//this.loadExportOrder(oModel, aFilters);
			} else {
				//this.loadExportOrder(oModel, aFilters);
				this.loadExportReserve(oModel, aFilters);
			}
		},
		//Ricardo Magno - (C0622403) - Fim - 26/10/2021 - Export da Lista para excel.

		exportSpreadsheet: function (settings, fnSuccess, fnFail) {

			var oSpreadsheet = new sap.ui.export.Spreadsheet(settings);

			/* oSpreadsheet.onprogress = function(iValue) {
  				return "Export: %" + iValue + " completed";
				 };
			*/
			oSpreadsheet.build()
				.catch(fnFail ? fnFail.bind(this) : null)
				.then(fnSuccess ? fnSuccess.bind(this) : null);

			return oSpreadsheet;

		},

		createColumnReserve: function () {
			var aCols = [];
			var exportColunasVisiveis = this.getView().getModel("oColModel").getData().VisibleColumns; //Colunas de Reservas

			aCols.push({
				label: this.getResourceBundle().getText("lblCodOrdem"), //"Nº da Ordem",
				property: "CodOrdem",
				type: "string",
				width: "12"
			});

			// aCols.push({
			// 	label: this.getResourceBundle().getText("lblOperacao"), // "Operação",
			// 	property: "Tarefa",
			// 	type: "string",
			// 	width: "12"
			// });
			// Inicio - Ricardo Magno - (C0622403) - 02/03/2023 - Exportação da descrição e status da ordem

			aCols.push({
				label: this.getResourceBundle().getText("lblDescOrdem"), //"Desc da Ordem",
				property: "DescOrdem",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblStatusUsuario"), //"Status Usuario",
				property: "TxtStatusUsuario",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblStatusSistema"), //"Status Sistema,
				property: "TxtStatusSistema",
				type: "string",
				width: "12"
			});

			// Fim - Ricardo Magno - (C0622403) - 02/03/2023 - Exportação da descrição e status da ordem

			aCols.push({
				label: this.getResourceBundle().getText("lblReserva"), //"Reserva",
				property: "Reserva",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblReservaItem"), //"Item Reserva",
				property: "ItemReserva",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblStatusQtde"), //"Status Quantidade",
				property: "StatusQtde",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblStatusEntrega"), //"Status Entrega",
				property: "DescStatus",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblMaterial"), //"Material",
				property: "Material",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDescMaterial"), //"Desc. Material",
				property: "DescMaterial",
				type: "string",
				width: "12"
			});

			if (exportColunasVisiveis.VisibleNumMatFornecedor == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPartNumber"), //PartNumber
					//property: "NumMatFornecedor",
					property: "PartNumber",
					type: "string",
					width: "12"
				});
			}

			//
			/*aCols.push({
				label: this.getResourceBundle().getText("lblNomeFornecedor"), //"Fornecedor",
				property: "NomeFornecedor",
				type: "string",
				width: "12"
			});*/
			//
			if (exportColunasVisiveis.VisibleNomeFornecedor == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblNomeFornecedor"), //"Fornecedor",
					property: "NomeFornecedor",
					type: "string",
					width: "12"
				});
			}
			//

			// Início - Gabriel Aquino - C0621885 - 21/10/2022 - Inclusão do campo Revisão na exportação.
			if (exportColunasVisiveis.VisibleRevisao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblRevisao"), //Revisão
					property: "Revisao",
					type: "string",
					width: "12"
				});
			}
			// Fim - Gabriel Aquino - C0621885 - 21/10/2022 - Inclusão do campo Revisão na exportação.

			/*if (exportColunasVisiveis.VisibleCentroPlanejamento == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCentro"), //"Centro",
					property: "Centro",
					type: "string",
					width: "12"
				});
			}*/

			aCols.push({
				label: this.getResourceBundle().getText("lblDeposito"), //"Depósito",
				property: "Deposito",
				type: "string",
				width: "12"
			});

			if (exportColunasVisiveis.VisibleRecebedor == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblRecebedor"), //"Recebedor",
					property: "Recebedor",
					type: "string",
					width: "12"
				});
			}

			//
			aCols.push({
				label: this.getResourceBundle().getText("lblPontoDescarga"), //"Ponto de Descarga",
				property: "PontoDescarga",
				type: "string",
				width: "12"
			});
			//
			if (exportColunasVisiveis.VisiblePontoDescarga == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPontoDescarga"), //"Ponto de Descarga",
					property: "PontoDescarga",
					type: "string",
					width: "12"
				});
			}
			//

			aCols.push({
				label: this.getResourceBundle().getText("Reserva"), //"Dt. Reserva",
				property: "DataReserva",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			if (exportColunasVisiveis.VisibleDataNecessidade == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataNecessidade"), //"Dt. Necessidade",
					property: "DataNecessidade",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			aCols.push({
				label: this.getResourceBundle().getText("lblDataEstimada"), //"Dt. Estimada",
				property: "DataEstimada",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataEntrega"), //"Dt. Entrega",
				property: "DataEntrega",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			if (exportColunasVisiveis.VisibleDiaSemana == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDiaSemana"), //"Dt. Neces. - Dia Sem.",
					property: "DiaSemana",
					type: "string",
					width: "12"
				});
			}
			// Inicio - Ricardo Magno - (C0622403) - 27/10/2021 - Correção para dias restantes negativos
			//
			aCols.push({
				label: this.getResourceBundle().getText("lblDiasIntervalo"), //"Dias p/ Dt. Necessidade",
				property: "DiasIntervalo",
				type: "number",
				width: "12"
			});
			//
			if (exportColunasVisiveis.VisibleDiasIntervalo == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDiasIntervalo"), //"Dias p/ Dt. Necessidade",
					property: "DiasIntervalo",
					type: "number",
					width: "12"
				});
			}
			//

			//Início - Gabriel Aquino - C0621885 - 24/10/2022 - Inclusão da coluna Ativo Crítico na exportação.
			aCols.push({
				label: this.getResourceBundle().getText("lblAtivoCritico"), //Ativo Crítico
				property: "AtivoCritico",
				type: "string",
				width: "12"
			});
			//Fim - Gabriel Aquino - C0621885 - 24/10/2022 - Inclusão da coluna Ativo Crítico na exportação.
			//

			//
			//
			// Fim - Ricardo Magno - (C0622403) - 27/10/2021 - Correção para dias restantes negativos.

			aCols.push({
				label: this.getResourceBundle().getText("lblDataVencimentoOM"), //"Dt. Venc. da  Ordem",
				property: "DataVencimentoOM",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblUnidMedida"), //"Unidade de medida",
				property: "UnidMedida",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblQtdNecessaria"), //"Qtd. Necessária",
				property: "QtdNecessaria",
				type: sap.ui.export.EdmType.Number,
				scale: 2,
				delimiter: true,
				width: 12
			});

			if (exportColunasVisiveis.VisibleQtdConfirmada == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblQtdConfirmada"), //"Qtd. Confirmada",
					property: "QtdConfirmada",
					type: sap.ui.export.EdmType.Number,
					scale: 2,
					delimiter: true,
					width: 12
				});
			}

			// Início - Gabriel Aquino - C0621885 - 06/06/2023 - Disponibilizando campos na exportação de Reservas.-->
			// Reservas
			if (exportColunasVisiveis.VisibleCentroCusto == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCentroCusto"), //Centro Custo
					property: "CentroCusto",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleDescCentroCusto == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDescCentroCusto"), //Descrição Centro Custo
					property: "DescricaoCentroCusto",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleContaRazao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblContaRazao"), //Conta Razão
					property: "ContaRazao",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleDescContaRazao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("TextoDasContasDoRazao"), //Descrição Conta Razão
					property: "TextoDasContasDoRazao",
					type: "string",
					width: "12"
				});
			}
			// Fim - Gabriel Aquino - C0621885 - 06/06/2023 - Disponibilizando campos na exportação de Reservas.-->

			aCols.push({
				label: this.getResourceBundle().getText("lblQtdRetirada"), //"Qtd. Retirada",
				property: "QtdRetirada",
				type: sap.ui.export.EdmType.Number,
				scale: 2,
				delimiter: true,
				width: 12
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblEstoqueAtual"), //"Estoque atual",
				property: "EstoqueAtual",
				/*type: "string",
				width: "12"*/
				type: sap.ui.export.EdmType.Number,
				scale: 2,
				delimiter: true,
				width: 12
			});

			if (exportColunasVisiveis.VisibleRelevancia == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblRelevancia"), //"Relevância",
					property: "Relevancia",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleMoeda == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblMoeda"), //"Moeda",
					property: "Moeda",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleValor == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblValor"), //"Valor Requisição",
					property: "Valor",
					/*type: sap.ui.export.EdmType.Currency,
					unitProperty: "Moeda",
					displayUnit: false,
					width: 12*/
					type: sap.ui.export.EdmType.Number,
					scale: 2,
					delimiter: true,
					width: 12
				});
			}

			if (exportColunasVisiveis.VisibleRequisitante == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblRequisitante"), //"Requisitante",
					property: "Requisitante",
					type: "string",
					width: "12"
				});
			}

			aCols.push({
				label: this.getResourceBundle().getText("lblRiscoCMA"), //"Risco",
				property: "RiscoCMA",
				type: "string",
				width: "12"
			});

			if (exportColunasVisiveis.VisibleAvaliacaoCMA == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblAvaliacaoCMA"), //"Priorização",
					property: "AvaliacaoCMA",
					type: "string",
					width: "12"
				});
			}

			aCols.push({
				label: this.getResourceBundle().getText("lblCodLocalInstalacao"), //"Local de Instalação",
				property: "CodLocalInstalacao",
				type: "string",
				width: "12"
			});

			if (exportColunasVisiveis.VisibleLocalInstalacao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblLocalInstalacao"), //"Desc. Local de Instalação",
					property: "LocalInstalacao",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleCodEqpto == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCodEqpto"), //"Equipamento",
					property: "CodEqpto",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleEquipamento == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblEquipamento"), //"Desc. Equipamento",
					property: "Equipamento",
					type: "string",
					width: "12"
				});
			}

			//if (exportColunasVisiveis.VisibleCentroPlanejamento == true) {
			aCols.push({
				label: this.getResourceBundle().getText("lblCentroPlanejamento"), //"Centro de Planejamento",
				property: "CentroPlanejamento",
				type: "string",
				width: "12"
			});
			//}

			if (exportColunasVisiveis.VisibleCentroCentroTrab == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCentroCentroTrab"), //"Centro do Centro de Trabalho",
					property: "CentroCentroTrab",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleGrpPlanejamento == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblGrpPlanejamento"), //"Grp. Planejamento",
					property: "GrpPlanejamento",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleDescGrpPlanejamento == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDescGrpPlanejamento"), //"Desc. Grp. Planejamento",
					property: "DescGrpPlanejamento",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleCentroTrb == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCentroTrb"), //"Centro de Trabalho",
					property: "CentroTrb",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleCategoriaItem == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCategoriaItem"), //"Categoria do Item",
					property: "CategoriaItem",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleCtgAvaliacao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCtgAvaliacao"), //"Categoria Avaliação",
					property: "CtgAvaliacao",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleStatusMaterial == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblStatusMaterial"), //"Status do Material",
					property: "StatusMaterial",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleCodigoABC == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCodigoABC"), //"Código ABC Material,
					property: "CodigoABC",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleTipoMRP == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblTipoMRP"), //"Tipo MRP",
					property: "TipoMRP",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisiblePrazoEntregaPrev == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPrazoEntregaPrev"), //"Prazo entrega prev.",
					property: "PrazoEntregaPrev",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisiblePedidoAutomatico == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPedidoAutomatico"), //"Pedido automático",
					property: "PedidoAutomatico",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisiblePontoReabastec == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPontoReabastec"), //"Ponto de reabast. (Qtd)",
					property: "PontoReabastec",
					/*type: "string",
					width: "12"*/
					type: sap.ui.export.EdmType.Number,
					scale: 2,
					delimiter: true,
					width: 12
				});
			}

			if (exportColunasVisiveis.VisibleEstoqueSegur == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblEstoqueSegur"), //"Estoque de segur. (Qtd)",
					property: "EstoqueSegur",
					/*type: "string",
					width: "12"*/
					type: sap.ui.export.EdmType.Number,
					scale: 2,
					delimiter: true,
					width: 12
				});
			}

			if (exportColunasVisiveis.VisibleEstoqueMaximo == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblEstoqueMaximo"), //"Estoque máximo (Qtd)",
					property: "EstoqueMaximo",
					/*type: "string",
					width: "12"*/
					type: sap.ui.export.EdmType.Number,
					scale: 2,
					delimiter: true,
					width: 12
				});
			}

			if (exportColunasVisiveis.VisibleLote == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblLote"), //"Lote",
					property: "Lote",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleAdmLoteObrig == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblAdmLoteObrig"), //"Adm. Lote obrigat.",
					property: "AdmLoteObrig",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleComRegistroFinal == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblComRegistroFinal"), //"Linha com registro final",
					property: "ComRegistroFinal",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleChegadaMatAposVenc == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblChegadaMatAposVenc"), //"Cheg. Material após Dt. Venc. Ordem",
					property: "ChegadaMatAposVenc",
					type: "string",
					width: "12"
				});
			}

			//if (exportColunasVisiveis.VisibleFollowUPcomArmazem == true) {
			aCols.push({
				label: this.getResourceBundle().getText("lblFollowUPcomArmazem"), //"Follow-up com o armazém",
				property: "FollowUPcomArmazem",
				type: "string",
				width: "12"
			});
			//}

			// Início - Gabriel Aquino - C0621885 - Descomentando campos Diretoria - 25/05/2023. 
			if (exportColunasVisiveis.VisibleDirectPM001 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDiretoria"), //"Diretoria
					property: "Dir",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleDirectExecPM001 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDiretoriaExecutiva"), //"Diretoria Executiva",
					property: "DirExec",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleGerenciaGeralPM001 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblGerenciaGeral"), //"Gerência Geral",
					property: "GerExec",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleGerenciaAreaPM001 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblGerenciaArea"), //"Gerência Area",
					property: "GerArea",
					type: "string",
					width: "12"
				});
			}

			//
			aCols.push({
				label: this.getResourceBundle().getText("lblSupervisao"), //"Supervisão",
				property: "Superv",
				type: "string",
				width: "12"
			});

			if (exportColunasVisiveis.VisibleSupervResponsavelPM001 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblSupervisao"), //"Supervisão",
					property: "Superv",
					type: "string",
					width: "12"
				});
			}
			// Fim - Gabriel Aquino - C0621885 - Descomentando campos Diretoria - 25/05/2023. 
			//

			return aCols;
		},

		createColumnRequisition: function () {
			//var oModel = this.getView().getModel("oModelCockpitOM_BWHANA");
			var aCols = [];
			//
			//
			var exportColunasVisiveis = this.getView().getModel("oColModel").getData().ReqVisibleColumns; //Colunas de Requisições
			//

			aCols.push({
				label: this.getResourceBundle().getText("lblCodOrdem"), //"Nº da Ordem",
				property: "CodOrdem",
				type: "string",
				width: "12"
			});

			// Inicio - Ricardo Magno - (C0622403) - 02/03/2023 - Exportação da descrição e status da ordem

			aCols.push({
				label: this.getResourceBundle().getText("lblDescOrdem"), //"Desc da Ordem",
				property: "DescOrdem",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblStatusUsuario"), //"Status Usuario",
				property: "TxtStatusUsuario",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblStatusSistema"), //"Status Sistema,
				property: "TxtStatusSistema",
				type: "string",
				width: "12"
			});

			// Fim - Ricardo Magno - (C0622403) - 02/03/2023 - Exportação da descrição e status da ordem

			// Início - Gabriel Aquino - C0621885 - 06/10/2023 - Incluindo campo à exportação de Requisições.
			aCols.push({
				label: this.getResourceBundle().getText("lblStatusProc"), //Status de Processamento
				property: "StatusProcRequisicao",
				type: "string",
				width: "12"
			});
			// Fim - Gabriel Aquino - C0621885 - 06/10/2023 - Incluindo campo à exportação de Requisições.

			// Início - Gabriel Aquino - C0621885 - 06/10/2023 - Incluindo campo a exportação de Requisições.

			if (exportColunasVisiveis.VisibleTipoOrdem == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblTipoOrdem"), //"Tipo da Ordem",
					property: "TipoOrdem",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleContaRazao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblContaRazao"), //"Conta Razao",
					property: "ContaRazao",
					type: "string",
					width: "12"
				});
			}

			//Início - Gabriel Aquino - C0621885 - 02/02/2023 - Inserindo campo Descr. Conta Razão na exportação.
			if (exportColunasVisiveis.VisibleDescContaRazao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("TextoDasContasDoRazao"), //"Descr. Conta Razao",
					property: "TextoDasContasDoRazao",
					type: "string",
					width: "12"
				});
			}
			//Fim - Gabriel Aquino - C0621885 - 02/02/2023 - Inserindo campo Descr. Conta Razão na exportação.

			if (exportColunasVisiveis.VisibleCentroCusto == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCentroCusto"), //"Centro de Custo",
					property: "CentroCusto",
					type: "string",
					width: "12"
				});
			}

			//Início - Gabriel Aquino - C0621885 - 02/02/2023 - Inserindo campo Descr. Centro de Custo na exportação.
			if (exportColunasVisiveis.VisibleDescCentroCusto == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDescCentroCusto"), //"Descr. Centro de Custo",
					property: "DescricaoCentroCusto",
					type: "string",
					width: "12"
				});
			}
			//Fim - Gabriel Aquino - C0621885 - 02/02/2023 - Inserindo campo Descr. Centro de Custo na exportação.

			//if (exportColunasVisiveis.VisibleOrdemOper == true) { //ALTERAÇÃO
			aCols.push({
				label: this.getResourceBundle().getText("lblTarefa"), // "Operação",
				property: "Tarefa",
				type: "string",
				width: "12"
			});
			//}

			if (exportColunasVisiveis.VisibleCentroPlanejamento == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCentroPlanejamento"), //"Centro de Planejamento",
					property: "CentroPlanejamento",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleCentroCentroTrab == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCentroCentroTrab"), //"Centro do Centro de Trabalho",
					property: "CentroCentroTrab",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleCentroTrb == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCentroTrb"), //"Centro de Trabalho",
					property: "CentroTrb",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleLocalInstalacao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblLocalInstalacao"), //"Desc. Local de Instalação",
					property: "LocalInstalacao",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleCodLocalInstalacao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCodLocalInstalacao"), //"Local de Instalação",
					property: "CodLocalInstalacao",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleCodEqpto == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCodEqpto"), //"Equipamento",
					property: "CodEqpto",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleEquipamento == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblEquipamento"), //"Desc. Equipamento",
					property: "Equipamento",
					type: "string",
					width: "12"
				});
			}

			//
			aCols.push({
				label: this.getResourceBundle().getText("lblAtivoCritico"), //"Ativo Crítico",
				property: "AtivoCritico",
				type: "string",
				width: "12"
			});
			//
			if (exportColunasVisiveis.VisibleAtivoCritico == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblAtivoCritico"), //"Ativo Crítico",
					property: "AtivoCritico",
					type: "string",
					width: "12"
				});
			}
			//

			// Início - Gabriel Aquino - C0621885 - 21/10/2022 - Inclusão do campo Revisão na exportação.
			if (exportColunasVisiveis.VisibleRevisao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblRevisao"), //Revisão
					property: "Revisao",
					type: "string",
					width: "12"
				});
			}
			// Fim - Gabriel Aquino - C0621885 - 21/10/2022 - Inclusão do campo Revisão na exportação.

			//
			aCols.push({
				label: this.getResourceBundle().getText("lblGrpPlanejamento"), //"Grp. Planejamento",
				property: "GrpPlanejamento",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDescGrpPlanejamento"), //"Desc. Grp. Planejamento",
				property: "DescGrpPlanejamento",
				type: "string",
				width: "12"
			});
			//
			if (exportColunasVisiveis.VisibleGrpPlanejamento == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblGrpPlanejamento"), //"Grp. Planejamento",
					property: "GrpPlanejamento",
					type: "string",
					width: "12"
				});
			}
			//

			if (exportColunasVisiveis.VisibleDescGrpPlanejamento == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDescGrpPlanejamento"), //"Desc. Grp. Planejamento",
					property: "DescGrpPlanejamento",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleAvaliacaoCMA == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblAvaliacaoCMA"), //"Priorização",
					property: "AvaliacaoCMA",
					type: "string",
					width: "12"
				});
			}
			//Ricardo Magno - (C0622403) - Inicio - 10/11/2021 - Campos no export da Lista para excel.
			// aCols.push({
			// 	label: this.getResourceBundle().getText("lblReservaIt"), //"Reserva/Item",
			// 	width: "15",
			// 	property: ["Reserva", "ItemReserva"],
			// 	template: "{0}/{1}"
			// });

			aCols.push({
				label: this.getResourceBundle().getText("lblReserva"), //"Reserva",
				property: "Reserva",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblReservaItem"), //"Item Reserva",
				property: "ItemReserva",
				type: "string",
				width: "12"
			});

			// aCols.push({
			// 	label: this.getResourceBundle().getText("lblRequisicaoIt"), //"Requisicao/Item",
			// 	width: "15",
			// 	property: ["CodRequisicao", "ItemRequisicao"],
			// 	template: "{0}/{1}"
			// });

			aCols.push({
				label: this.getResourceBundle().getText("lblRequisicao"), //"Requisicao",
				property: "CodRequisicao",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblRequisicaoItem"), //"Item",
				property: "ItemRequisicao",
				type: "string",
				width: "12"
			});

			// aCols.push({
			// 	label: this.getResourceBundle().getText("lblPedidoIt"), //"Pedido/Item",
			// 	width: "15",
			// 	property: ["NumDocCompra", "NumItemDocCompra"],
			// 	template: "{0}/{1}"
			// });

			//
			aCols.push({
				label: this.getResourceBundle().getText("lblPedidoItem"), //"Item ",
				property: "NumItemDocCompra",
				type: "string",
				width: "12"
			});

			//Início - Gabriel Aquino - C0621885 - 10/07/2023 - Multiplicação dos campos: Valor Pedido X Item do Pedido.
			aCols.push({
				label: this.getResourceBundle().getText("lblValorTotalPedido"),
				property: "ValorPedido",
				/*type: sap.ui.export.EdmType.Currency,
				unitProperty: "Moeda",
				displayUnit: false,
				width: 12*/
				type: sap.ui.export.EdmType.Number,
				scale: 2,
				delimiter: true,
				width: 12
			});
			//Fim - Gabriel Aquino - C0621885 - 10/07/2023 - MMultiplicação dos campos: Valor Pedido X Item do Pedido.

			//Início - Gabriel Aquino - C0621885 - 03/08/2023 - Inclusão do campo Processamento do Pedido.
			aCols.push({
				label: this.getResourceBundle().getText("lblProcessamentoPedido"),
				//Início - Gabriel Aquino - C0621885 - 11/10/2023 - Correção de property.
				//property: "ValorPedido",
				property: "MsgProcPedido",
				//Fim - Gabriel Aquino - C0621885 - 11/10/2023 - Correção de property.
				type: "string",
				width: "12"
			});
			//Fim - Gabriel Aquino - C0621885 - 03/08/2023 - Inclusão do campo Processamento do Pedido.

			//
			if (exportColunasVisiveis.VisiblePedidoIt == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPedido"), //"Pedido",
					property: "NumDocCompra",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisiblePedidoIt == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPedidoItem"), //"Item ",
					property: "NumItemDocCompra",
					type: "string",
					width: "12"
				});
			}

			//
			//Ricardo Magno - (C0622403) - Fim - 10/11/2021 - Campos no export da Lista para excel.
			aCols.push({
				label: this.getResourceBundle().getText("lblStatusEtapa"), //"Status Etapa",
				property: "StatusEtapa",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblStatusEntrega"), //"Status Entrega",
				property: "DescStatus",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblMaterial"), //"Material",
				property: "Material",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDescMaterial"), //"Desc. Material",
				property: "DescMaterial",
				type: "string",
				width: "12"
			});

			// Início - Gabriel Aquino - C0621885 - 31/03/2022 - Backlog 532184.
			if (exportColunasVisiveis.VisibleTextoItemLinha1 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblTextoItemLinha1"), //"Texto de Item 1ª Linha",
					property: "TextoItemLinha1",
					type: "string",
					width: "12"
				});
			}
			// Fim - Gabriel Aquino - C0621885 - 31/03/2022 - Backlog 532184.
			// Inicio - Ricardo Magno - (C0622403) - 27/10/2021 - Correção para dias restantes negativos.
			if (exportColunasVisiveis.VisibleDiasIntervalo == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDiasIntervalo"), //"Dias p/ Dt. Necessidade",
					property: "DiasIntervalo",
					type: "number",
					width: "12"
				});
			}
			// Fim - Ricardo Magno - (C0622403) - 27/10/2021 - Correção para dias restantes negativos.

			aCols.push({
				label: this.getResourceBundle().getText("lblRiscoCMA"), //"Risco",
				property: "RiscoCMA",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataNecessidade"), //"Dt. Necessidade",
				property: "DataNecessidadeRes",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblUnidMedida"), //"Unidade de medida",
				property: "UnidMedida",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblQtdSolicitada"), //"Qtd. Solicitada",
				property: "QtdeSolicitada",
				type: sap.ui.export.EdmType.Number,
				scale: 2,
				delimiter: true,
				width: 12
			});

			if (exportColunasVisiveis.VisibleQtdRetirada == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblQtdRetirada"), //"Qtd. Retirada",
					property: "QtdRetirada",
					type: sap.ui.export.EdmType.Number,
					scale: 2,
					delimiter: true,
					width: 12
				});
			}

			aCols.push({
				label: this.getResourceBundle().getText("lblDataRemessa"), //"Dt. Remessa",
				property: "DataRemessa",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataAcordForn"), //"Dt. acordada fornec",
				property: "DataAcordadacomFornecedor",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			if (exportColunasVisiveis.VisiblePartNumber == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPartNumber"), //"PartNumber",
					//property: "NumMatFornecedor",
					property: "PartNumber",
					type: "string",
					width: "12"
				});
			}

			aCols.push({
				label: this.getResourceBundle().getText("lblDescFornecedor"), //"Fornecedor",
				property: "DescFornecedor",
				type: "string",
				width: "12"
			});

			//Início - Gabriel Aquino - C0621885 - 08/08/2023 - Disponibilizando campo Motivo de Rejeição.
			aCols.push({
				label: this.getResourceBundle().getText("lblDescMotivoRejeicaoReq"), //Motivo de Rejeição
				property: "DescMotivoRejeicaoReq",
				type: "string",
				width: "12"
			});
			//Fim - Gabriel Aquino - C0621885 - 08/08/2023 - Disponibilizando campo Motivo de Rejeição.

			aCols.push({
				label: this.getResourceBundle().getText("lblMoeda"), //"Moeda",
				property: "Moeda",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblValor"), //"Valor",
				property: "Valor",
				//type: "string",
				//Início - Gabriel Aquino - C0621885 - 10/10/2023 - Troca de type. 
				//type: 'sap.ui.model.type.Currency',
				//type: 'sap.ui.export.EdmType.Currency',
				//Fim - Gabriel Aquino - C0621885 - 10/10/2023 - Troca de type. 
				//width: "12"
				type: sap.ui.export.EdmType.Number,
				scale: 2,
				delimiter: true,
				width: 12
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblValorPedido"), //"Valor Pedido",
				property: "MontanteCond",
				/*type: sap.ui.export.EdmType.Currency,
				unitProperty: "Moeda",
				displayUnit: false,
				width: 12*/
				type: sap.ui.export.EdmType.Number,
				scale: 2,
				delimiter: true,
				width: 12
			});

			aCols.push({
				label: this.getResourceBundle().getText("Reserva"), //"Dt. Reserva",
				property: "DataReserva",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataCriacaoReq"), //"Dt. criação req.",
				property: "DataSolicRequisicao",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblAprovReq"), //"Dt. aprov. req.",
				property: "DataAprovacaoReq",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataCriacaoPedido"), //"Dt. criação pedido",
				property: "DataCriacaoPedido",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataAceiteForn"), //"Dt. aceite fornec.",
				property: "DataAceiteFornecedor",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			//Início - Gabriel Aquino - C0621885 - 13/04/2023 - Adicionando campo Dt. nota fiscal.
			aCols.push({
				label: this.getResourceBundle().getText("lblDataNotaFiscal"), //Dt. nota fiscal
				property: "DataGeracaoNotaFiscal",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});
			//Fim - Gabriel Aquino - C0621885 - 13/04/2023 - Adicionando campo Dt. nota fiscal.

			aCols.push({
				label: this.getResourceBundle().getText("lblCriacaoFornec"), //"Dt. criação Fornec.",
				property: "DataCriacaoFornecimento",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblPrevColeta"), //"Dt. prev. coleta",
				property: "DataPrevColetaMat",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblColeta"), //"Dt. coleta",
				property: "DataMatColetado",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblRecebimentoCte"), //"Dt. Receb. CTe.",
				property: "DataRecebimentoCTE",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataChegadaPortaria"), //"Dt. cheg. portaria.",
				property: "DataChegadaPortaria",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataMercReceb"), //"Dt. merc. receb.",
				property: "DataMercadoriaRecebida",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataEntrega"), //"Dt. Entrega",
				property: "DataEntrega",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataVencimentoOM"), //"Dt. Venc. da  Ordem",
				property: "DataVencimentoOM",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			/*if (exportColunasVisiveis.VisibleCentro == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCentro"), //"Centro",
					property: "Centro",
					type: "string",
					width: "12"
				});
			}*/

			if (exportColunasVisiveis.VisibleRecebedor == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblRecebedor"), //"Recebedor",
					property: "Recebedor",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleDeposito == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDeposito"), //"Depósito",
					property: "Deposito",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisiblePontoDescarga == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPontoDescarga"), //"Ponto de Descarga",
					property: "PontoDescarga",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleRelevancia == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblRelevancia"), //"Relevância",
					property: "Relevancia",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleRequisitante == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblRequisitante"), //"Requisitante",
					property: "Requisitante",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisiblePrazoEntregaDias == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPrazoEntregaDias"), //"Prazo Entrega (dias)",
					property: "PrazoEntregaDias",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleContratoLinha == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblContrato"), //"Contrato",
					property: "Contrato",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleTextoItemLinha1 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblLinha"), //"Linha",
					property: "Linha",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisiblePercDistribuicao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPercDistrib"), //"Percentual distrib. item",
					property: "PercDistribuicao",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleComRegistroFinal == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblLinhaRegistroFinal"), //"Linha com registro final",
					property: "ComRegistroFinal",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleChegadaMatAposVenc == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblChegadaMatAposVenc"), //"Cheg. Material após Dt. Venc. Ordem",
					property: "ChegadaMatAposVenc",
					type: "string",
					width: 25
				});
			}

			/*if (exportColunasVisiveis.VisibleComRegistroFinal) {
				aCols.push({
					label: this.getResourceBundle().getText("lblLinhaRegistroFinal"), //"Linha com registro final",
					property: "ComRegistroFinal",
					type: "string",
					width: "12"
				});
			}*/

			/*if (exportColunasVisiveis.VisibleFollowUPcomFornecedor) {
				aCols.push({
					label: this.getResourceBundle().getText("lblFollowUpForn"), //"Follow-up Fornecedor",
					property: "FollowUPcomFornecedor",
					type: "string",
					width: "12"
				});
			}*/
			// Inicio - Ricardo Magno - (C0622403) - 27/10/2021 - Correção para dias restantes negativos.todo
			if (exportColunasVisiveis.VisibleDiasIntervalo == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDiasIntervaloRemessa"), //"Dias p/ dt remessa",
					property: "DiasIntervalo",
					type: "number",
					width: "12"
				});
			}
			// Fim - Ricardo Magno - (C0622403) - 27/10/2021 - Correção para dias restantes negativos.

			aCols.push({
				label: this.getResourceBundle().getText("lblNfe"), //"NFe - Nota fiscal eletr",
				property: "NFeGRC",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblFornecimento"), //"Fornecimento",
				property: "Fornecimento",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblItem"), //"Item",
				property: "ItemFornecimento",
				type: "decimal",
				width: "12"
			});

			if (exportColunasVisiveis.VisibleNumASN == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblAsn"), //"Nº ASN",
					property: "NumASN",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleNumCTe == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCteConhecTranspEletr"), //"Nº ASN",
					property: "NumCTE",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisiblePassaporte == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPassaporte"), //"Passaporte",
					property: "PassaportePassword",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleDataUltModifReq == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataUltModifReq"), //"Dt. ult.modif.req.",
					property: "DataUltModifReq",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveis.VisibleDataCriacaoASN == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataCriacaoAsn"), //"Dt. criacao ASN",
					property: "DataCriacaoASN",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveis.VisibleDataAceiteASN == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataAceiteASN"), //"Dt. ASN aceito",
					property: "DataAceiteASN",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveis.VisibleDataRejeicaoASN == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataRejeicaoASN"), //"Dt. ASN rejeitado",
					property: "DataRejeicaoASN",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveis.VisibleDataCancASN == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataCancASN"), //"Dt. ASN cancelada",
					property: "DataCancASN",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveis.VisibleDataCriacaoPassaporte == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataCriacaoPassaporte"), //"Dt. criacao passap.",
					property: "DataCriacaoPassaporte",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveis.VisibleDataLibPostoAvanc == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataLibPostoAvanc"), //"Dt. lib.posto avanc.",
					property: "DataLibPostoAvanc",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveis.VisibleDataRejeicaoReq == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataRejeicaoReq"), //"Dt. rejeicao req.",
					property: "DataRejeicaoReq",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveis.VisibleCodRejeicaoReq == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCodRejeicaoReq"), //"Cod. rejeicao req.",
					property: "CodRejeicaoReq",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleMotivoRejeicaoReq == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblMotivoRejeicaoReq"), //"Motivo rejeicao req.",
					property: "MotivoRejeicaoReq",
					type: "string",
					width: "12"
				});
			}
			
			//Início - Gabriel Aquino - C0621885 - 28/11/2023 - Inclusão do campo Tipo de Movimento
			aCols.push({
					label: this.getResourceBundle().getText("txtTipoMovimento"), //Tipo de Movimento.
					property: "TipoMovimento",
					type: "string",
					width: "12"
				});
			//Fim - Gabriel Aquino - C0621885 - 28/11/2023 - Inclusão do campo Tipo de Movimento.

			//Ínício - Gabriel Aquino - C0621885 - 12/04/2023 -  Adicionando campo Item Eliminado.
			aCols.push({
				label: this.getResourceBundle().getText("lblItemEliminado"), //"Item Eliminado"
				//Início - Gabriel Silva - C0621885 - 17/09/2024 - Apontamento para novo campo
				property: "ItemEliminado",
				//Fim - Gabriel Silva - C0621885 - 17/09/2024 - Apontamento para novo campo
				type: "string",
				width: "12"
			});
			//Fim - Gabriel Aquino - C0621885 - 12/04/2023 -  Adicionando campo Item Eliminado.
			
			//Ínício - Gabriel Aquino - C0621885 - 26/02/2024 -  Adicionando campo PedidoRejeitado.
			aCols.push({
				label: this.getResourceBundle().getText("lblPedidoRejeitado"), //"PedidoRejeitado"
				property: "PedidoRejeitado",
				type: "string",
				width: "12"
			});
			//Fim - Gabriel Aquino - C0621885 - 26/02/2024 -  Adicionando campo PedidoRejeitado.

			// Início - Gabriel Aquino - C0621885 - Descomentando campos Diretoria - 25/05/2023. 
			if (exportColunasVisiveis.VisibleDirectPM001 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDiretoria"), //"Diretoria
					property: "Dir",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleDirectExecPM001 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDiretoriaExecutiva"), //"Diretoria Executiva",
					property: "DirExec",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleGerenciaGeralPM001 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblGerenciaGeral"), //"Gerência Geral",
					property: "GerExec",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleGerenciaAreaPM001 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblGerenciaArea"), //"Gerência Area",
					property: "GerArea",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveis.VisibleSupervResponsavelPM001 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblSupervisao"), //"Supervisão",
					property: "Superv",
					type: "string",
					width: "12"
				});
			}
			// Fim - Gabriel Aquino - C0621885 - Descomentando campos Diretoria - 25/05/2023. 

			return aCols;
		},

		/*forEachColunasExport: function (aItens, exportColunasVisiveisRes, exportColunasVisiveisReq) {
			// Preenche valores na nova coluna
			var aItens = [];
			var exportColunasVisiveisReq = this.getView().getModel("oColModel").getData().ReqVisibleColumns;
			var exportColunasVisiveisRes = this.getView().getModel("oColModel").getData().VisibleColumns;

			//aItens.forEach(function (item) {

				if (exportColunasVisiveisRes) {
					aItens = "X"; // preenche "X" se exportColunasVisiveisRes for verdadeiro
				} else {
					aItens = ""; // deixa vazio se exportColunasVisiveisRes for falso
				}
			//});

			//aItens.forEach(function (item) {

				if (exportColunasVisiveisReq) {
					aItens = "X"; // preenche "X" se exportColunasVisiveisReq for verdadeiro
				} else {
					aItens = ""; // deixa vazio se exportColunasVisiveisReq for falso
				}
			//});
		},*/

		// Início - Gabriel Aquino - C0621885 - 05/01/2023 - Unificação do arquivo de exportação.
		createColumnUnified: function () {
			//var aItens = [];
			var aCols = [];
			var exportColunasVisiveisReq = this.getView().getModel("oColModel").getData().ReqVisibleColumns;
			var exportColunasVisiveisRes = this.getView().getModel("oColModel").getData().VisibleColumns;

			// Início - Gabriel Aquino - C0621885 - 26/04/2023 - Identificação de Tipo REQ/RES na exportação.
			if (exportColunasVisiveisReq.VisibleTipo && exportColunasVisiveisRes.VisibleTipo) {
				aCols.push({ //Coluna de Identificação de Tipo RES/REQ na exportação.
					label: this.getResourceBundle().getText("lblTipoREQRES"),
					property: "Tipo",
					type: "string",
					width: "12"
				});
			}
			// Fim - Gabriel Aquino - C0621885 - 26/04/2023 - Identificação de Tipo REQ/RES na exportação.

			// if (exportColunasVisiveisReq.VisibleCodOrdem == true || exportColunasVisiveisRes.VisibleCodOrdem == true) {
			aCols.push({
				label: this.getResourceBundle().getText("lblCodOrdem"), //N° da Ordem.
				property: "CodOrdem",
				type: "string",
				width: "12"
			});
			// }
			// Inicio - Ricardo Magno - (C0622403) - 02/03/2023 - Exportação da descrição e status da ordem

			aCols.push({
				label: this.getResourceBundle().getText("lblDescOrdem"), //"Desc da Ordem",
				property: "DescOrdem",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblStatusUsuario"), //"Status Usuario",
				property: "TxtStatusUsuario",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblStatusSistema"), //"Status Sistema,
				property: "TxtStatusSistema",
				type: "string",
				width: "12"
			});
			// Fim - Ricardo Magno - (C0622403) - 02/03/2023 - Exportação da descrição e status da ordem
			//
			/*aCols.push({
				label: this.getResourceBundle().getText("lblDataUltModifReq"), //"Dt. ult.modif.req.",
				property: "DataUltModifReq",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});*/

			/*aCols.push({
				label: this.getResourceBundle().getText("lblDataCriacaoAsn"), //"Dt. criacao ASN",
				property: "DataCriacaoASN",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});*/

			/*aCols.push({
				label: this.getResourceBundle().getText("lblDataAceiteASN"), //"Dt. ASN aceito",
				property: "DataAceiteASN",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});*/

			/*aCols.push({
				label: this.getResourceBundle().getText("lblDataRejeicaoASN"), //"Dt. ASN rejeitado",
				property: "DataRejeicaoASN",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});*/

			/*aCols.push({
				label: this.getResourceBundle().getText("lblDataCancASN"), //"Dt. ASN cancelada",
				property: "DataCancASN",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});*/

			/*aCols.push({
				label: this.getResourceBundle().getText("lblDataCriacaoPassaporte"), //"Dt. criacao passap.",
				property: "DataCriacaoPassaporte",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});*/

			/*aCols.push({
				label: this.getResourceBundle().getText("lblDataLibPostoAvanc"), //"Dt. lib.posto avanc.",
				property: "DataLibPostoAvanc",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});*/

			/*aCols.push({
				label: this.getResourceBundle().getText("lblDataRejeicaoReq"), //"Dt. rejeicao req.",
				property: "DataRejeicaoReq",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});*/

			/*aCols.push({
				label: this.getResourceBundle().getText("lblCodRejeicaoReq"), //"Cod. rejeicao req.",
				property: "CodRejeicaoReq",
				type: "string",
				width: "12"
			});*/

			/*aCols.push({
				label: this.getResourceBundle().getText("lblMotivoRejeicaoReq"), //"Motivo rejeicao req.",
				property: "MotivoRejeicaoReq",
				type: "string",
				width: "12"
			});*/

			//
			//

			//
			//Início - Gabriel Aquino - C0621885 - 25/07/2023 - Inclusão do campo Status de erro de processamento.
			aCols.push({
				label: this.getResourceBundle().getText("lblStatusProc"), //Status de Processamento
				property: "StatusProcRequisicao",
				type: "string",
				width: "12"
			});
			//Fim - Gabriel Aquino - C0621885 - 25/07/2023 - Inclusão do campo Status de erro de processamento.

			/*aCols.push({
				label: this.getResourceBundle().getText("lblDiretoriaExecutiva"), //"Diretoria Executiva",
				property: "DirExec",
				type: "string",
				width: "12"
			});*/
			//
			if (exportColunasVisiveisReq.VisibleTipoOrdem == true || exportColunasVisiveisRes.VisibleTipoOrdem == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblTipoOrdem"), //"Tipo da Ordem",
					property: "TipoOrdem",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleContaRazao == true || exportColunasVisiveisRes.VisibleContaRazao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblContaRazao"), //"Conta Razao",
					property: "ContaRazao",
					type: "string",
					width: "12"
				});
			}

			//Início - Gabriel Aquino - C0621885 - 02/02/2023 - Inserindo campo Descr. Conta Razão na exportação.
			if (exportColunasVisiveisReq.VisibleDescContaRazao == true || exportColunasVisiveisRes.VisibleDescContaRazao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("TextoDasContasDoRazao"), //"Descr. Conta Razao",
					property: "TextoDasContasDoRazao",
					type: "string",
					width: "12"
				});
			}
			//Fim - Gabriel Aquino - C0621885 - 02/02/2023 - Inserindo campo Descr. Conta Razão na exportação.

			if (exportColunasVisiveisReq.VisibleCentroCusto == true || exportColunasVisiveisRes.VisibleCentroCusto == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCentroCusto"), //"Centro de Custo",
					property: "CentroCusto",
					type: "string",
					width: "12"
				});
			}

			//Início - Gabriel Aquino - C0621885 - 02/02/2023 - Inserindo campo Descr. Centro de Custo na exportação.
			if (exportColunasVisiveisReq.VisibleDescCentroCusto == true || exportColunasVisiveisRes.VisibleDescCentroCusto == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDescCentroCusto"), //"Descr. Centro de Custo",
					property: "DescricaoCentroCusto",
					type: "string",
					width: "12"
				});
			}
			//Fim - Gabriel Aquino - C0621885 - 02/02/2023 - Inserindo campo Descr. Centro de Custo na exportação.

			//if (exportColunasVisiveisReq.VisibleOrdemOper == true || exportColunasVisiveisRes.VisibleOrdemOper == true) { //ALTERAÇÃO
			aCols.push({
				label: this.getResourceBundle().getText("lblTarefa"), // "Operação",
				property: "Tarefa",
				type: "string",
				width: "12"
			});
			//}

			aCols.push({
				label: this.getResourceBundle().getText("lblReserva"), //Reserva/Reserva
				property: "Reserva",
				type: "string",
				width: "12",
				//tamplate: "{0}, {1}"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblReservaItem"), //Item/Reserva
				property: "ItemReserva",
				type: "string",
				width: "12",
				//tamplate: "{0}, {1}"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblRequisicao"), //"Requisicao",
				property: "CodRequisicao",
				//
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblRequisicaoItem"), //"Item",
				property: "ItemRequisicao",
				type: "string",
				width: "12"
			});

			//Início - Gabriel Aquino - C0621885 - 13/04/2023 - Adicionando campo Dt. nota fiscal.
			aCols.push({
				label: this.getResourceBundle().getText("lblDataNotaFiscal"), //Dt. nota fiscal
				property: "DataGeracaoNotaFiscal",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});
			//Fim - Gabriel Aquino - C0621885 - 13/04/2023 - Adicionando campo Dt. nota fiscal.

			aCols.push({
				label: this.getResourceBundle().getText("lblCriacaoFornec"), //"Dt. criação Fornec.",
				property: "DataCriacaoFornecimento",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblPrevColeta"), //"Dt. prev. coleta",
				property: "DataPrevColetaMat",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblColeta"), //"Dt. coleta",
				property: "DataMatColetado",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblRecebimentoCte"), //"Dt. Receb. CTe.",
				property: "DataRecebimentoCTE",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataChegadaPortaria"), //"Dt. cheg. portaria.",
				property: "DataChegadaPortaria",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataMercReceb"), //"Dt. merc. receb.",
				property: "DataMercadoriaRecebida",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			// aCols.push({
			// 	label: this.getResourceBundle().getText("lblReservaRequisicao"), //Reserva/Requisições
			// 	property: "CodReserva",
			// 	type: "string",
			// 	width: "12",
			// 	//tamplate: "{0}, {1}"
			// });

			// aCols.push({
			// 	label: this.getResourceBundle().getText("lblItemRequisição"), //Item/Requisições
			// 	property: "Item",
			// 	type: "string",
			// 	width: "12",
			// 	//tamplate: "{0}, {1}"
			// });

			//if (exportColunasVisiveisReq.VisibleStatusQtde == true || exportColunasVisiveisRes.VisibleStatusQtde == true) {
			aCols.push({
				label: this.getResourceBundle().getText("lblStatusQtde"), //Status Qtd.
				property: "StatusQtde",
				type: "string",
				width: "12"
			});
			//}

			//if (exportColunasVisiveisReq.VisibleDescStatus == true || exportColunasVisiveisRes.VisibleDescStatus == true) {
			aCols.push({
				label: this.getResourceBundle().getText("lblStatusEntrega"), //"Status Entrega",
				property: "DescStatus",
				type: "string",
				width: "12"
			});
			//}

			//if (exportColunasVisiveisReq.VisibleMaterial == true || exportColunasVisiveisRes.VisibleMaterial == true) {
			aCols.push({
				label: this.getResourceBundle().getText("lblMaterial"), //"Material",
				property: "Material",
				type: "string",
				width: "12"
			});
			//}

			//if (exportColunasVisiveisReq.VisibleDescMaterial == true || exportColunasVisiveisRes.VisibleDescMaterial == true) {
			aCols.push({
				label: this.getResourceBundle().getText("lblDescMaterial"), //"Desc. Material",
				property: "DescMaterial",
				type: "string",
				width: "12"
			});
			//}

			// Início - Gabriel Aquino - C0621885 - 31/03/2022 - Backlog 532184.
			if (exportColunasVisiveisReq.VisibleTextoItemLinha1 == true || exportColunasVisiveisRes.VisibleTextoItemLinha1 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblTextoItemLinha1"), //"Texto de Item 1ª Linha",
					property: "TextoItemLinha1",
					type: "string",
					width: "12"
				});
			}
			// Fim - Gabriel Aquino - C0621885 - 31/03/2022 - Backlog 532184.

			if (exportColunasVisiveisReq.VisiblePartNumber == true || exportColunasVisiveisRes.VisibleNumMatFornecedor == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPartNumber"), //PartNumber
					//property: "NumMatFornecedor",
					property: "PartNumber",
					type: "string",
					width: "12"
				});
			}

			aCols.push({
				label: this.getResourceBundle().getText("lblDescFornecedor"), //"Fornecedor",
				property: "DescFornecedor",
				type: "string",
				width: "12"
			});

			if (exportColunasVisiveisReq.VisibleNomeFornecedor == true || exportColunasVisiveisRes.VisibleNomeFornecedor == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblNomeFornecedor"), //"Fornecedor",
					property: "NomeFornecedor",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleRevisao == true || exportColunasVisiveisRes.VisibleRevisao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblRevisao"), //Revisão
					property: "Revisao",
					type: "string",
					width: "12"
				});
			}

			/*if (exportColunasVisiveisReq.VisibleCentro == true || exportColunasVisiveisRes.VisibleCentroPlanejamento == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCentro"), //"Centro de Planejamento",
					property: "Centro",
					type: "string",
					width: "12"
				});
			}*/

			if (exportColunasVisiveisReq.VisibleRecebedor == true || exportColunasVisiveisRes.VisibleRecebedor == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblRecebedor"), //"Recebedor",
					property: "Recebedor",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleDeposito == true || exportColunasVisiveisRes.VisibleDeposito == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDeposito"), //"Depósito",
					property: "Deposito",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisiblePontoDescarga == true || exportColunasVisiveisRes.VisiblePontoDescarga == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPontoDescarga"), //"Ponto de Descarga",
					property: "PontoDescarga",
					type: "string",
					width: "12"
				});
			}

			//if (exportColunasVisiveisReq.VisibleDataReserva == true || exportColunasVisiveisRes.VisibleDataReserva == true) {
			aCols.push({
				label: this.getResourceBundle().getText("Reserva"), //"Dt. Reserva",
				property: "DataReserva",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});
			//}

			aCols.push({
				label: this.getResourceBundle().getText("lblDataCriacaoReq"), //"Dt. criação req.",
				property: "DataSolicRequisicao",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblAprovReq"), //"Dt. aprov. req.",
				property: "DataAprovacaoReq",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataCriacaoPedido"), //"Dt. criação pedido",
				property: "DataCriacaoPedido",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataAceiteForn"), //"Dt. aceite fornec.",
				property: "DataAceiteFornecedor",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			//if (exportColunasVisiveisReq.VisibleDataEstimada == true || exportColunasVisiveisRes.VisibleDataEstimada == true) {
			aCols.push({
				label: this.getResourceBundle().getText("lblDataEstimada"), //"Dt. Estimada",
				property: "DataEstimada",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});
			//}

			//if (exportColunasVisiveisReq.VisibleDataEntrega == true || exportColunasVisiveisRes.VisibleDataEntrega == true) {
			aCols.push({
				label: this.getResourceBundle().getText("lblDataEntrega"), //"Dt. Entrega",
				property: "DataEntrega",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});
			//}

			aCols.push({
				label: this.getResourceBundle().getText("lblDataVencimentoOM"), //"Dt. Venc. da  Ordem",
				property: "DataVencimentoOM",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			if (exportColunasVisiveisReq.VisibleDiaSemana == true || exportColunasVisiveisRes.VisibleDiaSemana == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDiaSemana"), //"Dt. Neces. - Dia Sem.",
					property: "DiaSemana",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleDiasIntervalo == true || exportColunasVisiveisRes.VisibleDiasIntervalo == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDiasIntervalo"), //"Dias p/ Dt. Necessidade",
					property: "DiasIntervalo",
					type: "number",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleUnidMedida == true || exportColunasVisiveisRes.VisibleUnidMedida == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblUnidMedida"), //"Unidade de medida",
					property: "UnidMedida",
					type: "string",
					width: "12"
				});
			}

			aCols.push({
				label: this.getResourceBundle().getText("lblQtdSolicitada"), //"Qtd. Solicitada",
				property: "QtdeSolicitada",
				type: sap.ui.export.EdmType.Number,
				scale: 2,
				delimiter: true,
				width: 12
			});

			if (exportColunasVisiveisReq.VisibleQtdNecessaria == true || exportColunasVisiveisRes.VisibleQtdNecessaria == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblQtdNecessaria"), //"Qtd. Necessária",
					property: "QtdNecessaria",
					type: sap.ui.export.EdmType.Number,
					scale: 2,
					delimiter: true,
					width: 12
				});
			}

			if (exportColunasVisiveisReq.VisibleQtdConfirmada == true || exportColunasVisiveisRes.VisibleQtdConfirmada == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblQtdConfirmada"), //"Qtd. Confirmada",
					property: "QtdConfirmada",
					type: sap.ui.export.EdmType.Number,
					scale: 2,
					delimiter: true,
					width: 12
				});
			}

			if (exportColunasVisiveisReq.VisibleQtdRetirada == true || exportColunasVisiveisRes.VisibleQtdRetirada == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblQtdRetirada"), //"Qtd. Retirada",
					property: "QtdRetirada",
					type: sap.ui.export.EdmType.Number,
					scale: 2,
					delimiter: true,
					width: 12
				});
			}

			aCols.push({
				label: this.getResourceBundle().getText("lblDataRemessa"), //"Dt. Remessa",
				property: "DataRemessa",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblDataAcordForn"), //"Dt. acordada fornec",
				property: "DataAcordadacomFornecedor",
				type: exportLibrary.EdmType.Date,
				format: this.getResourceBundle().getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});

			//if (exportColunasVisiveisReq.VisibleEstoqueAtual == true || exportColunasVisiveisRes.VisibleEstoqueAtual == true) {
			aCols.push({
				label: this.getResourceBundle().getText("lblEstoqueAtual"), //"Estoque atual",
				property: "EstoqueAtual",
				/*type: "string",
				width: "12"*/
				type: sap.ui.export.EdmType.Number,
				scale: 2,
				delimiter: true,
				width: 12
			});
			//}

			if (exportColunasVisiveisReq.VisibleRelevancia == true || exportColunasVisiveisRes.VisibleRelevancia == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblRelevancia"), //"Relevância",
					property: "Relevancia",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleMoeda == true || exportColunasVisiveisRes.VisibleMoeda == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblMoeda"), //"Moeda",
					property: "Moeda",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleValor == true || exportColunasVisiveisRes.VisibleValor == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblValor"), //"Valor Requisição",
					property: "Valor",
					/*type: sap.ui.export.EdmType.Currency,
					unitProperty: "Moeda",
					displayUnit: false,
					width: 12*/
					type: sap.ui.export.EdmType.Number,
					scale: 2,
					delimiter: true,
					width: 12
				});
			}

			aCols.push({
				label: this.getResourceBundle().getText("lblValorPedido"), //"Valor Pedido",
				property: "MontanteCond",
				/*type: sap.ui.export.EdmType.Currency,
				unitProperty: "Moeda",
				displayUnit: false,
				width: 12*/
				type: sap.ui.export.EdmType.Number,
				scale: 2,
				delimiter: true,
				width: 12
			});

			if (exportColunasVisiveisReq.VisibleRequisitante == true || exportColunasVisiveisRes.VisibleRequisitante == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblRequisitante"), //"Requisitante",
					property: "Requisitante",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisiblePrazoEntregaDias == true || exportColunasVisiveisRes.VisiblePrazoEntregaDias == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPrazoEntregaDias"), //"Prazo Entrega (dias)",
					property: "PrazoEntregaDias",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleContratoLinha == true || exportColunasVisiveisRes.VisibleContratoLinha == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblContrato"), //"Contrato",
					property: "Contrato",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleTextoItemLinha1 == true || exportColunasVisiveisRes.VisibleTextoItemLinha1 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblLinha"), //"Linha",
					property: "Linha",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisiblePercDistribuicao == true || exportColunasVisiveisRes.VisiblePercDistribuicao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPercDistrib"), //"Percentual distrib. item",
					property: "PercDistribuicao",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleComRegistroFinal == true || exportColunasVisiveisRes.VisibleComRegistroFinal == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblLinhaRegistroFinal"), //"Linha com registro final",
					property: "ComRegistroFinal",
					type: "string",
					width: "12"
				});
			}

			//if (exportColunasVisiveisReq.VisibleRiscoCMA == true || exportColunasVisiveisRes.VisibleRiscoCMA == true) {
			aCols.push({
				label: this.getResourceBundle().getText("lblRiscoCMA"), //"Risco",
				property: "RiscoCMA",
				type: "string",
				width: "12"
			});
			//}

			if (exportColunasVisiveisReq.VisibleDataNecessidade == true || exportColunasVisiveisRes.VisibleDataNecessidade == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataNecessidade"), //"Dt. Necessidade",
					property: "DataNecessidade",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveisReq.VisibleAvaliacaoCMA == true || exportColunasVisiveisRes.VisibleAvaliacaoCMA == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblAvaliacaoCMA"), //"Priorização",
					property: "AvaliacaoCMA",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleCodLocalInstalacao == true || exportColunasVisiveisRes.VisibleCodLocalInstalacao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCodLocalInstalacao"), //"Local de Instalação",
					property: "CodLocalInstalacao",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleLocalInstalacao == true || exportColunasVisiveisRes.VisibleLocalInstalacao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblLocalInstalacao"), //"Desc. Local de Instalação",
					property: "LocalInstalacao",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleCodEqpto == true || exportColunasVisiveisRes.VisibleCodEqpto == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCodEqpto"), //"Equipamento",
					property: "CodEqpto",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleEquipamento == true || exportColunasVisiveisRes.VisibleEquipamento == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblEquipamento"), //"Desc. Equipamento",
					property: "Equipamento",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleCentroPlanejamento == true || exportColunasVisiveisRes.VisibleCentroPlanejamento == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCentroPlanejamento"), //"Centro de Planejamento",
					property: "CentroPlanejamento",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleCentroCentroTrab == true || exportColunasVisiveisRes.VisibleCentroCentroTrab == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCentroCentroTrab"), //"Centro do Centro de Trabalho",
					property: "CentroCentroTrab",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleAtivoCritico == true || exportColunasVisiveisRes.VisibleAtivoCritico == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblAtivoCritico"), //"Ativo Crítico",
					property: "AtivoCritico",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleGrpPlanejamento == true || exportColunasVisiveisRes.VisibleGrpPlanejamento == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblGrpPlanejamento"), //"Grp. Planejamento",
					property: "GrpPlanejamento",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleDescGrpPlanejamento == true || exportColunasVisiveisRes.VisibleDescGrpPlanejamento == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDescGrpPlanejamento"), //"Desc. Grp. Planejamento",
					property: "DescGrpPlanejamento",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleGrpPlanejamento == true || exportColunasVisiveisRes.VisibleGrpPlanejamento == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCentroTrb"), //"Centro de Trabalho",
					property: "CentroTrb",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleCategoriaItem == true || exportColunasVisiveisRes.VisibleCategoriaItem == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCategoriaItem"), //"Categoria do Item",
					property: "CategoriaItem",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleCtgAvaliacao == true || exportColunasVisiveisRes.VisibleCtgAvaliacao == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCtgAvaliacao"), //"Categoria Avaliação",
					property: "CtgAvaliacao",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleStatusMaterial == true || exportColunasVisiveisRes.VisibleStatusMaterial == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblStatusMaterial"), //"Status do Material",
					property: "StatusMaterial",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleCodigoABC == true || exportColunasVisiveisRes.VisibleCodigoABC == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCodigoABC"), //"Código ABC Material,
					property: "CodigoABC",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleTipoMRP == true || exportColunasVisiveisRes.VisibleTipoMRP == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblTipoMRP"), //"Tipo MRP",
					property: "TipoMRP",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisiblePrazoEntregaPrev == true || exportColunasVisiveisRes.VisiblePrazoEntregaPrev == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPrazoEntregaPrev"), //"Prazo entrega prev.",
					property: "PrazoEntregaPrev",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisiblePedidoIt == true || exportColunasVisiveisRes.VisiblePedidoIt == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPedido"), //"Pedido",
					property: "NumDocCompra",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisiblePedidoAutomatico == true || exportColunasVisiveisRes.VisiblePedidoAutomatico == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPedidoAutomatico"), //"Pedido automático",
					property: "PedidoAutomatico",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisiblePedidoIt == true || exportColunasVisiveisRes.VisiblePedidoIt == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPedidoItem"), //"Item ",
					property: "NumItemDocCompra",
					type: "string",
					width: "12"
				});
			}

			//Início - Gabriel Aquino - C0621885 - 01/09/2023 - Multiplicação dos campos: Valor Pedido X Item do Pedido.
			aCols.push({
				label: this.getResourceBundle().getText("lblValorTotalPedido"),
				property: "ValorPedido",
				/*type: sap.ui.export.EdmType.Currency,
				unitProperty: "Moeda",
				displayUnit: false,
				width: 12*/
				type: sap.ui.export.EdmType.Number,
				scale: 2,
				delimiter: true,
				width: 12
			});
			//Fim - Gabriel Aquino - C0621885 - 01/09/2023 - MMultiplicação dos campos: Valor Pedido X Item do Pedido.

			//Início - gabriel Aquino - C0621885 - 06/10/2023 - Incluindo campo à exportação unificada.
			aCols.push({
				label: this.getResourceBundle().getText("lblProcessamentoPedido"),
				//Início - Gabriel Aquino - C0621885 - 11/10/2023 - Correção de property.
				//property: "ValorPedido",
				property: "MsgProcPedido",
				//Fim - Gabriel Aquino - C0621885 - 11/10/2023 - Correção de property.
				type: "string",
				width: "12"
			});
			//Fim - gabriel Aquino - C0621885 - 06/10/2023 - Incluindo campo à exportação unificada.

			aCols.push({
				label: this.getResourceBundle().getText("lblStatusEtapa"), //"Status Etapa",
				property: "StatusEtapa",
				type: "string",
				width: "12"
			});

			if (exportColunasVisiveisReq.VisiblePontoReabastec == true || exportColunasVisiveisRes.VisiblePontoReabastec == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPontoReabastec"), //"Ponto de reabast. (Qtd)",
					property: "PontoReabastec",
					/*type: "string",
					width: "12"*/
					type: sap.ui.export.EdmType.Number,
					scale: 2,
					delimiter: true,
					width: 12
				});
			}

			if (exportColunasVisiveisReq.VisibleEstoqueSegur == true || exportColunasVisiveisRes.VisibleEstoqueSegur == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblEstoqueSegur"), //"Estoque de segur. (Qtd)",
					property: "EstoqueSegur",
					/*type: "string",
					width: "12"*/
					type: sap.ui.export.EdmType.Number,
					scale: 2,
					delimiter: true,
					width: 12
				});
			}

			if (exportColunasVisiveisReq.VisibleEstoqueMaximo == true || exportColunasVisiveisRes.VisibleEstoqueMaximo == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblEstoqueMaximo"), //"Estoque máximo (Qtd)",
					property: "EstoqueMaximo",
					/*type: "string",
					width: "12"*/
					type: sap.ui.export.EdmType.Number,
					scale: 2,
					delimiter: true,
					width: 12
				});
			}

			if (exportColunasVisiveisReq.VisibleLote == true || exportColunasVisiveisRes.VisibleLote == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblLote"), //"Lote",
					property: "Lote",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleAdmLoteObrig == true || exportColunasVisiveisRes.VisibleAdmLoteObrig == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblAdmLoteObrig"), //"Adm. Lote obrigat.",
					property: "AdmLoteObrig",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleComRegistroFinal == true || exportColunasVisiveisRes.VisibleComRegistroFinal == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblComRegistroFinal"), //"Linha com registro final",
					property: "ComRegistroFinal",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleChegadaMatAposVenc == true || exportColunasVisiveisRes.VisibleChegadaMatAposVenc == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblChegadaMatAposVenc"), //"Cheg. Material após Dt. Venc. Ordem",
					property: "ChegadaMatAposVenc",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleDiasIntervalo == true || exportColunasVisiveisRes.VisibleDiasIntervalo == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDiasIntervaloRemessa"), //"Dias p/ dt remessa",
					property: "DiasIntervalo",
					type: "number",
					width: "12"
				});
			}

			aCols.push({
				label: this.getResourceBundle().getText("lblNfe"), //"NFe - Nota fiscal eletr",
				property: "NFeGRC",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblFornecimento"), //"Fornecimento",
				property: "Fornecimento",
				type: "string",
				width: "12"
			});

			aCols.push({
				label: this.getResourceBundle().getText("lblItem"), //"Item",
				property: "ItemFornecimento",
				type: "decimal",
				width: "12"
			});
			
			//Início - Gabriel Aquino - C0621885 - 28/11/2023 - Inclusão do campo Tipo de Movimento
			aCols.push({
					label: this.getResourceBundle().getText("txtTipoMovimento"), //Tipo de Movimento.
					property: "TipoMovimento",
					type: "string",
					width: "12"
				});
			//Fim - Gabriel Aquino - C0621885 - 28/11/2023 - Inclusão do campo Tipo de Movimento.

			if (exportColunasVisiveisReq.VisibleNumASN == true || exportColunasVisiveisRes.VisibleNumASN == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblAsn"), //"Nº ASN",
					property: "NumASN",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleNumCTe == true || exportColunasVisiveisRes.VisibleNumCTe == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCteConhecTranspEletr"), //"Nº ASN",
					property: "NumCTE",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisiblePassaporte == true || exportColunasVisiveisRes.VisiblePassaporte == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblPassaporte"), //"Passaporte",
					property: "PassaportePassword",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleDataUltModifReq == true || exportColunasVisiveisRes.VisibleDataUltModifReq == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataUltModifReq"), //"Dt. ult.modif.req.",
					property: "DataUltModifReq",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveisReq.VisibleDataCriacaoASN == true || exportColunasVisiveisRes.VisibleDataCriacaoASN == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataCriacaoAsn"), //"Dt. criacao ASN",
					property: "DataCriacaoASN",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveisReq.VisibleDataAceiteASN == true || exportColunasVisiveisRes.VisibleDataAceiteASN == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataAceiteASN"), //"Dt. ASN aceito",
					property: "DataAceiteASN",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveisReq.VisibleDataRejeicaoASN == true || exportColunasVisiveisRes.VisibleDataRejeicaoASN == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataRejeicaoASN"), //"Dt. ASN rejeitado",
					property: "DataRejeicaoASN",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveisReq.VisibleDataCancASN == true || exportColunasVisiveisRes.VisibleDataCancASN == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataCancASN"), //"Dt. ASN cancelada",
					property: "DataCancASN",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveisReq.VisibleDataCriacaoPassaporte == true || exportColunasVisiveisRes.VisibleDataCriacaoPassaporte ==
				true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataCriacaoPassaporte"), //"Dt. criacao passap.",
					property: "DataCriacaoPassaporte",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveisReq.VisibleDataLibPostoAvanc == true || exportColunasVisiveisRes.VisibleDataLibPostoAvanc == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataLibPostoAvanc"), //"Dt. lib.posto avanc.",
					property: "DataLibPostoAvanc",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveisReq.VisibleDataRejeicaoReq == true || exportColunasVisiveisRes.VisibleDataRejeicaoReq == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDataRejeicaoReq"), //"Dt. rejeicao req.",
					property: "DataRejeicaoReq",
					type: exportLibrary.EdmType.Date,
					format: this.getResourceBundle().getText("maskFormatDate"),
					inputFormat: "yyyymmdd",
					width: 25
				});
			}

			if (exportColunasVisiveisReq.VisibleCodRejeicaoReq == true || exportColunasVisiveisRes.VisibleCodRejeicaoReq == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblCodRejeicaoReq"), //"Cod. rejeicao req.",
					property: "CodRejeicaoReq",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleMotivoRejeicaoReq == true || exportColunasVisiveisRes.VisibleMotivoRejeicaoReq == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblMotivoRejeicaoReq"), //"Motivo rejeicao req.",
					property: "MotivoRejeicaoReq",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleFollowUPcomArmazem == true || exportColunasVisiveisRes.VisibleFollowUPcomArmazem == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblFollowUPcomArmazem"), //"Follow-up com o armazém",
					property: "FollowUPcomArmazem",
					type: "string",
					width: "12"
				});
			}

			//Início - Gabriel Aquino - C0621885 - 06/10/2023 - Incluindo campo à exportação unificada.
			aCols.push({
				label: this.getResourceBundle().getText("lblDescMotivoRejeicaoReq"), //Motivo de Rejeição
				property: "DescMotivoRejeicaoReq",
				type: "string",
				width: "12"
			});
			//Fim - Gabriel Aquino - C0621885 - 06/10/2023 - Incluindo campo à exportação unificada.

			//Ínício - Gabriel Aquino - C0621885 - 12/04/2023 -  Adicionando campo Item Eliminado.
			aCols.push({
				label: this.getResourceBundle().getText("lblItemEliminado"), //"Item Eliminado"
				//Início - Gabriel Silva - C0621885 - 17/09/2024 - Apontamento para novo campo
				property: "ItemEliminado",
				//Fim - Gabriel Silva - C0621885 - 17/09/2024 - Apontamento para novo campo
				type: "string",
				width: "12"
			});
			//Fim - Gabriel Aquino - C0621885 - 12/04/2023 -  Adicionando campo Item Eliminado.
			
			//Ínício - Gabriel Aquino - C0621885 - 26/02/2024 -  Adicionando campo PedidoRejeitado.
			aCols.push({
				label: this.getResourceBundle().getText("lblPedidoRejeitado"), //"PedidoRejeitado"
				property: "PedidoRejeitado",
				type: "string",
				width: "12"
			});
			//Fim - Gabriel Aquino - C0621885 - 26/02/2024 -  Adicionando campo PedidoRejeitado.

			// Início - Gabriel Aquino - C0621885 - Descomentando campos Diretoria - 25/05/2023. 
			if (exportColunasVisiveisReq.VisibleDirectPM001 == true || exportColunasVisiveisRes.VisibleDirectPM001 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDiretoria"), //"Diretoria
					property: "Dir",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleDirectExecPM001 == true || exportColunasVisiveisRes.VisibleDirectExecPM001 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblDiretoriaExecutiva"), //"Diretoria Executiva",
					property: "DirExec",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleGerenciaGeralPM001 == true || exportColunasVisiveisRes.VisibleGerenciaGeralPM001 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblGerenciaGeral"), //"Gerência Geral",
					property: "GerExec",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleGerenciaAreaPM001 == true || exportColunasVisiveisRes.VisibleGerenciaAreaPM001 == true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblGerenciaArea"), //"Gerência Area",
					property: "GerArea",
					type: "string",
					width: "12"
				});
			}

			if (exportColunasVisiveisReq.VisibleSupervResponsavelPM001 == true || exportColunasVisiveisRes.VisibleSupervResponsavelPM001 ==
				true) {
				aCols.push({
					label: this.getResourceBundle().getText("lblSupervisao"), //"Supervisão",
					property: "Superv",
					type: "string",
					width: "12"
				});
			}
			// Fim - Gabriel Aquino - C0621885 - Descomentando campos Diretoria - 25/05/2023. 

			return aCols;

		},
		// Fim - Gabriel Aquino - C0621885 - 05/01/2023 - Unificação do arquivo de exportação.

		/*handleConfirmPress: function (oEvent) {
			this.getModel('oColModel').refresh();

		},*/
		onConfigColumnsRequisition: function (oEvent) {
			var oButton = oEvent.getSource();
			// create popover
			if (!this._oPopoverReq) {
				Fragment.load({
					id: "popoverConfigFieldsRequisition",
					name: "UnifiedDiligence.OM-Cockpit-UnifiedDiligence.view.PopoverConfigFieldsRequisition",
					controller: this
				}).then(function (oPopoverReq) {
					this._oPopoverReq = oPopoverReq;
					this.getView().addDependent(this._oPopoverReq);
					this._oPopoverReq.openBy(oButton);
				}.bind(this));
			} else {
				this._oPopoverReq.openBy(oButton);
			}
		},
		onExportRequisition: function () {

			// Início - Raphael Barros (C0615451) - Limite de registros para exportação
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			if (this.limitExport && this.limitExport < this.countList) {
				if (!this.oApproveRequisitionDialog) {
					//Ricardo Magno - (C0622403) - Inicio - 26/10/2021 - Export da Lista para excel.
					//var messageDialog = i18nModel.getText("txtDialogVolumeLista1") + this.limitExport + i18nModel.getText("txtDialogVolumeLista2");
					var messageDialog = i18nModel.getText("txtDialogVolumeListaLimite");
					//Ricardo Magno - (C0622403) - Fim - 26/10/2021 - Export da Lista para excel.
					this.oApproveRequisitionDialog = new Dialog({
						type: DialogType.Message,
						title: "Exportar",
						content: new Text({
							text: messageDialog

						}),
						beginButton: new Button({
							type: ButtonType.Emphasized,
							text: i18nModel.getText("buttonExportConfirmar"),
							//text: "Confirmar",
							press: function () {
								this.onExportRequisitionConfirm();
								this.oApproveRequisitionDialog.close();
							}.bind(this)
						}),
						endButton: new Button({
							text: i18nModel.getText("buttonExportCancelar"),
							//text: "Cancelar",
							press: function () {
								this.oApproveRequisitionDialog.close();
							}.bind(this)
						})
					});
				}
				this.oApproveRequisitionDialog.open();
			} else if (this.limitExport) {
				this.onExportRequisitionConfirm();
			} else {
				//Ricardo Magno - (C0622403) - Inicio - 26/10/2021 - Export da Lista para excel.
				//MessageToast.show(i18nModel.getText("txtDialogError"));
				MessageToast.show(i18nModel.getText("txtCountListEmptyError"));
				//Ricardo Magno - (C0622403) - Fim - 26/10/2021 - Export da Lista para excel.
			}
			// Fim - Raphael Barros (C0615451) - Limite de registros para exportação

		},
		onExportRequisitionConfirm: function () {
			//Ricardo Magno - (C0622403) - Inicio - 26/10/2021 - Export da Lista para excel.
			var aFilters = this.getFiltersRequisition();

			// Início - Gabriel Aquino (C0621885) - 06/12/2021 - Inclusão do idioma na chamada dos serviços de lista. 
			var serviceLanguage = this.getLanguageServices();
			aFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			// Fim - Gabriel Aquino (C0621885) - 06/12/2021 - Inclusão do idioma na chamada dos serviços de lista. 

			var oModel = this.getView().getModel("oModelCockpitOM_BWHANA");
			this.getView().setBusy(true);

			//var jModel = this.getView().getModel("filter");
			var bFormFiltrosVisible = this.getView().byId("formFiltros").getVisible();

			if (bFormFiltrosVisible) {
				aFilters = this.byId("requisitionsTable").getBinding("items").aApplicationFilters;
				this.loadExportRequisition(oModel, aFilters);
				//this.loadExportOrder(oModel, aFilters);
			} else {
				//this.loadExportOrder(oModel, aFilters);
				this.loadExportRequisition(oModel, aFilters);
			}
			// var listBinding = this.byId("requisitionsTable").getBinding("items");
			// return listBinding.getLength() < 1 ? null : this.exportSpreadsheet({
			// 	workbook: {
			// 		columns: this.createColumnRequisition()
			// 	},
			// 	dataSource: {
			// 		type: "OData",
			// 		useBatch: false,
			// 		serviceUrl: listBinding.getModel().sServiceUrl,
			// 		headers: listBinding.getModel().getHeaders(),
			// 		dataUrl: listBinding.getDownloadUrl(),
			// 		count: this.limitExport,
			// 		sizeLimit: this.limitExport
			// 	},
			// 	worker: false,
			// 	showProgress: true,
			// 	fileName: this.getResourceBundle().getText("requisitionExportFile") + ".xlsx"
			// });
			//Ricardo Magno - (C0622403) - Fim - 26/10/2021 - Export da Lista para excel.
		},
		// Fim - Marcell Abreu - 24/08/2020

		onPressNovaConsulta: function () {
			this.getView().byId("filterBar").setVisible(true);
			this.getView().byId("variantManagement").setVisible(true);
			this.getView().byId("flexBoxButtonNewSearch").setVisible(false);
			this.getView().byId("flexBoxButtonSearch").setVisible(true);
			// Início - Gabriel Aquino - (C0621885) - 26/10/2020 - Campo Status Sistema com valores Default.
			this.setDefaultSystemStatus();
			// Fim - Gabriel Aquino - (C0621885) - 26/10/2020 - Campo Status Sistema com valores Default.

		},

		// Início - Gabriel Aquino - (C0621885) - 26/10/2020 - Campo Status Sistema com valores Default.
		setDefaultSystemStatus: function () {
			var oModel = this._getModelFilter(),
				token1 = {
					//text: "ABER - Aberto",
					// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
					text: this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
					// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
					//Inicio - Ricardo Magno (C0622403) - 30/03/2022 - Ajuste tokens do status do sistema
					key: this.getView().getModel("i18n").getResourceBundle().getText("ABER"), //"I0001",
					//Fim - Ricardo Magno (C0622403) - 30/03/2022 - Ajuste tokens do status do sistema
					// Início - Marcell Abreu - (C0615452) - 28/01/2021 - Apontamento de texto i18n.
					//subKey: "ABER",
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("ABER"),
					// Fim -  Marcell Abreu - (C0615452) - 28/01/2021 - Apontamento de texto i18n.
					editable: false
				},
				token2 = {
					//text: "LIB - Liberado",
					// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
					text: this.getView().getModel("i18n").getResourceBundle().getText("keyLIB"),
					// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
					//Inicio - Ricardo Magno (C0622403) - 30/03/2022 - Ajuste tokens do status do sistema
					key: this.getView().getModel("i18n").getResourceBundle().getText("LIB"), //"I0002",
					//Fim - Ricardo Magno (C0622403) - 30/03/2022 - Ajuste tokens do status do sistema
					// Início - Marcell Abreu - (C0615452) - 28/01/2021 - Apontamento de texto i18n.
					//subKey: "LIB",
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("LIB"),
					// Fim -  Marcell Abreu - (C0615452) - 28/01/2021 - Apontamento de texto i18n.
					editable: false
				};

			oModel.setProperty("/SystemStatus", [token1, token2]);
		},
		// Fim - Gabriel Aquino - (C0621885) - 26/10/2020 - Campo Status Sistema com valores Default.

		onPressSearchAll: function () {
			var objFilter = this.getObjFilters(), // Filtros comuns às duas listas
				input = this.getView().byId("CenterPlanningGroup"),
				inputSearchType = this.getView().byId("SearchType"),
				// Início - Gabriel Aquino (C0621885) - 22/10/2020 - Tornar o campo "Status Sistema", obrigatório.
				inputSystemStatus = this.getView().byId("SystemStatus");
			// Fim - Gabriel Aquino (C0621885) - 22/10/2020 - Tornar o campo "Status Sistema", obrigatório.
			//Ricardo Magno - (C0622403) - Inicio - 26/10/2021 - Tornar obrigatório o campo Centro de Planejamento.
			var inputCenterWorkCenter = this.getView().byId("CenterWorkCenter");
			//Ricardo Magno - (C0622403) - Fim - 26/10/2021 - Tornar obrigatório o campo Centro de Planejamento.
			var oModel = this._getModelFilter();

			var selectedKeysSearchType = oModel.getProperty("/selectedKeysSearchType"); // Início - Marcell Abreu (C0615452) - 15/09/2020 - Inclusão do campo Tipo de pesquisa  (Task 110842)

			// Início - Marcell Abreu (C0615452) - 23/09/2020 - Tratamento visibilidade Abas
			var oMainModel = this.getView().getModel();
			oMainModel.setProperty("/RequisitionSectionVisible", false);
			oMainModel.setProperty("/ReserveSectionVisible", false);
			// Início - Marcell Abreu (C0615452) - 23/09/2020 - Tratamento visibilidade Abas

			// Início - Marcell Abreu (C0615452) - 15/09/2020 - Inclusão do campo Tipo de pesquisa  (Task 110842)
			if (objFilter.selectedKeysSearchType.length == 0) {
				inputSearchType.setValueState(sap.ui.core.ValueState.Error);
				MessageToast.show(this.getResourceBundle().getText("msgSearchTypeField"));
			}

			// Início - Gabriel Aquino (C0621885) - 22/10/2020 - Tornar o campo "Status Sistema", obrigatório.
			else if (objFilter.CenterPlanningGroup.length == 0) {
				input.setValueState(sap.ui.core.ValueState.Error);
				MessageToast.show(this.getResourceBundle().getText("msgCenterPlanningGroupField"));
			} else if (objFilter.SystemStatus.length == 0) {
				inputSystemStatus.setValueState(sap.ui.core.ValueState.Error);
				MessageToast.show(this.getResourceBundle().getText("msgSystemStatusField"));
				//Fim - Gabriel Aquino (C0621885) - 22/10/2020 - Tornar o campo "Status Sistema", obrigatório.
				//Ricardo Magno - (C0622403) - Inicio - 26/10/2021 - Tornar obrigatório o campo Centro de Planejamento.
			} else if (objFilter.CenterWorkCenter.length == 0) {
				inputCenterWorkCenter.setValueState(sap.ui.core.ValueState.Error);
				MessageToast.show(this.getResourceBundle().getText("msgCenterWorkCenterField"));
				//Ricardo Magno - (C0622403) - Fim - 26/10/2021 - Tornar obrigatório o campo Centro de Planejamento.
			} else {
				inputSearchType.setValueState(sap.ui.core.ValueState.None);
				// Início - Gabriel Aquino (C0621885) - 23/10/2020 - Inclusão/Validação dos campos.
				input.setValueState(sap.ui.core.ValueState.None);
				inputSystemStatus.setValueState(sap.ui.core.ValueState.None);
				// Fim - Gabriel Aquino (C0621885) - 23/10/2020 - Inclusão/Validação dos campos.
				//Ricardo Magno - (C0622403) - Inicio - 26/10/2021 - Tornar obrigatório o campo Centro de Planejamento.
				inputCenterWorkCenter.setValueState(sap.ui.core.ValueState.None);
				//Ricardo Magno - (C0622403) - Fim - 26/10/2021 - Tornar obrigatório o campo Centro de Planejamento.
				//if (objFilter.CenterPlanningGroup.length > 0 || objFilter.OrderNumber.length > 0) {
				if (objFilter.CenterPlanningGroup.length > 0) {
					// Fim - Marcell Abreu (C0615452) - 15/09/2020 - Inclusão do campo Tipo de pesquisa (Task 109723)
					var objFilterReserve = this.getFiltersReserve(),
						objFilterRequisitions = this.getFiltersRequisition();

					this.getView().byId("formFiltros").setVisible(false);

					if (selectedKeysSearchType.length > 1 || selectedKeysSearchType.length == 0) {
						this.searchReserveDashboard(objFilterReserve);
						this.searchRequisitionDashboard(objFilterRequisitions);
					} else {
						if (selectedKeysSearchType[0] == 1) {
							this.searchReserveDashboard(objFilterReserve);
						} else {
							this.searchRequisitionDashboard(objFilterRequisitions);
						}
					}
				} else {
					if (input) {
						input.setValueState(sap.ui.core.ValueState.Error);
						// Inicio - Raphael Barros (C0615451) - Adequação dos apontamentos dos textos (TASK 140645)
						//MessageToast.show("Favor preencher o campo Centro de Planejamento!");
						MessageToast.show(this.getResourceBundle().getText("msgCentroPlanejamentoObrigatorio"));
						// FIm -Raphael Barros (C0615451) - Adequação dos apontamentos dos textos (TASK 140645)
					}

				}
			}
		},

		onPressSearchReserve: function () {
			var objFilter = this.getObjFilters(), // Filtros comuns às duas listas
				input = this.getView().byId("CenterPlanningGroup");

			if (objFilter.CenterPlanningGroup.length > 0 || objFilter.OrderNumber.length > 0) {
				var objFilterReserve = this.getFiltersReserve();

				this.getView().byId("formFiltros").setVisible(false);

				this.searchReserveDashboard(objFilterReserve, true); // Parametro para esconder a lista de Requisições e exibir apenas a lista de Reservas
			} else {
				if (input) {
					input.setValueState(sap.ui.core.ValueState.Error);
					// Inicio - Raphael Barros (C0615451) - Adequação dos apontamentos dos textos (TASK 140645)
					//MessageToast.show("Favor preencher o campo Centro de Planejamento!");
					MessageToast.show(this.getResourceBundle().getText("msgCentroPlanejamentoObrigatorio"));
					// FIm -Raphael Barros (C0615451) - Adequação dos apontamentos dos textos (TASK 140645)
				}
			}
		},

		onPressSearchRequistion: function () {
			var objFilter = this.getObjFilters(), // Filtros comuns às duas listas
				input = this.getView().byId("CenterPlanningGroup");

			if (objFilter.CenterPlanningGroup.length > 0 || objFilter.OrderNumber.length > 0) {
				var tableRequisitions = this.getView().byId("requisitionsTable"),
					objFilterRequisitions = this.getFiltersRequisition();

				this.getView().byId("formFiltros").setVisible(false);

				this.searchRequisitionDashboard(objFilterRequisitions, true); // Parametro para esconder a lista de Reservas e exibir apenas a lista de Requisições
			} else {
				if (input) {
					input.setValueState(sap.ui.core.ValueState.Error);
					// Inicio - Raphael Barros (C0615451) - Adequação dos apontamentos dos textos (TASK 140645)
					//MessageToast.show("Favor preencher o campo Centro de Planejamento!");
					MessageToast.show(this.getResourceBundle().getText("msgCentroPlanejamentoObrigatorio"));
					// FIm -Raphael Barros (C0615451) - Adequação dos apontamentos dos textos (TASK 140645)
				}
			}
		},

		getFiltersRequisition: function () {
			var objFilter = this.getObjFilters(),
				oFilter = [],
				arrayFilterObj = [];

			// Início - Marcell Abreu (C0615452) - 11/09/2020 - Inclusão do campo Ativo Crítico (Task 109723)
			//Ativo Critico
			if (objFilter.AtivoCritico) {

				var ativoCritico;
				if (objFilter.AtivoCritico == 'S') {
					ativoCritico = "X";
				} else {
					ativoCritico = "";
				}

				oFilter.push(new Filter("AtivoCritico", FilterOperator.EQ, ativoCritico));

			}
			// Fim - Marcell Abreu (C0615452) - 11/09/2020 - Inclusão do campo Ativo Crítico (Task 109723 )

			if (objFilter.OrderNumber.length > 0) {
				objFilter.OrderNumber = this.getKeyFromObjFilters(objFilter.OrderNumber);

				arrayFilterObj = this.createArrayObjFilters(objFilter.OrderNumber, "CodOrdem");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			// Início - Raphael Barros (C0615451) - 21.09.2020 - Incluir Campos no filtro do serviço (TASK 97950)
			//Centro de Localização
			if (objFilter.LocationCenter.length > 0) {
				var orLocationCenterList = [],
					orLocationInstallationList = [],
					andLocationInstallationList = [],
					createFilter = function (center) {
						orLocationCenterList.push(center);
					};

				objFilter.LocationCenter.forEach(function (center) {
					var listFilter = [];

					if (objFilter.LocationInstallation.length > 0) {

						//Local de Instalação
						objFilter.LocationInstallation.forEach(function (LocationInstallationElement) {
							var listLocationInstallation = [LocationInstallationElement.key];

							if (!this._isRanger(LocationInstallationElement.text)) { // Verifica se foi utilizado algum padrão na busca
								if (LocationInstallationElement.subKey === center.key) {

									listFilter.push(new Filter("CodLocalInstalacao", FilterOperator.EQ, listLocationInstallation));

								}
							} else {

								orLocationInstallationList.push(LocationInstallationElement.text);
								listFilter = listFilter.concat(this.createArrayObjFilters(orLocationInstallationList, "CodLocalInstalacao"));
								orLocationInstallationList = [];

							}

						}.bind(this));

						var workList = [];

						if (listFilter.length > 0) {
							andLocationInstallationList = new Filter({
								filters: listFilter,
								and: false
							});

							workList.push(andLocationInstallationList);
						}

						workList = workList.concat(new Filter("CentroLocalizacao", FilterOperator.EQ, center.key));

						andLocationInstallationList = new Filter({
							filters: workList,
							and: true
						});

						arrayFilterObj.push(andLocationInstallationList);

					} else {
						createFilter(center.key);
					}

				}.bind(this));

				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orLocationCenterList, "CentroLocalizacao"));

				oFilter.push(new Filter(arrayFilterObj, false));

				arrayFilterObj = [];
			}

			//Centro Centro de Trabalho
			if (objFilter.CenterWorkCenter.length > 0) {
				var orCenterWorkCenterList = [],
					orWorkCenterList = [],
					andWorkCenterList = [],
					createFilter = function (center) {
						orCenterWorkCenterList.push(center);
					};

				objFilter.CenterWorkCenter.forEach(function (center) {
					var listFilter = [];

					if (objFilter.WorkCenter.length > 0) {

						//Centro de Trabalho
						objFilter.WorkCenter.forEach(function (WorkCenterElement) {

							var listWorkCenter = WorkCenterElement.subKey[0];

							if (!this._isRanger(WorkCenterElement.text.toUpperCase())) { // Verifica se foi utilizado algum padrão na busca
								if (WorkCenterElement.subKey[1] === center.key) {
									listFilter.push(new Filter("CentroTrabalho", FilterOperator.EQ, listWorkCenter));
								}
							} else {

								orWorkCenterList.push(WorkCenterElement.text.toUpperCase());
								listFilter = listFilter.concat(this.createArrayObjFilters(orWorkCenterList, "CentroTrabalho"));
								orWorkCenterList = [];

							}

						}.bind(this));

						var workList = [];

						if (listFilter.length > 0) {
							andWorkCenterList = new Filter({
								filters: listFilter,
								and: false
							});

							workList.push(andWorkCenterList);
						}

						workList = workList.concat(new Filter("CentroCentroTrabalho", FilterOperator.EQ, center.key));

						andWorkCenterList = new Filter({
							filters: workList,
							and: true
						});

						arrayFilterObj.push(andWorkCenterList);

					} else {
						createFilter(center.key);
					}

				}.bind(this));

				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orCenterWorkCenterList, "CentroCentroTrabalho"));

				oFilter.push(new Filter(arrayFilterObj, false));

				arrayFilterObj = [];
			}

			// Fim - Raphael Barros (C0615451) - 21.09.2020 - Incluir Campos no filtro do serviço (TASK 97950)
			if (objFilter.CenterPlanningGroup.length > 0) {
				var orCenterPlanningGroupList = [],
					orPlanningGroupList = [],
					andPlanningGroupList = [],
					// Início - Gabriel Aquino - C0621885 - 16/05/2022 - Inclusão do campo Revisão.
					orReviewList = [],
					andReviewList = [];
				// Fim - Gabriel Aquino - C0621885 - 16/05/2022 - Inclusão do campo Revisão.
				createFilter = function (center) {
					orCenterPlanningGroupList.push(center);
				}.bind(this);
				var found = false;
				objFilter.CenterPlanningGroup.forEach(function (center) {
					if (!this._isRanger(center.text)) {
						var listFilter = [];
						if (objFilter.PlanningGroup.length > 0) {

							objFilter.PlanningGroup.forEach(function (planningGroupElement) {
								if (!this._isRanger(planningGroupElement.text)) {
									if (planningGroupElement.subKey === center.key) { // planningGroupElement.subKey = Centro de Planejamento
										var listPlanningGroup = [planningGroupElement.key],
											listCenter = [center.key];

										listFilter.push(new Filter("GrpPlanejamento", FilterOperator.EQ, listPlanningGroup));
										listFilter.push(new Filter("Centro", FilterOperator.EQ, listCenter));

										andPlanningGroupList = new Filter({
											filters: listFilter,
											and: true
										});

										arrayFilterObj.push(andPlanningGroupList);

										found = true;
									}
								} else {
									orPlanningGroupList.push(planningGroupElement.text);
								}
							}.bind(this));

							if (!found) {
								createFilter(center.key);
							}
						} else {
							createFilter(center.key);
						}

						// Início - Gabriel Aquino - C0621885 - 16/05/2022 - Inclusão do campo Revisão.
						//Revisao
						if (objFilter.Review.length > 0) {

							objFilter.Review.forEach(function (ReviewElement) {
								if (!this._isRanger(ReviewElement.text)) {
									if (ReviewElement.subKey === center.key) {
										var listReview = [ReviewElement.key],
											listCenter = [center.key];

										listFilter.push(new Filter("Revisao", FilterOperator.EQ, listReview));
										listFilter.push(new Filter("Centro", FilterOperator.EQ, listCenter));
										found = true;

										andReviewList = new Filter({
											filters: listFilter,
											and: true
										});

										arrayFilterObj.push(andReviewList);

									}
								} else {
									orReviewList.push(ReviewElement.text);
								}
							}.bind(this));
						}
						// Fim - Gabriel Aquino - C0621885 - 16/05/2022 - Inclusão do campo Revisão.
					} else {
						orCenterPlanningGroupList.push(center.text);
					}
				}.bind(this));

				// Início - Gabriel Aquino - C0621885 - 18/07/2022 - Adequação de múltiplas entradas no campo Revisão.
				if (objFilter.Review.length > 0) {
					objFilter.Review = this.getKeyFromObjFilters(objFilter.Review);

					arrayFilterObj = [new Filter("Revisao", FilterOperator.Contains, objFilter.Review)];

					arrayFilterObj = this.createArrayObjFilters(objFilter.Review, "Revisao", true);
					oFilter.push(new Filter(arrayFilterObj, false));
					arrayFilterObj = [];
				}
				// Fim - Gabriel Aquino - C0621885 - 18/07/2022 - Adequação de múltiplas entradas no campo Revisão.

				// Início - Gabriel Aquino - C0621885 - 16/05/2022 - Inclusão do campo Revisão.
				if (orReviewList.length > 0) {
					arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orReviewList, "Revisao"));
				}
				// Fim - Gabriel Aquino - C0621885 - 16/05/2022 - Inclusão do campo Revisão.

				//

				if (orPlanningGroupList.length > 0) {
					arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orPlanningGroupList, "GrpPlanejamento"));
				}

				if (orCenterPlanningGroupList.length > 0) { //&& !found) {
					arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orCenterPlanningGroupList, "Centro")); //Este centro serve também para o filtro de Revisão (Review)
				}

				oFilter.push(new Filter(arrayFilterObj, false));

				arrayFilterObj = [];
			}
			if (objFilter.Receiver.replace(/\s+/g, '').length > 0) {
				arrayFilterObj = [new Filter("Recebedor", FilterOperator.Contains, objFilter.Receiver)];;

				oFilter.push(new Filter(arrayFilterObj, false));
			}
			if (objFilter.Material.length > 0) {
				objFilter.Material = this.getKeyFromObjFilters(objFilter.Material);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Material, "Material");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.Requester.replace(/\s+/g, '').length > 0) {
				arrayFilterObj = [new Filter("Requisitante", FilterOperator.Contains, objFilter.Requester)];

				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.DischargePoint.length > 0) {
				objFilter.DischargePoint = this.getKeyFromObjFilters(objFilter.DischargePoint);

				arrayFilterObj = this.createArrayObjFilters(objFilter.DischargePoint, "PontoDescarga");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.Request.length > 0) {
				objFilter.Request = this.getKeyFromObjFilters(objFilter.Request);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Request, "CodRequisicao");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.Demand.length > 0) {
				objFilter.Demand = this.getKeyFromObjFilters(objFilter.Demand);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Demand, "NumDocCompra");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.PartNumber.replace(/\s+/g, '').length > 0) {
				arrayFilterObj = [new Filter("PartNumber", FilterOperator.Contains, objFilter.PartNumber)];

				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.Provider.length > 0) {
				objFilter.Provider = this.getKeyFromObjFilters(objFilter.Provider);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Provider, "Fornecedor");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.Contract.length > 0) {
				objFilter.Contract = this.getKeyFromObjFilters(objFilter.Contract);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Contract, "Contrato");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.ShippingDate.length > 0 && objFilter.ShippingDate[0] !== "") {
				var listDate = this.dateFormatter(objFilter.ShippingDate); // Transforma a data para o formato que esta no Hana (yyyyMMdd)

				if (listDate.length > 1) { // Caso tenha duas datas
					arrayFilterObj.push(new Filter("DataRemessa", FilterOperator.BT, listDate[0], listDate[1]));
				} else { // Caso tenha apenas uma data
					arrayFilterObj.push(new Filter("DataRemessa", FilterOperator.EQ, listDate[0]));
				}

				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			// Inicio - Marcell Abreu - 21/09/2020 - Desmembramento Data de Remessa/Necessidade
			/*	if (objFilter.fromRequirementDate !== "" && objFilter.fromRequirementDate !== null) {
		
				if (objFilter.toRequirementDate !== "" && objFilter.toRequirementDate !== null ) { // Caso tenha duas datas
					arrayFilterObj.push(new Filter("DataNecessidadeRes", FilterOperator.BT, objFilter.fromRequirementDate, objFilter.toRequirementDate));
				} else { // Caso tenha apenas uma data
					arrayFilterObj.push(new Filter("DataNecessidadeRes",FilterOperator.BT, objFilter.fromRequirementDate, objFilter.fromRequirementDate.setUTCHours(23).setUTCMinutes(59)));
				}

				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			} */
			if (objFilter.requirementDate.length > 0 && objFilter.requirementDate[0] !== "") {
				var listDate = this.dateFormatter(objFilter.requirementDate); // Transforma a data para o formato que esta no Hana (yyyyMMdd)

				if (listDate.length > 1) { // Caso tenha duas datas
					arrayFilterObj.push(new Filter("DataNecessidadeRes", FilterOperator.BT, listDate[0], listDate[1]));
				} else { // Caso tenha apenas uma data
					arrayFilterObj.push(new Filter("DataNecessidadeRes", FilterOperator.EQ, listDate[0]));
				}

				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			// Fim - Marcell Abreu - 21/09/2020 - Desmembramento Data de Remessa/Necessidade
			//Inicio - 02/03/2023 - Marcell Abreu - INC01399147
			//if (objFilter.Rejected || !objFilter.Rejected) {
			//	var bool = objFilter.Rejected === true ? 1 : 0;
			if (objFilter.Rejected === false) {
				var bool = 0;
				//Fim - 02/03/2023 - Marcell Abreu - INC01399147
				//Início - Gabriel Silva - C0621885 - 17/09/2024 - Apontamento para novo campo
				arrayFilterObj.push(new Filter("ItemEliminado", FilterOperator.EQ, bool));
				//Fim - Gabriel Silva - C0621885 - 17/09/2024 - Apontamento para novo campo
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			
			//Início - Gabriel Aquino - C0621885 - 26/02/2024 - Filtro pra itens eliminados (pedido).
			if (objFilter.PedidoRejeitado === false) {
				var bool = 0;
				arrayFilterObj.push(new Filter("PedidoRejeitado", FilterOperator.EQ, bool));
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			//Fim - Gabriel Aquino - C0621885 - 26/02/2024 - Filtro pra itens eliminados (pedido).

			// Início - Gabriel Aquino - C0621885 - 31/05/2023 - Correção de bug ícone lixeira.
			/*if (objFilter.Rejected || !objFilter.Rejected) {
				var bool = objFilter.Rejected === true ? 1 : 0;

				arrayFilterObj.push(new Filter("ItemRejeitado", FilterOperator.EQ, bool));
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}*/
			// Fim - Gabriel Aquino - C0621885 - 31/05/2023 - Correção de bug ícone lixeira.

			//
			if (objFilter.Relevance.length > 0) {
				arrayFilterObj.push(new Filter("RelevanciaKey", FilterOperator.EQ, objFilter.Relevance));
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			
			//Inicio - 16/20/2020 - Marcell Abreu (c0615452) - Adequação do filtro Status Etapa/Entrega
			/*if (objFilter.StatusStep.length > 0) {
				arrayFilterObj = this.createArrayObjFilters(objFilter.StatusStep, "Status");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}*/
			if (objFilter.StatusStep.length > 0) {
				arrayFilterObj = this.createArrayObjFilters(objFilter.StatusStep, "StatusEtapa");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.StatusEntrega.length > 0) {
				arrayFilterObj = this.createArrayObjFilters(objFilter.StatusEntrega, "Status");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			//Fim - 16/20/2020 - Marcell Abreu (c0615452) - Adequação do filtro Status Etapa/Entrega
			if (objFilter.UserStatus.length > 0) {
				objFilter.UserStatus = this.getSubKeyFromObjFilters(objFilter.UserStatus);

				arrayFilterObj = this.createArrayObjFilters(objFilter.UserStatus, "TxtStatusUsuario", true);
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.SystemStatus.length > 0) {
				//Inicio - Ricardo Magno (C0622403) - 30/03/2022 - Ajuste tokens do status do sistema
				objFilter.SystemStatus = this.getKeyFromObjFilters(objFilter.SystemStatus);
				//Fim - Ricardo Magno (C0622403) - 30/03/2022 - Ajuste tokens do status do sistema
				arrayFilterObj = this.createArrayObjFilters(objFilter.SystemStatus, "TxtStatusSistema", true);
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}

			// Inicio - Ricardo Magno (C0622403) - 04/02/2022 - Inclusão do campo Centro Custo
			// Inicio - Gabriel Aquino - C0621885 - 04/07/2022 - Adequação Múltiplas entradas no campo centro de custo.
			//if (objFilter.CostCenter.replace(/\s+/g, "").length > 0) {
			if (objFilter.CostCenter.length > 0) {
				objFilter.CostCenter = this.getSubKeyFromObjFilters(objFilter.CostCenter);

				arrayFilterObj = [new Filter("CentroCusto", FilterOperator.Contains, objFilter.CostCenter)];

				arrayFilterObj = this.createArrayObjFilters(objFilter.CostCenter, "CentroCusto", true);
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			// Fim - Gabriel Aquino - C0621885 - 04/07/2022 - Adequação Múltiplas entradas no campo centro de custo.
			// Fim - Ricardo Magno (C0622403) - 04/02/2022 - Inclusão do campo Centro Custo

			//Inicio - Ricardo Ferreira - C0622403 - 15/03/2023 - Backlog 888724 - Inclusão do campo Equipamento na aplicação do Diligenciamento Unificado.
			if (objFilter.Equipamento.length > 0) { //Equipamento
				objFilter.Equipamento = this.getKeyFromObjFilters(objFilter.Equipamento);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Equipamento, "CodEqpto", true);
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			// Fim - Ricardo Ferreira - C0622403 - 15/03/2023 - Backlog 888724 - Inclusão do campo Equipamento na aplicação do Diligenciamento Unificado.
			//
			//

			//Início - Gabriel Aquino - C0621885 - 31/01/2023 - Inclusão do campo Descr. Centro Custo.
			if (objFilter.DescCostCenter.length > 0) {
				objFilter.DescCostCenter = this.getSubKeyFromObjFilters(objFilter.DescCostCenter);

				arrayFilterObj = [new Filter("DescricaoCentroCusto", FilterOperator.Contains, objFilter.DescCostCenter)];

				arrayFilterObj = this.createArrayObjFilters(objFilter.DescCostCenter, "DescricaoCentroCusto", true);
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			//Fim - Gabriel Aquino - C0621885 - 31/01/2023 - Inclusão do campo Descr. Centro Custo.

			//Início - Gabriel Aquino - C0621885 - 31/01/2023 - Inclusão do campo Descr. Conta Razão.
			if (objFilter.DescContaRazao.length > 0) {
				objFilter.DescContaRazao = this.getSubKeyFromObjFilters(objFilter.DescContaRazao);

				arrayFilterObj = [new Filter("TextoDasContasDoRazao", FilterOperator.Contains, objFilter.DescContaRazao)];

				arrayFilterObj = this.createArrayObjFilters(objFilter.DescContaRazao, "TextoDasContasDoRazao", true);
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			//Fim - Gabriel Aquino - C0621885 - 31/01/2023 - Inclusão do campo Descr. Conta Razão.
			//

			var oDataFilter = new Array(new Filter({
				filters: oFilter,
				and: true
			}));

			return oDataFilter;
		},

		onAfterRendering: function () {
			// this.setDefaultSearchTypes();
			// Início - Gabriel Aquino (C0621885) - 26/10/2020 - Campo Status Sistema com valores Default.
			this.setDefaultSystemStatus();
			// Fim - Gabriel Aquino (C0621885) - 26/10/2020 - Campo Status Sistema com valores Default.
		},

		setDefaultSearchTypes: function () {
			var oModel = this._getModelFilter();

			oModel.setProperty("/selectedKeysSearchType", ["1", "2"]);

		},
		changeSearchTypes: function (oEvent) {
			var oModel = this._getModelFilter();
			var selectedKeysSearchType = oModel.getProperty("/selectedKeysSearchType");
			oModel.setProperty("/ReserveSectionVisible", false);
			oModel.setProperty("/RequisitionSectionVisible", false);

			if (selectedKeysSearchType) {
				if (selectedKeysSearchType.length > 1) {
					//exibir todos os campos
					this.getView().byId("bstatusQuantidade").setVisible(true);
					this.getView().byId("bstatusEtapa").setVisible(true);
					this.getView().byId("bReserve").setVisible(true);
					this.getView().byId("bContract").setVisible(true);
					this.getView().byId("bRequest").setVisible(true);
					this.getView().byId("bDataNecessidade").setVisible(true);
					this.getView().byId("bDataRemessa").setVisible(true);
					this.getView().byId("bPedido").setVisible(true);
					// Inicio - Ricardo Magno (C0622403) - 04/02/2022 - Inclusão do campo Centro Custo
					this.getView().byId("bCentroCusto").setVisible(true);
					// Fim - Ricardo Magno (C0622403) - 04/02/2022 - Inclusão do campo Centro Custo
					// Início - Gabriel Aquino - C0621885 - 01/12/2022 - Disponibilizando Status da Ordem na lista.
					//this.getView().byId("bStatusUsuario").setVisible(true);
					//this.getView().byId("bStatusSistema").setVisible(true);
					// Fim - Gabriel Aquino - C0621885 - 01/12/2022 - Disponibilizando Status da Ordem na lista.

				} else if (selectedKeysSearchType.length == 1) {
					if (selectedKeysSearchType[0] == 1) {
						//Oculta campos relacionados a Requisição
						this.getView().byId("bContract").setVisible(false);
						this.getView().byId("bRequest").setVisible(false);
						this.getView().byId("bstatusQuantidade").setVisible(true);
						this.getView().byId("bstatusEtapa").setVisible(false);
						this.getView().byId("bReserve").setVisible(true);
						this.getView().byId("bDataNecessidade").setVisible(true);
						this.getView().byId("bDataRemessa").setVisible(false);
						this.getView().byId("bPedido").setVisible(false);
						// Inicio - Ricardo Magno (C0622403) - 04/02/2022 - Inclusão do campo Centro Custo
						this.getView().byId("bCentroCusto").setVisible(false);
						// Fim - Ricardo Magno (C0622403) - 04/02/2022 - Inclusão do campo Centro Custo
						// Início - Gabriel Aquino - C0621885 - 01/12/2022 - Disponibilizando Status da Ordem na lista.
						//this.getView().byId("bStatusUsuario").setVisible(true);
						//this.getView().byId("bStatusSistema").setVisible(true);
						// Fim - Gabriel Aquino - C0621885 - 01/12/2022 - Disponibilizando Status da Ordem na lista.

					} else if (selectedKeysSearchType[0] == 2) {
						//Oculta campos relacionados a Reserva
						this.getView().byId("bstatusQuantidade").setVisible(false);
						this.getView().byId("bstatusEtapa").setVisible(true);
						this.getView().byId("bReserve").setVisible(false);
						this.getView().byId("bContract").setVisible(true);
						this.getView().byId("bRequest").setVisible(true);
						this.getView().byId("bDataNecessidade").setVisible(true);
						this.getView().byId("bDataRemessa").setVisible(true);
						this.getView().byId("bPedido").setVisible(true);
						// Inicio - Ricardo Magno (C0622403) - 04/02/2022 - Inclusão do campo Centro Custo
						this.getView().byId("bCentroCusto").setVisible(true);
						// Fim - Ricardo Magno (C0622403) - 04/02/2022 - Inclusão do campo Centro Custo
						// Início - Gabriel Aquino - C0621885 - 01/12/2022 - Disponibilizando Status da Ordem na lista.
						//this.getView().byId("bStatusUsuario").setVisible(true);
						//this.getView().byId("bStatusSistema").setVisible(true);
						// Fim - Gabriel Aquino - C0621885 - 01/12/2022 - Disponibilizando Status da Ordem na lista.
					}
				} else {
					this.hideCustomFields();
				}
			} else {
				this.hideCustomFields();
			}
		},
		hideCustomFields: function () {
			this.getView().byId("bstatusQuantidade").setVisible(false);
			this.getView().byId("bReserve").setVisible(false);
			this.getView().byId("bContract").setVisible(false);
			this.getView().byId("bRequest").setVisible(false);
			this.getView().byId("bDataNecessidade").setVisible(false);
			this.getView().byId("bDataRemessa").setVisible(false);
			this.getView().byId("bPedido").setVisible(false);
			this.getView().byId("bstatusEtapa").setVisible(false);

		},
		getFiltersReserve: function () {
			var objFilter = this.getObjFilters(),
				oFilter = [],
				arrayFilterObj = [];

			// Início - Marcell Abreu (C0615452) - 10/09/2020 - Inclusão do campo Ativo Crítico (Task 109723)
			//Ativo Critico
			if (objFilter.AtivoCritico) {

				var ativoCritico;
				if (objFilter.AtivoCritico == 'S') {
					ativoCritico = "X";
				} else {
					ativoCritico = "";
				}

				oFilter.push(new Filter("AtivoCritico", FilterOperator.EQ, ativoCritico));

			}
			// Fim - Marcell Abreu (C0615452) - 10/09/2020 - Inclusão do campo Ativo Crítico (Task 109723 )

			if (objFilter.OrderNumber.length > 0) {
				objFilter.OrderNumber = this.getKeyFromObjFilters(objFilter.OrderNumber);

				arrayFilterObj = this.createArrayObjFilters(objFilter.OrderNumber, "CodOrdem");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}

			if (objFilter.CenterPlanningGroup.length > 0) {
				var orCenterPlanningGroupList = [],
					orPlanningGroupList = [],
					andPlanningGroupList = [],
					// Início - Gabriel Aquino - C0621885 - 17/05/2022 - Inclusão do campo Revisão.
					orReviewList = [],
					//
					andReviewList = [];
				// Fim - Gabriel Aquino - C0621885 - 17/05/2022 - Inclusão do campo Revisão.
				createFilter = function (center) {
					orCenterPlanningGroupList.push(center);
				}.bind(this);
				//
				andReviewList = [],
					// Fim - Gabriel Aquino - C0621885 - 17/05/2022 - Inclusão do campo Revisão.

					createFilter = function (center) {
						orCenterPlanningGroupList.push(center);
					}.bind(this);
				//
				var found = false; //
				objFilter.CenterPlanningGroup.forEach(function (center) {
					if (!this._isRanger(center.text)) {
						if (objFilter.PlanningGroup.length > 0) {
							//var found = false;
							objFilter.PlanningGroup.forEach(function (planningGroupElement) {
								if (!this._isRanger(planningGroupElement.text)) {
									if (planningGroupElement.subKey === center.key) { // planningGroupElement.subKey = Centro de Planejamento
										var listFilter = [],
											listPlanningGroup = [planningGroupElement.key],
											listCenter = [center.key];

										listFilter.push(new Filter("GrpPlanejamento", FilterOperator.EQ, listPlanningGroup));
										listFilter.push(new Filter("Centro", FilterOperator.EQ, listCenter));

										andPlanningGroupList = new Filter({
											filters: listFilter,
											and: true
										});

										arrayFilterObj.push(andPlanningGroupList);

										found = true;
									}
								} else {
									orPlanningGroupList.push(planningGroupElement.text);
								}
							}.bind(this));

							if (!found) {
								createFilter(center.key);
							}
						} else {
							createFilter(center.key);
						}

						// Início - Gabriel Aquino - C0621885 - 17/05/2022 - Inclusão do campo Revisão.
						//Revisão
						if (objFilter.Review.length > 0) {

							objFilter.Review.forEach(function (ReviewElement) {
								if (!this._isRanger(ReviewElement.text)) {
									if (ReviewElement.subKey === center.key) {
										var listReview = [ReviewElement.key],
											listCenter = [center.key],
											listFilter = [];

										listFilter.push(new Filter("Revisao", FilterOperator.EQ, listReview));
										listFilter.push(new Filter("Centro", FilterOperator.EQ, listCenter));
										found = true;

										andReviewList = new Filter({
											filters: listFilter,
											and: true
										});

										arrayFilterObj.push(andReviewList);

									}
								} else {
									orReviewList.push(ReviewElement.text);
								}
							}.bind(this));
						}
						// Fim - Gabriel Aquino - C0621885 - 17/05/2022 - Inclusão do campo Revisão.
					} else {
						orCenterPlanningGroupList.push(center.text);
					}
				}.bind(this));

				// Início - Gabriel Aquino - C0621885 - 17/05/2022 - Inclusão do campo Revisão.
				if (orReviewList.length > 0) {
					arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orReviewList, "Revisao"));
				}
				// Fim - Gabriel Aquino - C0621885 - 17/05/2022 - Inclusão do campo Revisão.

				if (orPlanningGroupList.length > 0) {
					arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orPlanningGroupList, "GrpPlanejamento"));
				}

				if (orCenterPlanningGroupList.length > 0 && !found) {
					arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orCenterPlanningGroupList, "Centro")); //Este centro serve também para o filtro de Revisão (Review)
				}

				oFilter.push(new Filter(arrayFilterObj, false));

				arrayFilterObj = [];
			}

			// Início - Raphael Barros (C0615451) - 21.09.2020 - Incluir Campos no filtro do serviço (TASK 97950)
			//Centro de Localização
			if (objFilter.LocationCenter.length > 0) {
				var orLocationCenterList = [],
					orLocationInstallationList = [],
					andLocationInstallationList = [],
					createFilter = function (center) {
						orLocationCenterList.push(center);
					};

				objFilter.LocationCenter.forEach(function (center) {
					var listFilter = [];

					if (objFilter.LocationInstallation.length > 0) {

						//Local de Instalação
						objFilter.LocationInstallation.forEach(function (LocationInstallationElement) {
							var listLocationInstallation = [LocationInstallationElement.key];

							if (!this._isRanger(LocationInstallationElement.text.toUpperCase())) { // Verifica se foi utilizado algum padrão na busca
								if (LocationInstallationElement.subKey === center.key) {

									listFilter.push(new Filter("CodLocalInstalacao", FilterOperator.EQ, listLocationInstallation));

								}
							} else {

								orLocationInstallationList.push(LocationInstallationElement.text.toUpperCase());
								listFilter = listFilter.concat(this.createArrayObjFilters(orLocationInstallationList, "CodLocalInstalacao"));
								orLocationInstallationList = [];

							}

						}.bind(this));

						var workList = [];

						if (listFilter.length > 0) {
							andLocationInstallationList = new Filter({
								filters: listFilter,
								and: false
							});

							workList.push(andLocationInstallationList);
						}

						workList = workList.concat(new Filter("CentroLocalizacao", FilterOperator.EQ, center.key));

						andLocationInstallationList = new Filter({
							filters: workList,
							and: true
						});

						arrayFilterObj.push(andLocationInstallationList);

					} else {
						createFilter(center.key);
					}

				}.bind(this));

				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orLocationCenterList, "CentroLocalizacao"));

				oFilter.push(new Filter(arrayFilterObj, false));

				arrayFilterObj = [];
			}

			//Centro Centro de Trabalho
			if (objFilter.CenterWorkCenter.length > 0) {
				var orCenterWorkCenterList = [],
					orWorkCenterList = [],
					andWorkCenterList = [],
					createFilter = function (center) {
						orCenterWorkCenterList.push(center);
					};

				objFilter.CenterWorkCenter.forEach(function (center) {
					var listFilter = [];

					if (objFilter.WorkCenter.length > 0) {

						//Centro de Trabalho
						objFilter.WorkCenter.forEach(function (WorkCenterElement) {

							var listWorkCenter = WorkCenterElement.subKey[0];

							if (!this._isRanger(WorkCenterElement.text)) { // Verifica se foi utilizado algum padrão na busca
								if (WorkCenterElement.subKey[1] === center.key) {
									listFilter.push(new Filter("CentroTrabalho", FilterOperator.EQ, listWorkCenter));
								}
							} else {

								orWorkCenterList.push(WorkCenterElement.text);
								listFilter = listFilter.concat(this.createArrayObjFilters(orWorkCenterList, "CentroTrabalho"));
								orWorkCenterList = [];

							}

						}.bind(this));

						var workList = [];

						if (listFilter.length > 0) {
							andWorkCenterList = new Filter({
								filters: listFilter,
								and: false
							});

							workList.push(andWorkCenterList);
						}

						workList = workList.concat(new Filter("CentroCentroTrabalho", FilterOperator.EQ, center.key));

						andWorkCenterList = new Filter({
							filters: workList,
							and: true
						});

						arrayFilterObj.push(andWorkCenterList);

					} else {
						createFilter(center.key);
					}

				}.bind(this));

				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orCenterWorkCenterList, "CentroCentroTrabalho"));

				oFilter.push(new Filter(arrayFilterObj, false));

				arrayFilterObj = [];
			}
			// PartNumber
			if (objFilter.PartNumber.replace(/\s+/g, '').length > 0) {
				arrayFilterObj = [new Filter("PartNumber", FilterOperator.Contains, objFilter.PartNumber)];

				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			// Fim - Raphael Barros (C0615451) - 21.09.2020 - Incluir Campos no filtro do serviço (TASK 97950)
			if (objFilter.Requester.replace(/\s+/g, '').length > 0) {
				arrayFilterObj = [new Filter("Requisitante", FilterOperator.Contains, objFilter.Requester)];

				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.Material.length > 0) {
				objFilter.Material = this.getKeyFromObjFilters(objFilter.Material);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Material, "Material");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.DischargePoint.length > 0) {
				objFilter.DischargePoint = this.getKeyFromObjFilters(objFilter.DischargePoint);

				arrayFilterObj = this.createArrayObjFilters(objFilter.DischargePoint, "PontoDescarga");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.Receiver.replace(/\s+/g, '').length > 0) {
				arrayFilterObj = [new Filter("Recebedor", FilterOperator.Contains, objFilter.Receiver)];

				oFilter.push(new Filter(arrayFilterObj, false));
			}
			if (objFilter.Reserve.length > 0) {
				objFilter.Reserve = this.getKeyFromObjFilters(objFilter.Reserve);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Reserve, "Reserva");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.StatusQt.length > 0) {
				arrayFilterObj = this.createArrayObjFilters(objFilter.StatusQt, "StatusQtdeKey");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			/*	if (objFilter.StatusStep.length > 0) {
				arrayFilterObj = this.createArrayObjFilters(objFilter.StatusStep, "Status");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}*/
			if (objFilter.StatusEntrega.length > 0) {
				arrayFilterObj = this.createArrayObjFilters(objFilter.StatusEntrega, "Status");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}

			// Inicio - Marcell Abreu - 21/09/2020 - Desmembramento Data de Remessa/Necessidade
			/*
			if (objFilter.ShippingDate.length > 0 && objFilter.ShippingDate[0] !== "") {
				var listDate = this.dateFormatter(objFilter.ShippingDate); // Transforma a data para o formato que esta no Hana (yyyyMMdd)

				if (listDate.length > 1) { // Caso tenha duas datas
					arrayFilterObj.push(new Filter("DataNecessidade", FilterOperator.BT, listDate[0], listDate[1]));
				} else { // Caso tenha apenas uma data
					arrayFilterObj.push(new Filter("DataNecessidade", FilterOperator.EQ, listDate[0]));
				}

				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			} */

			if (objFilter.requirementDate.length > 0 && objFilter.requirementDate[0] !== "") {
				var listDate = this.dateFormatter(objFilter.requirementDate); // Transforma a data para o formato que esta no Hana (yyyyMMdd)

				if (listDate.length > 1) { // Caso tenha duas datas
					arrayFilterObj.push(new Filter("DataNecessidade", FilterOperator.BT, listDate[0], listDate[1]));
				} else { // Caso tenha apenas uma data
					arrayFilterObj.push(new Filter("DataNecessidade", FilterOperator.EQ, listDate[0]));
				}

				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			// Fim - Marcell Abreu - 21/09/2020 - Desmembramento Data de Remessa/Necessidade
			if (objFilter.Relevance.length > 0) {
				arrayFilterObj.push(new Filter("RelevanciaKey", FilterOperator.EQ, objFilter.Relevance));
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.Provider.length > 0) {
				objFilter.Provider = this.getKeyFromObjFilters(objFilter.Provider);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Provider, "Fornecedor");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.UserStatus.length > 0) {
				objFilter.UserStatus = this.getSubKeyFromObjFilters(objFilter.UserStatus);

				arrayFilterObj = this.createArrayObjFilters(objFilter.UserStatus, "TxtStatusUsuario", true);
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.SystemStatus.length > 0) {
				//Inicio - Ricardo Magno (C0622403) - 30/03/2022 - Ajuste tokens do status do sistema
				objFilter.SystemStatus = this.getKeyFromObjFilters(objFilter.SystemStatus);
				//Fim - Ricardo Magno (C0622403) - 30/03/2022 - Ajuste tokens do status do sistema

				arrayFilterObj = this.createArrayObjFilters(objFilter.SystemStatus, "TxtStatusSistema", true);
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}

			// Fim - Marcell Abreu (C0615452) - 07/10/2020 - Inclusão dos campos de Gerencia (Task 127923 )
			if (objFilter.DirExec.length > 0) { //Diretoria Executiva
				objFilter.DirExec = this.getKeyFromObjFilters(objFilter.DirExec);

				arrayFilterObj = this.createArrayObjFilters(objFilter.DirExec, "DirExec");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.Dir.length > 0) { //Diretoria
				objFilter.Dir = this.getKeyFromObjFilters(objFilter.Dir);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Dir, "Dir");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.GerExec.length > 0) { //Gerencia Executiva
				objFilter.GerExec = this.getKeyFromObjFilters(objFilter.GerExec);

				arrayFilterObj = this.createArrayObjFilters(objFilter.GerExec, "GerExec");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.GerArea.length > 0) { //Gerencia Area
				objFilter.GerArea = this.getKeyFromObjFilters(objFilter.GerArea);

				arrayFilterObj = this.createArrayObjFilters(objFilter.GerArea, "GerArea");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.Superv.length > 0) { //Supervisão
				objFilter.Superv = this.getKeyFromObjFilters(objFilter.Superv);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Superv, "Superv");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			// Fim - Marcell Abreu (C0615452) - 07/10/2020 - Inclusão dos campos de Gerencia (Task 127923 )	
			//Inicio - Ricardo Ferreira - C0622403 - 15/03/2023 - Backlog 888724 - Inclusão do campo Equipamento na aplicação do Diligenciamento Unificado.
			if (objFilter.Equipamento.length > 0) { //Equipamento
				objFilter.Equipamento = this.getKeyFromObjFilters(objFilter.Equipamento);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Equipamento, "CodEqpto", true);
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			// Fim - Ricardo Ferreira - C0622403 - 15/03/2023 - Backlog 888724 - Inclusão do campo Equipamento na aplicação do Diligenciamento Unificado.
			var oDataFilter = new Array(new Filter({
				filters: oFilter,
				and: true
			}));

			return oDataFilter;
		},

		createArrayObjFilters: function (arrayFilter, attribute, isSubStringOF) {
			var arrayFilterObj = [],
				auxFilter = [],
				auxBool = false,
				format = /([*!()])/g;

			if (arrayFilter) {
				arrayFilter.forEach(function (value) {
					if (!this._isRanger(value)) {
						if (!isSubStringOF) {
							arrayFilterObj.push(new Filter(attribute, FilterOperator.EQ, value));
						} else {
							arrayFilterObj.push(new Filter(attribute, FilterOperator.Contains, value));
						}
					} else {
						if (this._countIncludeRanger(value) > 0 && this._countExcludeRanger(value) === 0) {
							if (this._countIncludeRanger(value) === 1) {
								arrayFilterObj.push(new Filter(attribute, FilterOperator.StartsWith, value.replace(format, "")));
							} else {
								arrayFilterObj.push(new Filter(attribute, FilterOperator.Contains, value.replace(format, "")));
							}
						} else {
							if (this._countIncludeRanger(value) === 1) { //Chamo de novo o include pois o StartsWith do ExcludeRange é assim "!(2019)*" e o Contains é "*!(2019)*". Ou seja, os asteriscos que me dirão se é contains ou StartsWith
								auxFilter.push(new Filter(attribute, FilterOperator.NotStartsWith, value.replace(format, ""), false));
								auxBool = true;
							} else {
								auxFilter.push(new Filter(attribute, FilterOperator.NotContains, value.replace(format, "")));
								auxBool = true;
							}
						}
					}
				}.bind(this));
			}

			if (auxBool) {
				var auxANDArrayFilterObj = [new Filter({
					filters: auxFilter,
					and: true
				})];

				var auxORArrayFilterObj = [new Filter({
					filters: arrayFilterObj,
					and: false
				})];

				auxANDArrayFilterObj = auxANDArrayFilterObj.concat(auxORArrayFilterObj);

				arrayFilterObj = new Filter({
					filters: auxANDArrayFilterObj,
					and: true
				});
			}

			return arrayFilterObj;
		},
		getKeyFromObjFilters: function (arrayFilter) {
			return arrayFilter.map(function (item) {
				// Inicio - Ricardo Magno - (C0622403) - 08/02/2022 - Inserir uma relação de Ordens no campo numero da Ordem do Diligenciamento.
				if (!this._isRanger(item.text)) {
					return item.key;
				} else {
					return item.text;
				}
			}.bind(this));
			// Fim - Ricardo Magno - (C0622403) - 08/02/2022 - Inserir uma relação de Ordens no campo numero da Ordem do Diligenciamento.
		},

		getSubKeyFromObjFilters: function (arrayFilter) {
			return arrayFilter.map(function (item) {
				if (!this._isRanger(item.text)) {
					return item.subKey;
				} else {
					return item.text;
				}
			}.bind(this));
		},

		dateFormatter: function (listDate) {
			var context = this;
			return listDate.map(function (date) {
				//Inicio - 18/08/2022 - Marcell Abreu - Tratamento formato Data por idioma
				if (context.getLanguageServices() === 'P') {
					//Fim - 18/08/2022 - Marcell Abreu - Tratamento formato Data por idioma					
					return date.substring(6, 10) + date.substring(3, 5) + date.substring(0, 2);
					//Inicio - 18/08/2022 - Marcell Abreu - Tratamento formato Data por idioma
				} else {
					return date.substring(6, 10) + date.substring(0, 2) + date.substring(3, 5);
				}
				//Fim - 18/08/2022 - Marcell Abreu - Tratamento formato Data por idioma
			});
		},
		// Início - 17.11.2020 - Raphael Barros - Adequação das aplicações no padrão i18n
		initTipoNotaModel: function () {
			var oModel = this.getOwnerComponent().getModel("oModelCockpitOM_BWHANA");
			var context = this;
			var oFilter = [];
			var jModelStatusEntrega = new JSONModel();
			var serviceLanguage = this.getLanguageServices();
			oFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			/*	//FiltroStatusEntregaSet
				oModel.read("/FiltroStatusEntregaSet", {
					filters: oFilter,
					success: function (oData, response) {
						if (oData) {
							var filters = {};
							filters.StatusEntrega = oData.results;
							jModelStatusEntrega.setData(filters);
							context.getView().setModel(jModelStatusEntrega, "FiltroStatusEntregaModel");
						}
					},
					error: function (oData, response) {
						if (oData) {}
					}
				});*/
			//FiltroRelevanciaSet
			var jModelRelevancia = new JSONModel();
			oModel.read("/FiltroRelevanciaSet", {
				filters: oFilter,
				success: function (oData, response) {
					if (oData) {
						var filters = {};
						filters.Relevancia = oData.results;
						jModelRelevancia.setData(filters);
						context.getView().setModel(jModelRelevancia, "FiltroRelevanciaModel");
					}
				},
				error: function (oData, response) {
					if (oData) {}
				}
			});
			/*	//FiltroStatusQtdeSet
				var jModelStatusQtde = new JSONModel();
				oModel.read("/FiltroStatusQtdeSet", {
					success: function (oData, response) {
						if (oData) {
							var filters = {};
							for (var i = 0; i < oData.results.length; i++) {
								switch (oData.results[i].StatusQtdeKey) {
								case 0:
									oData.results[i].StatusQtde = context.getOwnerComponent().getModel("i18n").getResourceBundle().getText(
										"filtroStatusQtdeZerado");
									break;
								case 1:
									oData.results[i].StatusQtde = context.getOwnerComponent().getModel("i18n").getResourceBundle().getText(
										"filtroStatusQtdeSuficiente");
									break;
								case 2:
									oData.results[i].StatusQtde = context.getOwnerComponent().getModel("i18n").getResourceBundle().getText(
										"filtroStatusQtdeInsuficiente");
									break;
								case 3:
									oData.results[i].StatusQtde = context.getOwnerComponent().getModel("i18n").getResourceBundle().getText(
										"filtroStatusQtdeZeradoCompleto");
									break;
								}
							}

							filters.StatusQtde = oData.results;
							jModelStatusQtde.setData(filters);
							context.getView().setModel(jModelStatusQtde, "FiltroStatusQtdeModel");
						}
					},
					error: function (oData, response) {
						if (oData) {}
					}
				});*/
		},
		getLanguageServices: function () {
			var i18nModel = this.getOwnerComponent().getModel("i18n").getResourceBundle();
			if (i18nModel.sLocale) {
				if (i18nModel.sLocale.substring(0, 2) === "pt") {
					return "P";
				} else {
					return "E";
				}
			}
		},
		// Fim - 17.11.2020 -  Raphael Barros - Adequação das aplicações no padrão i18n
		// Início - Raphael Barros () - 12.02.2021
		getLimitExport: function () {
			var oFilter = [];
			var context = this;
			var oModelLimitExport;
			var oModel = this.getOwnerComponent().getModel("oModelCockpitOM_BWHANA");
			oFilter.push(new Filter("NAME", FilterOperator.EQ, "LIM_EXPORT_DILIG"));

			oModel.read("/ParametrosIT", {
				filters: oFilter,
				success: function (oData, response) {
					if (oData) {
						oModelLimitExport = new JSONModel(oData.results[0]);
						sap.ui.getCore().setModel(oModelLimitExport, "LimitExport");

					}
				},
				error: function (oData, response) {
					if (oData) {}
				}
			});
		},
		// Fim - Raphael Barros - 12.02.2021
		// ///////////////////////////////// Filter /////////////////////////////////
		// _refineId: function (id) {
		// 	if (id.substring(0, 9) === "__xmlview") {
		// 		var idIndexOf = id.lastIndexOf("--") + 2;
		// 		return id.substring(idIndexOf, id.length);
		// 	} else {
		// 		return id;
		// 	}
		// },

		// _getModelFilter: function () {
		// 	var oModel = this.getView().getModel("filter");

		// 	return oModel;
		// },

		// _getFragmentName: function (fragmentName) {
		// 	return fragmentName + "Dialog";
		// },

		// _getMultiComboBoxStatusStep: function () {
		// 	return this.getView().byId("status");
		// },

		// _getMultiComboBoxStatusQt: function () {
		// 	return this.getView().byId("statusQuantidade");
		// },

		// getObjFilters: function () {
		// 	var oModel = this._getModelFilter(),
		// 		obj = {};

		// 	obj.OrderNumber = (oModel.getProperty("/OrderNumber") === undefined ? "" : oModel.getProperty("/OrderNumber"));
		// 	obj.LocationCenter = (oModel.getProperty("/LocationCenter") === undefined ? "" : oModel.getProperty("/LocationCenter"));
		// 	obj.LocationInstallation = (oModel.getProperty("/LocationInstallation") === undefined ? "" : oModel.getProperty("/LocationInstallation"));
		// 	obj.WorkCenter = (oModel.getProperty("/WorkCenter") === undefined ? "" : oModel.getProperty("/WorkCenter"));
		// 	obj.CenterWorkCenter = (oModel.getProperty("/CenterWorkCenter") === undefined ? "" : oModel.getProperty("/CenterWorkCenter"));
		// 	obj.CenterPlanningGroup = (oModel.getProperty("/CenterPlanningGroup") === undefined ? "" : oModel.getProperty("/CenterPlanningGroup"));
		// 	obj.PlanningGroup = (oModel.getProperty("/PlanningGroup") === undefined ? "" : oModel.getProperty("/PlanningGroup"));
		// 	obj.Receiver = (oModel.getProperty("/Receiver") === undefined ? "" : oModel.getProperty("/Receiver"));
		// 	obj.Material = (oModel.getProperty("/Material") === undefined ? "" : oModel.getProperty("/Material"));
		// 	obj.Requester = (oModel.getProperty("/Requester") === undefined ? "" : oModel.getProperty("/Requester"));
		// 	obj.DischargePoint = (oModel.getProperty("/DischargePoint") === undefined ? "" : oModel.getProperty("/DischargePoint"));
		// 	obj.Reserve = (oModel.getProperty("/Reserve") === undefined ? "" : oModel.getProperty("/Reserve"));
		// 	obj.Request = (oModel.getProperty("/Request") === undefined ? "" : oModel.getProperty("/Request"));
		// 	obj.Demand = (oModel.getProperty("/Demand") === undefined ? "" : oModel.getProperty("/Demand"));
		// 	obj.PartNumber = (oModel.getProperty("/PartNumber") === undefined ? "" : oModel.getProperty("/PartNumber"));
		// 	obj.Provider = (oModel.getProperty("/Provider") === undefined ? "" : oModel.getProperty("/Provider"));
		// 	obj.Contract = (oModel.getProperty("/Contract") === undefined ? "" : oModel.getProperty("/Contract"));
		// 	obj.StatusStep = (oModel.getProperty("/statusStepSelected") === undefined ? "" : oModel.getProperty("/statusStepSelected"));
		// 	obj.StatusQt = (oModel.getProperty("/statusQtSelected") === undefined ? "" : oModel.getProperty("/statusQtSelected"));

		// 	return obj;
		// },

		// /* Grupo de planejamento / Planning Group */
		// onFilterPlanningGroupHelpPress: function (oEvent, entity) {
		// 	this.inputId = oEvent.getSource().getId();
		// 	var centerPlanningGroup = "",
		// 		oModel = this._getModelFilter(),
		// 		oFilter = [];

		// 	if (oModel.getProperty("/CenterPlanningGroup") !== undefined) {
		// 		centerPlanningGroup = oModel.getProperty("/CenterPlanningGroup");
		// 	}

		// 	if (centerPlanningGroup.length > 0) {
		// 		centerPlanningGroup.forEach(function (center) {
		// 			oFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
		// 		});
		// 	}

		// 	this._dialogOpen("PlanningGroup", oEvent.getSource(), entity, oFilter);
		// },

		// /* Centro de trabalho / Work Center */
		// onFilterWorkCenterHelpPress: function (oEvent, entity) {
		// 	this.inputId = oEvent.getSource().getId();
		// 	var centerWorkCenter = "",
		// 		oModel = this._getModelFilter(),
		// 		oFilter = [];

		// 	if (oModel.getProperty("/CenterWorkCenter") !== undefined) {
		// 		centerWorkCenter = oModel.getProperty("/CenterWorkCenter");
		// 	}

		// 	if (centerWorkCenter.length > 0) {
		// 		centerWorkCenter.forEach(function (center) {
		// 			oFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
		// 		});
		// 	}

		// 	this._dialogOpen("WorkCenter", oEvent.getSource(), entity, oFilter);
		// },

		// /* Local de instalação / Location Installation */
		// onFilterLocationInstallationHelpPress: function (oEvent, entity) {
		// 	this.inputId = oEvent.getSource().getId();
		// 	var locationCenter = "",
		// 		oModel = this._getModelFilter(),
		// 		oFilter = [];

		// 	if (oModel.getProperty("/LocationCenter") !== undefined) {
		// 		locationCenter = oModel.getProperty("/LocationCenter");
		// 	}

		// 	if (locationCenter.length > 0) {
		// 		locationCenter.forEach(function (location) {
		// 			oFilter.push(new Filter("CodLocalInstalacao", FilterOperator.EQ, location.key));
		// 		});
		// 	}

		// 	this._dialogOpen("LocationInstallation", oEvent.getSource(), entity, oFilter);
		// },

		// /* Outros / Others */
		// onFilterHelpPress: function (oEvent, entity) {
		// 	this.inputId = oEvent.getSource().getId();
		// 	this._dialogOpen(this._refineId(this.inputId), oEvent.getSource(), entity);
		// },

		// _dialogOpen: function (fragmentName, input, entity, arrayFilter) {
		// 	var dialogName = this._getFragmentName(fragmentName),
		// 		oModelFilter = this._getModelFilter();

		// 	oModelFilter.setProperty("/currentOpenDialog", dialogName);

		// 	if (!this[dialogName]) {
		// 		this[dialogName] = sap.ui.xmlfragment("UnifiedDiligence.OM-Cockpit-UnifiedDiligence.view.fragments_filter." + fragmentName, this);
		// 		this.getView().addDependent(this[dialogName]);
		// 		jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this[dialogName]);

		// 		this._buildDialogTable(dialogName, entity, arrayFilter);
		// 	} else {
		// 		this[dialogName].setTokens([]); // Limpar os tokens, para não concatenar com os que já existiam.
		// 		this._refreshDialogTable(dialogName, arrayFilter);
		// 	}
		// 	this[dialogName].setTokens(input.getTokens());
		// 	this[dialogName].update();
		// 	this[dialogName].open();
		// },

		// _buildDialogTable: function (dialogName, entity, arrayFilter) {
		// 	var oModel = this.getView().getModel("oModelCockpitOM"),
		// 		oModelColumns = this.getView().getModel("oColModel"),
		// 		colsModel = new JSONModel();

		// 	this[dialogName].getTableAsync().then(function (oTable) {
		// 		oTable.setModel(oModel);

		// 		//Na hora de setar a model "columns" na table, é necessário que a propriedade do data do JsonModel, tenha o nome "cols".
		// 		colsModel.setProperty("/cols", oModelColumns.getProperty("/" + entity));

		// 		oTable.setModel(colsModel, "columns");

		// 		if (oTable.bindRows) {
		// 			oTable.setBusy(true);
		// 			oTable.setThreshold(0);
		// 			oTable.setEnableBusyIndicator(true);
		// 			oTable.bindAggregation("rows", "/" + entity);

		// 			var oBinding = oTable.getBinding("rows");
		// 			oBinding.filter(arrayFilter);

		// 			this._getModelFilter().setProperty("/currentFilter" + dialogName, arrayFilter);

		// 			oTable.getBinding("rows").attachDataReceived(function () {
		// 				this[dialogName].update();
		// 				oTable.setBusy(false);
		// 			}.bind(this));
		// 		}
		// 	}.bind(this));
		// },

		// _refreshDialogTable: function (dialogName, arrayFilter) {
		// 	this[dialogName].getTableAsync().then(function (oTable) {
		// 		var aFilters = oTable.getBinding().aFilters;

		// 		if ((aFilters !== "" && aFilters !== undefined) && (arrayFilter !== "" && arrayFilter !== undefined)) {
		// 			if (aFilters.length > 0 || arrayFilter.length > 0) {
		// 				if (JSON.stringify(aFilters) !== JSON.stringify(arrayFilter)) {
		// 					oTable.setBusy(true);
		// 					var oBinding = oTable.getBinding("rows");
		// 					oBinding.filter(arrayFilter);

		// 					this._getModelFilter().setProperty("/currentFilter" + dialogName, arrayFilter);

		// 					oTable.getBinding("rows").attachDataReceived(function () {
		// 						oTable.setBusy(false);
		// 					}.bind(this));
		// 				}
		// 			}
		// 		}
		// 	}.bind(this));
		// },

		// onFilterBarSearch: function (oEvent) {
		// 	var filterModel = this._getModelFilter();
		// 	var dialog = filterModel.getProperty("/currentOpenDialog");
		// 	var filters = oEvent.getParameters().selectionSet;
		// 	var arrayFilter = [];

		// 	filters.forEach(function (filter) {
		// 		if (filter.getValue() !== "") {
		// 			if (filter.getProperty("name") === "Ordem" && filter.getValue().length > 11) {
		// 				arrayFilter.push(new Filter(filter.getName(), FilterOperator.EQ, filter.getValue()));
		// 			} else {
		// 				arrayFilter.push(new Filter(filter.getName(), FilterOperator.Contains, filter.getValue()));
		// 			}
		// 		}
		// 	});

		// 	this._searchDialogTable(dialog, arrayFilter);
		// },

		// _searchDialogTable: function (dialogName, arrayFilter) {
		// 	this[dialogName].getTableAsync().then(function (oTable) {
		// 		var oBinding = oTable.getBinding("rows"),
		// 			filterModel = this._getModelFilter(),
		// 			currentFilter = filterModel.getProperty("/currentFilter" + dialogName) === undefined ? [] : filterModel.getProperty(
		// 				"/currentFilter" + dialogName),
		// 			filters = arrayFilter.concat(currentFilter);

		// 		oTable.setBusy(true);

		// 		oBinding.filter(filters);

		// 		oTable.getBinding("rows").attachDataReceived(function () {
		// 			oTable.setBusy(false);
		// 		}.bind(this));
		// 	}.bind(this));
		// },

		// onDialogOkPress: function (oEvent) {
		// 	var oSelectedItem = oEvent.getParameter("tokens"),
		// 		oSelectedItemSubKeys = oEvent.getSource().getKeys() === undefined ? "" : oEvent.getSource().getKeys(),
		// 		oModel = this._getModelFilter(),
		// 		filterModel = this._getModelFilter(),
		// 		dialog = filterModel.getProperty("/currentOpenDialog");

		// 	if (oSelectedItem) {
		// 		var arrayValues = [],
		// 			itemSubKey = "";

		// 		oSelectedItem.forEach(function (item) {
		// 			if (item.getCustomData()[0]) {
		// 				itemSubKey = item.getCustomData()[0].getValue()[oSelectedItemSubKeys] === undefined ? "" : item.getCustomData()[0].getValue()[
		// 					oSelectedItemSubKeys];
		// 			}

		// 			arrayValues.push({
		// 				text: item.getText(),
		// 				key: item.getKey(),
		// 				subKey: itemSubKey // item.getCustomData()[0].getValue()["Property"]
		// 			});
		// 		}.bind(this));

		// 		var property = this._refineId(this.inputId);
		// 		oModel.setProperty("/" + property, arrayValues);

		// 		if (this.filterChanged) {
		// 			this.filterChanged(property);
		// 		}
		// 	}

		// 	this[dialog].close();
		// 	this.fetchingVariants();
		// },

		// onDialogCancelPress: function () {
		// 	var filterModel = this._getModelFilter();
		// 	var dialog = filterModel.getProperty("/currentOpenDialog");
		// 	this[dialog].close();
		// },

		// filterChanged: function (property) {
		// 	var filterModel = this._getModelFilter();
		// 	var oFieldMapModel = this.getView().getModel("oFieldMapModel");
		// 	var fields = oFieldMapModel.getProperty("/" + property);

		// 	if (fields) {
		// 		fields.forEach(function (field) {
		// 			filterModel.setProperty("/" + field.property, "");
		// 		});
		// 	}
		// },

		// onStatusStepChange: function (oEvent) {
		// 	var filterModel = this._getModelFilter(),
		// 		statusList = this._getObjectsFromStatus(oEvent.getParameters().selectedItems);

		// 	filterModel.setProperty("/statusStepSelected", statusList);

		// 	this.fetchingVariants();
		// },

		// onStatusQtChange: function (oEvent) {
		// 	var filterModel = this._getModelFilter(),
		// 		statusList = this._getObjectsFromStatus(oEvent.getParameters().selectedItems);

		// 	filterModel.setProperty("/statusQtSelected", statusList);

		// 	this.fetchingVariants();
		// },

		// _getObjectsFromStatus: function (statusList) {
		// 	return statusList.map(function (status) {
		// 		return {
		// 			key: status.getKey(),
		// 			text: status.getText()
		// 		};
		// 	});
		// },

		// ///////////////////////////////// Variant Management /////////////////////////////////
		// fetchingVariants: function () {
		// 	var oVariantMgmtControl = this.getView().byId("variantManagement"),
		// 		oVariantModel = new JSONModel();

		// 	// get Variants from personalization set and set the model of variants list to variant managment control
		// 	this.getAllVariants(function (aVariants) {
		// 		oVariantModel.setProperty("/VariantsDiligence", aVariants);
		// 		oVariantMgmtControl.setModel(oVariantModel);
		// 		this.checkVariantOverwrite(oVariantMgmtControl);
		// 	}.bind(this));
		// },

		// getAllVariants: function (fnCallBack) {
		// 	var oPersonalizationVariantSet = {},
		// 		aExistingVariants = [],
		// 		aVariantKeysAndNames = [];

		// 	//get the personalization service of shell
		// 	this._oPersonalizationService = sap.ushell.Container.getService("Personalization");
		// 	this._oPersonalizationContainer = this._oPersonalizationService.getPersonalizationContainer("MyVariantContainer");
		// 	this._oPersonalizationContainer.fail(function () {
		// 		// call back function in case of fail
		// 		fnCallBack(aExistingVariants);
		// 	});
		// 	this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
		// 		// check if the current variant set exists, If not, add the new variant set to the container
		// 		if (!(oPersonalizationContainer.containsVariantSet("UnifiedDiligenceVariants"))) {
		// 			oPersonalizationContainer.addVariantSet("UnifiedDiligenceVariants");
		// 		}
		// 		// get the variant set
		// 		oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("UnifiedDiligenceVariants");
		// 		aVariantKeysAndNames = oPersonalizationVariantSet.getVariantNamesAndKeys();
		// 		for (var key in aVariantKeysAndNames) {
		// 			if (aVariantKeysAndNames.hasOwnProperty(key)) {
		// 				var oVariantItemObject = {};
		// 				oVariantItemObject.VariantKey = aVariantKeysAndNames[key];
		// 				oVariantItemObject.VariantName = key;
		// 				aExistingVariants.push(oVariantItemObject);
		// 			}
		// 		}

		// 		fnCallBack(aExistingVariants);
		// 	}.bind(this));
		// },

		// onSaveAsVariant: function (oEvent) {
		// 	var parameters = oEvent.getParameters();

		// 	var oSelectedFilterData = this.getObjFilters();
		// 	//oSelectedFilterData is the json object with the data seleced in the filter bar
		// 	this.saveVariant(parameters.name, oSelectedFilterData, function () {
		// 		//Do the required actions
		// 	}.bind(this));
		// },

		// saveVariant: function (sVariantName, oFilterData, fnCallBack) {
		// 	// save variants in personalization container
		// 	this._oPersonalizationContainer.fail(function () {
		// 		// call back function in case of fail
		// 		fnCallBack(false);
		// 	});
		// 	this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
		// 		var oPersonalizationVariantSet = {},
		// 			oVariant = {},
		// 			sVariantKey = "";
		// 		// check if the current variant set exists, If not, add the new variant set to the container
		// 		if (!(oPersonalizationContainer.containsVariantSet("UnifiedDiligenceVariants"))) {
		// 			oPersonalizationContainer.addVariantSet("UnifiedDiligenceVariants");
		// 		}
		// 		// get the variant set
		// 		oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("UnifiedDiligenceVariants");

		// 		//get if the variant exists or add new variant
		// 		sVariantKey = oPersonalizationVariantSet.getVariantKeyByName(sVariantName);
		// 		if (sVariantKey) {
		// 			oVariant = oPersonalizationVariantSet.getVariant(sVariantKey);
		// 		} else {
		// 			oVariant = oPersonalizationVariantSet.addVariant(sVariantName);
		// 			this.getView().getModel().setProperty("/ActualVariantSelected", oVariant._oVariantKey);
		// 			this.getView().byId("variantManagement").oSelectedItem.setKey(oVariant._oVariantKey);
		// 		}
		// 		if (oFilterData) {
		// 			oVariant.setItemValue("Filter", JSON.stringify(oFilterData));
		// 		}
		// 		oPersonalizationContainer.save().fail(function () {
		// 			//call callback fn with false
		// 			fnCallBack(false);
		// 		}).done(function () {
		// 			//call call back with true
		// 			fnCallBack(true);
		// 		}.bind(this));
		// 	}.bind(this));

		// 	this.fetchingVariants();
		// },

		// onManageVariant: function (oEvent) {
		// 	var parameters = oEvent.getParameters(),
		// 		aDeletedVariants = parameters.deleted,
		// 		aRenamedVariants = parameters.renamed,
		// 		aDefaultVariants = parameters.def;
		// 	// sNewDefaultVariantKey = parameters.def;

		// 	if (aDeletedVariants.length > 0) {
		// 		this.deleteVariants(aDeletedVariants, function (bDeleted) {});
		// 	}
		// 	if (aRenamedVariants.length > 0) {
		// 		// get the variants from variant set and rename them in the personalization variant set and then save it.
		// 		this.renameVariants(aRenamedVariants, function (bRenamed) {});
		// 	}
		// 	if (aDefaultVariants) {
		// 		this.setDefaultVariants(aDefaultVariants, function (bDefault) {});
		// 	}
		// },

		// setDefaultVariants: function (aVariant, fnCallback) {
		// 	var oPersonalizationVariantSet = {},
		// 		variant = aVariant;
		// 	this._oPersonalizationContainer.fail(function () {
		// 		//handle failure case
		// 	});
		// 	this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
		// 		if (!(oPersonalizationContainer.containsVariantSet("UnifiedDiligenceVariants"))) {
		// 			oPersonalizationContainer.addVariantSet("UnifiedDiligenceVariants");
		// 		}
		// 		oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("UnifiedDiligenceVariants");

		// 		/* Futuro desenvolvedor...
		// 				Para realizar esta atividade, é necessário salvar o item que o usuário selecionou 
		// 			como Default e salvar nesta propriedade ("/DefaultVariant").
		// 				O problema é que eu não sei como salvar isto e depois recuperar na primeira vez que as variants são
		// 			carregadas. Por este motivo eu alterei essa propriedade no XML e coloquei como texto "Padrão", por falta de tempo.

		// 			Propriedade alterada: standardItemText="{/DefaultVariant}"
		// 		*/

		// 		oPersonalizationContainer.save().fail(function () {
		// 			//handle failure case
		// 			fnCallback(false);
		// 		}).done(function () {
		// 			fnCallback(true);
		// 		}.bind(this));
		// 	}.bind(this));
		// },

		// renameVariants: function (aVariant, fnCallback) {
		// 	var oPersonalizationVariantSet = {};
		// 	this._oPersonalizationContainer.fail(function () {
		// 		//handle failure case
		// 	});
		// 	this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
		// 		if (!(oPersonalizationContainer.containsVariantSet("UnifiedDiligenceVariants"))) {
		// 			oPersonalizationContainer.addVariantSet("UnifiedDiligenceVariants");
		// 		}
		// 		oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("UnifiedDiligenceVariants");
		// 		var variant;
		// 		aVariant.forEach(function (avariant) {
		// 			if (avariant.name) {
		// 				variant = oPersonalizationVariantSet.getVariant(avariant.key);
		// 				variant._oVariantName = avariant.name;
		// 			}
		// 		});

		// 		oPersonalizationContainer.save().fail(function () {
		// 			//handle failure case
		// 			fnCallback(false);
		// 		}).done(function () {
		// 			fnCallback(true);
		// 		}.bind(this));
		// 	}.bind(this));
		// },

		// deleteVariants: function (aVariantKeys, fnCallback) {
		// 	var oPersonalizationVariantSet = {};
		// 	this._oPersonalizationContainer.fail(function () {
		// 		//handle failure case
		// 	});
		// 	this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
		// 		if (!(oPersonalizationContainer.containsVariantSet("UnifiedDiligenceVariants"))) {
		// 			oPersonalizationContainer.addVariantSet("UnifiedDiligenceVariants");
		// 		}
		// 		oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("UnifiedDiligenceVariants");
		// 		for (var iCount = 0; iCount < aVariantKeys.length; iCount++) {
		// 			if (aVariantKeys[iCount]) {
		// 				oPersonalizationVariantSet.delVariant(aVariantKeys[iCount]);
		// 			}
		// 		}
		// 		oPersonalizationContainer.save().fail(function () {
		// 			//handle failure case
		// 			fnCallback(false);
		// 		}).done(function () {
		// 			fnCallback(true);
		// 		}.bind(this));
		// 	}.bind(this));
		// },

		// checkVariantOverwrite: function (oVariantMgmtControl) {
		// 	var variantKey = this.getView().getModel().getProperty("/ActualVariantSelected");

		// 	if (variantKey) {
		// 		var objFilter = this.getObjFilters();

		// 		this.getVariantFromKey(variantKey, function (oSelectedVariant) {
		// 			//logic with the data in variant --oSelectedVariant
		// 			if (oSelectedVariant) {
		// 				if (JSON.stringify(objFilter) !== oSelectedVariant._oItemMap.entries.Filter) {
		// 					oVariantMgmtControl.currentVariantSetModified(true);
		// 				}
		// 			}
		// 		}.bind(this));
		// 	}
		// },

		// onSelectVariant: function (oEvent) {
		// 	var parameters = oEvent.getParameters(),
		// 		sSelectedVariantKey = parameters.key,
		// 		filterModel = this._getModelFilter();

		// 	if (sSelectedVariantKey) {
		// 		this.getVariantFromKey(sSelectedVariantKey, function (oSelectedVariant) {
		// 			//logic with the data in variant --oSelectedVariant
		// 			if (oSelectedVariant) {
		// 				this.getView().getModel().setProperty("/ActualVariantSelected", sSelectedVariantKey);

		// 				var objFilter = JSON.parse(oSelectedVariant._oItemMap.entries.Filter);
		// 				// Caro desenvolvedor, os dois "setData" são aritificios técnicos utilizados para solucionar o seguinte problema:
		// 				// Na tela, existem campos bloqueados que são desbloqueados por outros. Por isso, o primeiro setData desbloqueia os campos e o segundo setData
		// 				// realmente 'seta' os valores nos cambos que estavam bloqueados.
		// 				filterModel.setData(objFilter);
		// 				filterModel.setData(objFilter);

		// 				//Seta os valores e as seleções nos MultiComboBox dos status
		// 				this._setDataOnStatusModel(objFilter);
		// 			} else {
		// 				var obj = this.getObjFilters();

		// 				Object.getOwnPropertyNames(obj).forEach(function (prop) {
		// 					obj[prop] = "";
		// 				});

		// 				filterModel.setData(obj);
		// 				//Seta os valores e as seleções nos MultiComboBox dos status
		// 				this._setDataOnStatusModel(obj);
		// 			}

		// 		}.bind(this));
		// 	}
		// },

		// getVariantFromKey: function (sVariantKey, fnCallback) {
		// 	this._oPersonalizationContainer.fail(function () {
		// 		// call back function in case of fail
		// 		if (fnCallback) {
		// 			fnCallback("");
		// 		}
		// 	});
		// 	this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
		// 		var oPersonalizationVariantSet = {};

		// 		// check if the current variant set exists, If not, add the new variant set to the container
		// 		if (!(oPersonalizationContainer.containsVariantSet("UnifiedDiligenceVariants"))) {
		// 			oPersonalizationContainer.addVariantSet("UnifiedDiligenceVariants");
		// 		}

		// 		// get the variant set
		// 		oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("UnifiedDiligenceVariants");
		// 		fnCallback(oPersonalizationVariantSet.getVariant(sVariantKey));
		// 	});
		// },

		// _setDataOnStatusModel: function (objFilter) {
		// 	var userStatusList = [],
		// 		systemStatusList = [],
		// 		multiComboBoxStatusStep = this._getMultiComboBoxStatusStep(),
		// 		multiComboBoxStatusQt = this._getMultiComboBoxStatusQt();

		// 	if (objFilter.StatusStep.length > 0) {
		// 		objFilter.StatusStep.forEach(function (status) {
		// 			systemStatusList.push(status.key);
		// 		});

		// 		multiComboBoxStatusStep.setSelectedKeys(systemStatusList);
		// 	} else {
		// 		multiComboBoxStatusStep.setSelectedKeys([]);
		// 	}
		// 	if (objFilter.StatusQt.length > 0) {
		// 		objFilter.StatusQt.forEach(function (status) {
		// 			userStatusList.push(status.key);
		// 		});

		// 		multiComboBoxStatusQt.setSelectedKeys(userStatusList);
		// 	} else {
		// 		multiComboBoxStatusQt.setSelectedKeys([]);
		// 	}
		// }

		onExportDiligence: function () {
			this.onExportReserve();
			this.onExportRequisition();
			// Início - Gabriel Aquino - C0621885 - 05/01/2023 - Unificação do arquivo de exportação de Reservas e Requisições.
			this.onExportUnified();
			// Fim - Gabriel Aquino - C0621885 - 05/01/2023 - Unificação do arquivo de exportação de Reservas e Requisições.
		},

		// Início - Gabriel Aquino - C0621885 - 05/01/2023 - Unificação do arquivo de exportação.
		loadExportUnified: function (oModel, aFiltersReserve, aFiltersRequi) {
			this.oView.setBusy(true);
			oModel.read("/ReservaSetT/", {
				filters: aFiltersReserve,
				success: function (oDataReserve, responseReserve) {

					this.oView.setBusy(true);
					oModel.read("/RequisicaoSetT/", {
						filters: aFiltersRequi,
						success: function (oDataRequi, responseRequi) {

							var aDataRequi = oDataRequi.results;
							var listBindingRequi = this.byId("requisitionsTable").getBinding("items");
							var vRiskFormatterText = this.formatter.riskFormatterText.bind(this);
							var aDataReserve = oDataReserve.results;
							var listBindingReserve = this.byId("reservesTable").getBinding("items");
							var aDataUnified = aDataReserve.concat(aDataRequi);

							aDataUnified.forEach(function (row) {
								row["RiscoCMA"] = vRiskFormatterText(row["RiscoCMA"]);
							}.bind(this));
							
							//Start - C0657875 - Clayton Pereira - INC02612477 - 24.05.2024
							var countList = 0;
							if(listBindingReserve){
							    countList = countList + listBindingReserve.getLength();
							};
							if(listBindingRequi){
							    countList = countList + listBindingRequi.getLength();
							};

							this.getView().setBusy(false);
							return countList < 1 ? null : this.exportSpreadsheet({
							//this.getView().setBusy(false);
							//return listBindingReserve.getLength() + listBindingRequi.getLength() < 1 ? null : this.exportSpreadsheet({
							//End - C0657875 - Clayton Pereira - INC02612477 - 24.05.2024
								workbook: {
									columns: this.createColumnUnified()
										// columns: this.createColumnReserve(),
										// columns: this.createColumnRequisition()
								},
								dataSource: aDataUnified,
								worker: false,
								showProgress: true,
								fileName: this.getResourceBundle().getText("unifiedExportFile") + ".xlsx"
							});
						}.bind(this),
						error: function (oDataRequi, responseRequi) {
							MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErrorExport"));
							this.getView().setBusy(false);
						}.bind(this)
					});
				}.bind(this),
				error: function (oData, response) {
					MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErrorExport"));
					this.getView().setBusy(false);
				}.bind(this)
			});
		},
		// Fim - Gabriel Aquino - C0621885 - 05/01/2023 - Unificação do arquivo exportado.

		//Ricardo Magno - (C0622403) - Inicio - 26/10/2021 - Export da Lista para excel.
		loadExportReserve: function (oModel, aFilters) {
			this.oView.setBusy(true);
			oModel.read("/ReservaSetT/", {
				filters: aFilters,
				success: function (oData, response) {
					var aData = oData.results;
					var listBinding = this.byId("reservesTable").getBinding("items");
					var vInputDateFormatter = this.formatter.inputDateFormatter.bind(this);
					var vRiskFormatterText = this.formatter.riskFormatterText.bind(this);
					//aData = aData.slice(0, 5000);
					aData.forEach(function (row) {
						row["RiscoCMA"] = vRiskFormatterText(row["RiscoCMA"]);
					}.bind(this));

					this.getView().setBusy(false);
					return listBinding.getLength() < 1 ? null : this.exportSpreadsheet({

						workbook: {
							columns: this.createColumnReserve()
						},
						dataSource: aData,
						// dataSource: {
						// 	type: "OData",
						// 	useBatch: false,
						// 	serviceUrl: listBinding.getModel().sServiceUrl,
						// 	headers: listBinding.getModel().getHeaders(),
						// 	dataUrl: listBinding.getDownloadUrl(),
						// 	count: this.limitExport,
						// 	sizeLimit: this.limitExport
						// },
						worker: false,
						showProgress: true,
						fileName: this.getResourceBundle().getText("reserveExportFile") + ".xlsx"
					});

				}.bind(this),
				error: function (oData, response) {
					MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErrorExport"));
					this.getView().setBusy(false);
				}.bind(this)
			});
		},
		loadExportRequisition: function (oModel, aFilters) {
			this.oView.setBusy(true);
			// var listBinding = this.byId("requisitionsTable").getBinding("items");
			// return listBinding.getLength() < 1 ? null : this.exportSpreadsheet({
			// 	workbook: {
			// 		columns: this.createColumnRequisition()
			// 	},
			// 	dataSource: {
			// 		type: "OData",
			// 		useBatch: false,
			// 		serviceUrl: listBinding.getModel().sServiceUrl,
			// 		headers: listBinding.getModel().getHeaders(),
			// 		dataUrl: listBinding.getDownloadUrl(),
			// 		count: this.limitExport,
			// 		sizeLimit: this.limitExport
			// 	},
			// 	worker: false,
			// 	showProgress: true,
			// 	fileName: this.getResourceBundle().getText("requisitionExportFile") + ".xlsx"
			// });
			oModel.read("/RequisicaoSetT/", {
				filters: aFilters,
				success: function (oData, response) {
					var aData = oData.results;
					var listBinding = this.byId("requisitionsTable").getBinding("items");
					var vRiskFormatterText = this.formatter.riskFormatterText.bind(this);
					aData.forEach(function (row) {
						row["RiscoCMA"] = vRiskFormatterText(row["RiscoCMA"]);
					}.bind(this));

					this.getView().setBusy(false);
					return listBinding.getLength() < 1 ? null : this.exportSpreadsheet({

						workbook: {
							columns: this.createColumnRequisition()
						},
						dataSource: aData,
						worker: false,
						showProgress: true,
						fileName: this.getResourceBundle().getText("requisitionExportFile") + ".xlsx"
					});

				}.bind(this),
				error: function (oData, response) {
					MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErrorExport"));
					this.getView().setBusy(false);
				}.bind(this)
			});

		},
		//Ricardo Magno - (C0622403) - Fim - 26/10/2021 - Export da Lista para excel.

		// Início - Gabriel Aquino - C0621885 - 07/07/2022 - Tornar campo Fornecedor, link para envio de email.
		handleEmailPress: function (DescFornecedor, EmailFornecedor, NumDocCompra, NumItemDocCompra) {
			//
			var URLHelper = mobileLibrary.URLHelper;
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			URLHelper.triggerEmail(EmailFornecedor, i18nModel.getText("txtPedido2pt") + " " + NumDocCompra + "/" +
				NumItemDocCompra, i18nModel.getText("txtPedido2pt") + " " + NumDocCompra + "/" +
				NumItemDocCompra, false);

		},
		// Fim - Gabriel Aquino - C0621885 - 07/07/2022 - Tornar campo Fornecedor, link para envio de email.

		//
		/*	var URLHelper = mobileLibrary.URLHelper;
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			URLHelper.triggerEmail(EmailFornecedor, i18nModel.getText("txtPedido2pt") + " " + NumDocCompra + "/" +
				NumItemDocCompra, i18nModel.getText("txtPedido2pt") + " " + NumDocCompra + "/" +
				NumItemDocCompra, false);

		},*/
		// Fim - Gabriel Aquino - C0621885 - 07/07/2022 - Tornar campo Fornecedor, link para envio de email.
		//

		// Início - Gabriel Aquino - C0621885 - 19/04/2023 - Marcar Todos em campos adicionais.
		onSelectAll: function (oEvent) {

			var bSelected = oEvent.getParameter("selected"); // Obter o estado selecionado do checkbox "Marcar Tudo"
			var oHBox = oEvent.getSource().getParent(); // Obter o HBox pai do checkbox "Marcar Tudo"
			var aCheckBoxes = oHBox.getItems(); // Obter uma matriz de todos os controles dentro do HBox

			for (var i = 0; i < aCheckBoxes.length; i++) { // Iterar sobre a matriz de controles
				var oCheckBox = aCheckBoxes[i];
				if (oCheckBox instanceof sap.m.CheckBox) { // Verificar se o controle é um checkbox
					oCheckBox.setSelected(bSelected); // Definir o estado selecionado do checkbox com base no valor do checkbox "Marcar Tudo"
				}
			}
		},
		// Fim - Gabriel Aquino - C0621885 - 19/04/2023 - Marcar Todos em campos adicionais.
		
		//Início - Gabriel Aquino - C0621885 - 09/11/2023 - Inclusão de filtro ItemRejeitado.
		removeItemRejeitado: function (aFilter) {
			var aFilterResponse = [];

			if (aFilter) {
				aFilter.forEach(function (filtro) {
					//Início - Gabriel Silva - C0621885 - 17/09/2024 - Apontamento para novo campo
					if (filtro.sPath !== "ItemEliminado") {
					//Fim - Gabriel Silva - C0621885 - 17/09/2024 - Apontamento para novo campo	
						aFilterResponse.push(filtro);
					}
				});
				return aFilterResponse;
			} else {
				return aFilter;
			}
		},
		//Fim - Gabriel Aquino - C0621885 - 09/11/2023 - Inclusão de filtro ItemRejeitado.
		removePedidoRejeitado: function (aFilter) {
			var aFilterResponse = [];

			if (aFilter) {
				aFilter.forEach(function (filtro) {
					if (filtro.sPath !== "PedidoRejeitado") {
						aFilterResponse.push(filtro);
					}
				});
				return aFilterResponse;
			} else {
				return aFilter;
			}
		}
	});

});