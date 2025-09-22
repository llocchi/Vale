sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"./Base",
	"sap/ui/model/json/JSONModel",
	"./Formatter",
	"sap/ui/model/Filter",
	"sap/m/MessageToast",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",
	"sap/ui/model/resource/ResourceModel"
], function (Controller, Base, JSONModel, Formatter, Filter, MessageToast, FilterOperator, Sorter, ResourceModel) {
	"use strict";

	return Base.extend("Provisioning.OM-Cockpit-ProvisioningDashboard.controller.Dashboard", {
		formatter: Formatter,

		onInit: function () {
			this.oView = this.getView();
			this.oRouter = this.getOwnerComponent().getRouter();

			// this.oRouter.getRoute("TargetDashboard").attachPatternMatched(this._onMatchedDashboard, this);
			// Início - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem
			// set i18n model on view
			var i18nModel = new ResourceModel({
				bundleName: "Provisioning.OM-Cockpit-ProvisioningDashboard.i18n.i18n"
			});
			this.getView().setModel(i18nModel, "i18n");
			this.oBundle = this.getView().getModel("i18n").getResourceBundle();
			this.initTipoOrdemModel();
			// Fim - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem
			// Início - Ricardo Ferreira - (C0622403) - 18/11/2020 - Navegação entre aplicações.
			this.getOwnerComponent().getModel("filterDashboard").setData({
				TipoOrdem: []
			});
			// Fim - Ricardo Ferreira - (C0622403) - 18/11/2020 - Navegação entre aplicações.
		},

		onBeforeRendering: function () {
			this.fetchingVariantsDefault();
			this.setChartModel();
			this.setOrderMaterialObj();
			this.setOrderDateObj();
			//Início - Gabriel Aquino - C0621885 - 26/09/2022 - Definindo valores default nos cards com status usuario.
			this.setDefaultUserStatus();
			//Fim - Gabriel Aquino - C0621885 - 26/09/2022 - Definindo valores default nos cards com status usuario.
			var list = this.getView().byId("OrderMaterialObj"); // Recupera a lista
		},

		// Inicio - Gabriel Aquino (C0621885) - 04/12/2020 - Navegação de retorno das aplicações.
		onAfterRendering: function () {
			this.checkReturnNavigation();
		},
		// Fim - Gabriel Aquino (C0621885) - 04/12/2020 - Navegação de retorno das aplicações.

		// _onMatchedDashboard: function (oEvent) {
		// 	var url = window.location.href;
		// 	var i = url.search('sap-xapp-state');

		// 	if (i > 0) { // Caso encontre alguma xapp State
		// 		i = i + 15;

		// 		var sAppStateKey = url.substring(i);

		// 		var oContainer = sap.ushell.Container.getService("CrossApplicationNavigation");
		// 		var oComponent = this.getOwnerComponent();

		// 		oContainer.getAppState(oComponent, sAppStateKey).done(function (oSavedAppState) {
		// 			var data = oSavedAppState.getData(),
		// 				view = this.getView();

		// 			view.getModel().setData(data.oModel);
		// 			view.getModel("oModelCockpitOM_BWHANA").setData(data.oModelCockpitOM_BWHANA);
		// 			view.getModel("filterDashboard").setData(data.filterDashboard);
		// 		}.bind(this));
		// 	}
		// },

		/*
		 * Initialize the chart model with the status and quantity.
		 */
		setChartModel: function () {
			var obj = [{
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				Status: this.getView().getModel("i18n").getResourceBundle().getText("statusBaixo"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				Quantity: 0
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				Status: this.getView().getModel("i18n").getResourceBundle().getText("statusMedio"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				Quantity: 0
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				Status: this.getView().getModel("i18n").getResourceBundle().getText("statusAlto"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				Quantity: 0
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				Status: this.getView().getModel("i18n").getResourceBundle().getText("statusMAlta"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				Quantity: 0
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				Status: this.getView().getModel("i18n").getResourceBundle().getText("statusEmerg"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				Quantity: 0
			}];

			this.getView().getModel().setProperty("/orderChartObj", obj);
		},

		/*
		 * Initialize the material model with the title, quantity, color and percentage.
		 */
		setOrderMaterialObj: function () {
			var obj = [{
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlEmerg"),
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "None",
				percentage: 0
			}, {
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlMA"),
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "Error",
				percentage: 0
			}, {
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlAlto"),
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "Warning",
				percentage: 0
			}, {
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlMedio"),
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "Information",
				percentage: 0
			}, {
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlBaixo"),
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "Success",
				percentage: 0
			}];

			this.getView().getModel().setProperty("/orderMaterialObj", obj);
		},

		/*
		 * Initialize the order date model with the title, quantity, color and percentage.
		 */
		setOrderDateObj: function () {
			var obj = [{
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlSD"),
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "None",
				percentage: 0
			}, {
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlVenc"),
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "Error",
				percentage: 0
			}, {
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlAteDias"),
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "Warning",
				percentage: 0
			}, {
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlAposDias"),
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "Success",
				percentage: 0
			}];

			this.getView().getModel().setProperty("/orderDateObj", obj);
		},

		/*
		 * Call the methods that count the quantity of notes and orders.
		 * Set the cards as busy and hide some informations in the screen until all the data is loaded from the backend.
		 */
		// Início - Ricardo Ferreira (C0622403) - 15/07/2022 - Seleção do combobox mantida apos navegação
		loadCards: function (onButtonPress) {
			//loadCards: function () {
			// Fim - Ricardo Ferreira (C0622403) - 15/07/2022 - Seleção do combobox mantida apos navegação

			this.getView().byId("orderInfo").setVisible(false);
			this.getView().byId("orderExpiredInfo").setVisible(false);
			this.getView().byId("deliveryS1Info").setVisible(false);
			this.getView().byId("deliveryS2Info").setVisible(false);
			this.getView().byId("stockS1Info").setVisible(false);
			this.getView().byId("stockS2Info").setVisible(false);
			this.getView().byId("orderMaintenanceCardChart").setBusy(true);
			/* Raphael Barros - Inicio 31.08.2020 - Ajustar posicionamento dos cards (TASK 99424) */
			this.getView().byId("orderMaintenanceTile").setBusy(true);
			this.getView().byId("warehouseDeliveryTile").setBusy(true);
			this.getView().byId("insufficientStock").setBusy(true);
			/* Ricardo Ferreira- Inicio 23.12.2021 - Indicador AGAZ no dashboard Aprovisionador*/
			//			this.getView().byId("orderGRNInfo").setVisible(false);
			this.getView().byId("orderAGAZInfo").setVisible(false);
			this.getView().byId("orderGRNAGMT").setVisible(false);
			this.getView().byId("orderGRNAGAR").setVisible(false);
			/* Ricardo Ferreira- Fim 23.12.2021 - Indicador AGAZ no dashboard Aprovisionador*/
			this.getView().byId("orderAGMTInfo").setVisible(false);
			this.getView().byId("orderExpiredGRNInfo").setVisible(false);
			/* Raphael Barros - Fim 31.08.2020 - Ajustar posicionamento dos cards (TASK 99424) */
			this.getView().byId("orderMaintenanceCardWithoutMaterial").setBusy(true);
			this.getView().byId("orderMaintenanceCardExpireDate").setBusy(true);
			this.getView().byId("workshopInfo").setVisible(false);
			this.getView().byId("serviceInfo").setVisible(false);
			this.getView().byId("engineeringInfo").setVisible(false);

			this.getView().byId("materialInfo").setVisible(false);
			this.getView().byId("demoGrid").setVisible(true);
			// Início - Marcell Abreu (C0615452) - 07/07/2020 - Bloqueio tela de parâmetros ao pesquisar
			this.getView().byId("filterBar").setBusy(true);
			// Fim - Marcell Abreu (C0615452) - 07/07/2020 - Bloqueio tela de parâmetros ao pesquisar
			var filterModel = this._getModelFilter(),
				centerList = filterModel.getProperty("/CenterPlanningGroup");
			// Início - Raphael Barros (C0615451) - 13/07/2020 - Nova recuperação dos contadores do dashboard
			var comboCenterList = centerList.slice();
			comboCenterList.unshift({
				// Início - Gabriel Aquino - (C0621885) - Apontamento de texto i18n.
				"text": this.getView().getModel("i18n").getResourceBundle().getText("txtAll"),
				// Início - Gabriel Aquino - (C0621885) - Apontamento de texto i18n.
				"key": "TODOS"
			});

			filterModel.setProperty("/CenterPlanningGroupVisaoDataVencimento", comboCenterList); // Popula o combobox do Centro de Planejamento do card GroupVisaoDataVencimento

			var comboBox = this.getView().byId("CenterPlanningGroupVisaoDataVencimento");
			var comboBoxList = this.getView().byId("CenterPlanningGroupVisaoDataVencimentoList");
			// Início - Ricardo Ferreira (C0622403) - 15/07/2022 - Seleção do combobox mantida apos navegação
			//comboBox.setSelectedKey(comboCenterList[0].key); // Seleciona o primeiro centro da lista de Centro de Planejamento do card
			//comboBoxList.setSelectedKey(comboCenterList[0].key); // Seleciona o primeiro centro da lista de Centro de Planejamento do card

			// Início - Marcell Abreu (C0615452) - 06/07/2020 - Inclusão de filtros no gráfico  
			var comboBoxChart = this.getView().byId("CenterPlanningGroupOrderMaintenanceCardChart");
			//comboBoxChart.setSelectedKey(comboCenterList[0].key); // Seleciona o primeiro centro
			// Fim - Raphael Barros (C0615451) - 13/07/2020 - Nova recuperação dos contadores do dashboard
			// Fim - Marcell Abreu (C0615452) - 06/07/2020 - Inclusão de filtros no gráfico  
			if (comboBox.getSelectedKey() === "" || onButtonPress) {
				comboBox.setSelectedKey(comboCenterList[0].key); // Seleciona o primeiro centro do card de progresso
			}
			if (comboBoxList.getSelectedKey() === "" || onButtonPress) {
				comboBoxList.setSelectedKey(comboCenterList[0].key); // Seleciona o primeiro centro do card da lista
			}
			if (comboBoxChart.getSelectedKey() === "" || onButtonPress) {
				comboBoxChart.setSelectedKey(comboCenterList[0].key); // Seleciona o primeiro centro do Card Chart	
			}
			// Fim - Ricardo Ferreira (C0622403) - 15/07/2022 - Seleção do combobox mantida apos navegação

			// Início - Raphael Barros (C0615451) - 09/07/2020 - Nova recuperação dos contadores do dashboard
			this.loadCounts();

			/* -- Trecho abaixo será comentado e substituido pelo loadCounts() -- 
			
					this.orderMaintenanceCount();
					this.diligenceCount();
					// Início - Raphael Barros (C0615451) - 09/07/2020 - Nova recuperação dos contadores do dashboard
					// Início - Marcell Abreu (C0615452) - 02/07/2020 - Alteração do Status para filtro de ordens
					//this.orderMaintenanceABERAGMTCount(); //Card: Ordens de manutenção (ABER AGMT)
					  //this.orderMaintenanceABERAGARCount(); //Card: Ordens de manutenção (ABER AGAR) -- função comentada
					// Fim - Marcell Abreu (C0615452) - 02/07/2020 - Alteração do Status para filtro de ordens
					// Fim - Raphael Barros (C0615451) - 09/07/2020 - Nova recuperação dos contadores do dashboard
					this.orderMaintenanceS1Delivery();
					this.orderMaintenanceS2Delivery();
					this.orderMaintenanceS1Stock();
					this.orderMaintenanceS2Stock();
					this.orderMaintenanceWaitingWorkshop();
					this.orderMaintenanceWaitingExternServices();
					this.orderMaintenanceWaitingEngineering();
					this.orderMaintenanceWaitingAllMaterials();
					this.orderMaintenanceChartRiskAGMT(); // Card Gráfico: Ordens de manutenção (Visão por Risco da Caretira - AGMT)
					this.orderMaintenanceProgressBarDueDate(); // Card Barras de Progresso: Ordens com por Data de Vencimento
					this.orderMaintenanceExpireDateRegisters(); // Card Lista: Ordens por Data de Vencimento 
					this.OrderMaintenanceWithoutMaterialProgressBar(); // Card Barras de Progresso: Ordens sem material - AGTM LIB
					this.orderMaintenanceAfterExpired(); //Card: Ordens de manutenção (Com chegada de materiais após vencimento) */
			// Fim - Raphael Barros (C0615451) - 09/07/2020 - Nova recuperação dos contadores do dashboard
		},

		/*
		 * Reload the cards when the start button is pressed in the filter bar.
		 */
		// Início - Ricardo Ferreira (C0622403) - 15/07/2022 - Seleção do combobox mantida apos navegação
		onSearch: function (oEvent) {
			var input = this.getView().byId("CenterPlanningGroup"),
				objFilter = this.getObjFilters();

			//Início - Gabriel Aquino - C0621885 - 26/09/2022 - Definindo valores default nos cards com status usuario.
			//this.setDefaultUserStatus();
			//Fim - Gabriel Aquino - C0621885 - 26/09/2022 - Definindo valores default nos cards com status usuario.

			if (objFilter.CenterPlanningGroup.length > 0) {
				if (input) {
					input.setValueState(sap.ui.core.ValueState.None);
				}
				var onButtonPress = oEvent !== undefined ? true : false;
				this.loadCards(onButtonPress);
				// Fim - Ricardo Ferreira (C0622403) - 15/07/2022 - Seleção do combobox mantida apos navegação
			} else {
				if (input) {
					input.setValueState(sap.ui.core.ValueState.Error);
				}
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgPreCntPlan"));
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
			}
		},

		orderMaintenanceCount: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters();

			var path = "/OrdemManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					jModel.setProperty("/orderMaintenanceCount", odata);
				}.bind(this)
			});
		},

		diligenceCount: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters(true); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

			var promiseRequisition = this.buildCountPromise("RequisicaoSet", oDataFilters);
			var promiseReserve = this.buildCountPromise("ReservaSet", oDataFilters);

			Promise.all([promiseReserve, promiseRequisition]).then(function (arrayObjct) {
				jModel.setProperty("/diligenceReserveCount", arrayObjct[0]); // Antes de somar os dois valores, preenche a contagem só da Reserva.

				var result = arrayObjct.reduce(function (acumulador, valorAtual, index, array) {
					return acumulador + valorAtual;
				});
				jModel.setProperty("/diligenceCount", result);
			}.bind(this));
		},

		/*
		 * Count the number of registers in OrdemManutencaoSet where status is AGMT-AGSI.
		 */
		orderMaintenanceWaitingWorkshop: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters();

			// Início - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
			//oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "AGSI"));
			oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "AGOF"));
			// Fim - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.

			var tile = this.getView().byId("workshopTile");
			var info = this.getView().byId("workshopInfo");

			var path = "/OrdemManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					// Início - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
					//jModel.setProperty("/orderMaintenanceWaitingWorkshop", odata);
					jModel.setProperty("/orderMaintenanceAGOF", odata);
					// Fim - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
					tile.setBusy(false);
					info.setVisible(true);
				}
			});
		},

		/*
		 * Count the number of registers in OrdemManutencaoSet where status is AGMT-AGSE.
		 */
		orderMaintenanceWaitingExternServices: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters();

			oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "AGSE"));

			var tile = this.getView().byId("serviceTile");
			var info = this.getView().byId("serviceInfo");

			var path = "/OrdemManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					jModel.setProperty("/orderMaintenanceWaitingExternServices", odata);
					tile.setBusy(false);
					info.setVisible(true);
				}
			});
		},

		/*
		 * Count the number of registers in OrdemManutencaoSet where status is AGMT-AGEN.
		 */
		orderMaintenanceWaitingEngineering: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters();

			oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "AGEN"));

			var tile = this.getView().byId("engineeringTile");
			var info = this.getView().byId("engineeringInfo");

			var path = "/OrdemManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					jModel.setProperty("/orderMaintenanceWaitingEngineering", odata);
					tile.setBusy(false);
					info.setVisible(true);
				}
			});
		},

		/*
		 * Count the number of registers in OrdemManutencaoSet.
		 */
		orderMaintenanceWaitingAllMaterials: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters();

			oDataFilters.push(new Filter("Percentual", FilterOperator.GE, "1"));
			oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "AGMT"));

			//var tile = this.getView().byId("materialTile");
			var info = this.getView().byId("materialInfo");

			var path = "/OrdemManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					jModel.setProperty("/orderMaintenanceWaitingAllMaterials", odata);
					//tile.setBusy(false);
					info.setVisible(true);
				}
			});
		},

		//////INICIO/////// Card Gráfico Pizza: Visão por risco da carteira - AGMT /////////////

		orderMaintenanceChartRiskAGMT: function (arrayFilterUserStatusObj) {
			// Início - Marcell Abreu (C0615452) - 06/07/2020 - Inclusão de filtros no gráfico 
			/*		
			var promiseLow = this.buildPromiseOrderMaintenanceChartRiskAGMT("Baixo", "Baixo");
			var promiseMedium = this.buildPromiseOrderMaintenanceChartRiskAGMT("Medio", "Médio");
			var promiseHigh = this.buildPromiseOrderMaintenanceChartRiskAGMT("Alto", "Alto");
			var promiseVeryHigh = this.buildPromiseOrderMaintenanceChartRiskAGMT("Muito Alto", "Muito Alto");
			var promiseEmerg = this.buildPromiseOrderMaintenanceChartRiskAGMT("Emergencial", "Emerg.");
			var promiseNull = this.buildPromiseOrderMaintenanceChartRiskAGMT(null, "S/classificação");

			this.orderMaintenanceChartRiskAGMTCount();
			*/

			var oModel = this._getModelFilter(),
				comboBoxSelectedKey = oModel.getProperty("/CenterPlanningGroupComboBoxselectedKey");

			var promiseLow = this.buildPromiseOrderMaintenanceChartRiskAGMT("Baixo", "Baixo", comboBoxSelectedKey, arrayFilterUserStatusObj);
			var promiseMedium = this.buildPromiseOrderMaintenanceChartRiskAGMT("Medio", "Médio", comboBoxSelectedKey, arrayFilterUserStatusObj);
			var promiseHigh = this.buildPromiseOrderMaintenanceChartRiskAGMT("Alto", "Alto", comboBoxSelectedKey, arrayFilterUserStatusObj);
			var promiseVeryHigh = this.buildPromiseOrderMaintenanceChartRiskAGMT("Muito Alto", "Muito Alto", comboBoxSelectedKey,
				arrayFilterUserStatusObj);
			var promiseEmerg = this.buildPromiseOrderMaintenanceChartRiskAGMT("Emergencial", "Emerg.", comboBoxSelectedKey,
				arrayFilterUserStatusObj);
			var promiseNull = this.buildPromiseOrderMaintenanceChartRiskAGMT(null, "S/classificação", comboBoxSelectedKey,
				arrayFilterUserStatusObj);

			this.orderMaintenanceChartRiskAGMTCount(comboBoxSelectedKey, arrayFilterUserStatusObj);
			// Fim - Marcell Abreu (C0615452) - 06/07/2020 - Inclusão de filtros no gráfico 

			Promise.all([promiseLow, promiseMedium, promiseHigh, promiseVeryHigh, promiseEmerg, promiseNull]).then(function (arrayObjct) {
				this.getView().getModel().setProperty("/orderChartObj", arrayObjct);
				this.getView().byId("orderMaintenanceCardChart").setBusy(false);
			}.bind(this));
		},

		buildPromiseOrderMaintenanceChartRiskAGMT: function (statusRisco, textoRisco, centro, arrayFilterUserStatusObj) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getCockpitModel(),
					// Início - Marcell Abreu (C0615452) - 06/07/2020 - Inclusão de filtros no gráfico 
					//	oDataFilters = this.getFilters();
					oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro);

				if (arrayFilterUserStatusObj && arrayFilterUserStatusObj.length > 0) {
					oDataFilters = oDataFilters.concat(arrayFilterUserStatusObj);
				}
				// Fim - Marcell Abreu (C0615452) - 06/07/2020 - Inclusão de filtros no gráfico 

				// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA
				var statusRiscoId;
				switch (statusRisco) {
				case this.getView().getModel("i18n").getResourceBundle().getText("statusBaixo"):
					statusRiscoId = 1;
					break;
				case this.getView().getModel("i18n").getResourceBundle().getText("statusMedio"):
					statusRiscoId = 2;
					break;
				case this.getView().getModel("i18n").getResourceBundle().getText("statusAlto"):
					statusRiscoId = 3;
					break;
				case this.getView().getModel("i18n").getResourceBundle().getText("statusMAlto"):
					statusRiscoId = 4;
					break;
				case this.getView().getModel("i18n").getResourceBundle().getText("statusEmerg"):
					statusRiscoId = 5;
					break;
				case this.getView().getModel("i18n").getResourceBundle().getText("statusGRN"):
					statusRiscoId = 6;
					break;
				}
				oDataFilters.push(new Filter("RiscoCMA", FilterOperator.EQ, statusRiscoId));
				// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA
				oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "AGMT"));

				var path = "/OrdemManutencaoSet/$count";
				oModel.read(path, {
					filters: oDataFilters,
					success: function (odata, response) {
						if (odata !== "0") {
							resolved({
								Status: textoRisco,
								Quantity: parseInt(odata, 0)
							});
						} else {
							resolved({
								Status: textoRisco,
								Quantity: null
							});
						}
					}.bind(this),
					error: function () {
						rejected({
							Status: textoRisco,
							Quantity: null
						});
					}
				});
			}.bind(this));
		},

		orderMaintenanceChartRiskAGMTCount: function (centro, arrayFilterUserStatusObj) {
			var oModel = this.getCockpitModel(),
				// Início - Marcell Abreu (C0615452) - 06/07/2020 - Inclusão de filtros no gráfico 
				//	oDataFilters = this.getFilters();
				oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro);

			if (arrayFilterUserStatusObj && arrayFilterUserStatusObj.length > 0) {
				oDataFilters = arrayFilterUserStatusObj.concat(oDataFilters);
			}
			//oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "AGMT"));
			// Fim - Marcell Abreu (C0615452) - 06/07/2020 - Inclusão de filtros no gráfico 

			var path = "/OrdemManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					this.getView().getModel().setProperty("/orderMaintenanceChartRiskAGMTCount", odata);
				}.bind(this),
				error: function (e) {
					this.getView().getModel().setProperty("/orderMaintenanceChartRiskAGMTCount", 0);
				}.bind(this)
			});
		},
		// Início - Marcell Abreu (C0615452) - 06/07/2020 - Inclusão de filtros no gráfico 
		onPressButtonOrderOrderMaintenanceCardChart: function () {
			var oModel = this._getModelFilter(),
				userStatus = oModel.getProperty("/UserStatusChart"),
				arrayFilterObj;

			if (userStatus && userStatus.length > 0) {
				//Início - Gabriel Aquino - C0621885 - 27/09/2022 - Buscando pela Key e não subKey.
				//userStatus = this.getSubKeyFromObjFilters(userStatus);
				userStatus = this.getKeyFromObjFilters(userStatus);
				//Fim - Gabriel Aquino - C0621885 - 27/09/2022 - Buscando pela Key e não subKey.

				arrayFilterObj = this.createArrayObjFilters(userStatus, "TxtStatusUsuario", true);
			}
			// Início - Raphael Barros (C0615451) - 09/07/2020 - Nova recuperação dos contadores do dashboard
			//this.orderMaintenanceChartRiskAGMT(arrayFilterObj);
			var oModelCockpit = this.getCockpitModel();
			var centro = oModel.getProperty("/CenterPlanningGroupComboBoxselectedKey");
			// Início - Raphael Barros (C0615451) - 13/07/2020 - Nova recuperação dos contadores do dashboard
			//var oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro, true);
			var oDataFilters;
			if (centro === "TODOS") {
				// Início - Raphael Barros (C0615451) - 16/09/2020 - Correção no filtro da busca - Retirada do parâmetro ABER
				oDataFilters = this.getFilters(true);
				// Fim - Raphael Barros (C0615451) - 16/09/2020 - Correção no filtro da busca - Retirada do parâmetro ABER
			} else {
				oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro, true);
			}
			// Fim - Raphael Barros (C0615451) - 13/07/2020 - Nova recuperação dos contadores do dashboard
			var select =
				//	"Mandante,QTDOrdem,QTDOrdemRiscoBaixo,QTDOrdemRiscoMedio,QTDOrdemRiscoAlto,QTDOrdemRiscoMuitoAlto,QTDOrdemRiscoEmergencial,QTDOrdemRiscoSemClassif";
				"Mandante,QTDOrdem,QTDOrdemRiscoBaixo,QTDOrdemRiscoMedio,QTDOrdemRiscoAlto,QTDOrdemRiscoMuitoAlto,QTDOrdemRiscoEmergencial,QTDOrdemRiscoGRN,QTDOrdemRiscoSemClassif";
			var context = this;

			context.getView().byId("orderMaintenanceCardChart").setBusy(true);
			oModelCockpit.setProperty("/orderMaintenanceChartRiskAGMTCount", 0);

			if (arrayFilterObj && arrayFilterObj.length > 0) {
				oDataFilters = oDataFilters.concat(arrayFilterObj);
			}

			//Inicio - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços
			var serviceLanguage = this.getLanguageServices();
			oDataFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			//Fim - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços

			//Obtenção de dados de Ordens
			oModelCockpit.read("/DashAprovOrdemSet", {
				filters: oDataFilters,
				urlParameters: {
					"$select": select
				},
				success: function (odata, response) {
					var map = odata.results[0];
					if (map) {
						context.setChartData(map.QTDOrdem, map.QTDOrdemRiscoBaixo, map.QTDOrdemRiscoMedio, map.QTDOrdemRiscoAlto, map.QTDOrdemRiscoMuitoAlto,
							map.QTDOrdemRiscoEmergencial,
							map.QTDOrdemRiscoGRN, // Marcell Abreu (C0615452) - 07/08/2020 - Inclusão Campo GRN  (Task 93142)		
							map.QTDOrdemRiscoSemClassif);

					} else {
						context.setChartData(0, 0, 0, 0, 0, 0, 0);

					}
				},
				error: function (response) {
					MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("errorMsgOrderData")); //"Não foi possível obter dados de Ordens
				}
			});
			// Fim - Raphael Barros (C0615451) - 09/07/2020 - Nova recuperação dos contadores do dashboard 
		},
		// Fim - Marcell Abreu (C0615452) - 06/07/2020 - Inclusão de filtros no gráfico 
		//////FIM/////// Card Gráfico Pizza: Visão por risco da carteira - AGMT /////////////

		//////INICIO/////// Card Barras de Progresso: LIB AGMT - Sem material /////////////
		/*
		 * Call the progressbar functions.
		 */
		OrderMaintenanceWithoutMaterialProgressBar: function () {
			var promiseOrdersCountProgressBar = this.promiseOrdersCountProgressBar();

			promiseOrdersCountProgressBar.then(function (ordersCount) {
				this.getView().getModel().setProperty("/orderMaintenanceCardWithoutMaterialProgressBarCount", ordersCount);

				var promiseLow = this.promiseOrderMaintenanceWithoutMaterialProgressBar(ordersCount, "Baixo", "Success"),
					promiseMedium = this.promiseOrderMaintenanceWithoutMaterialProgressBar(ordersCount, "Médio", "Warning"),
					promiseHigh = this.promiseOrderMaintenanceWithoutMaterialProgressBar(ordersCount, "Alto", "Information"),
					promiseVeryHigh = this.promiseOrderMaintenanceWithoutMaterialProgressBar(ordersCount, "Muito Alto", "Error"),
					promiseEmerg = this.promiseOrderMaintenanceWithoutMaterialProgressBar(ordersCount, "Emergencial", "None");

				Promise.all([promiseEmerg, promiseVeryHigh, promiseHigh, promiseMedium, promiseLow]).then(function (arrayObjct) {
					this.getView().getModel().setProperty("/orderMaterialObj", arrayObjct);
					this.getView().byId("orderMaintenanceCardWithoutMaterial").setBusy(false);
				}.bind(this));
			}.bind(this));
		},

		promiseOrderMaintenanceWithoutMaterialProgressBar: function (ordersCount, txtRisk, state) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getCockpitModel(),
					oDataFilters = this.getFilters(true);

				oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "AGMT"));
				oDataFilters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, "LIB"));
				oDataFilters.push(new Filter("EntrMateriais", FilterOperator.EQ, 0));
				oDataFilters.push(new Filter("RiscoCMA", FilterOperator.EQ, txtRisk));

				var path = "/OrdemManutencaoSet/$count";
				oModel.read(path, {
					filters: oDataFilters,
					success: function (odata, response) {
						var percentage = 0;

						if (odata >= 0 && ordersCount > 0) {
							percentage = (odata / ordersCount * 100);
						}

						resolved({
							title: txtRisk,
							quantity: odata,
							color: state,
							percentage: percentage.toFixed(2)
						});
					},
					error: function () {
						rejected({
							title: "",
							quantity: 0,
							color: "None",
							percentage: 0
						});
					}
				});
			}.bind(this));
		},

		promiseOrdersCountProgressBar: function () {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getCockpitModel(),
					oDataFilters = this.getFilters(true);

				oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "AGMT"));
				oDataFilters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, "LIB"));
				oDataFilters.push(new Filter("EntrMateriais", FilterOperator.EQ, 0));

				var path = "/OrdemManutencaoSet/$count";
				oModel.read(path, {
					filters: oDataFilters,
					success: function (odata, response) {
						resolved(odata);
					},
					error: function () {
						rejected(0);
					}
				});
			}.bind(this));
		},

		//////FIM/////// Card Barras de Progresso: LIB AGMT - Sem material /////////////

		//////INICIO///////  Card Barras de Progresso: Visão por data de vencimento ////////////

		getSLACenter: function (Centro) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getCockpitModel();

				var oDataFilters = [new Filter("IWERK", FilterOperator.EQ, Centro)];

				var path = "/FiltroSlaSet";
				oModel.read(path, {
					filters: oDataFilters,
					success: function (odata, response) {
						// Início - Marcell Abreu (C0615452) - 06/07/2020 - Tratamento para evitar erro na referência 
						if (odata.results[0]) {
							resolved(odata.results[0].SLAORDER);
						} else {
							resolved(null);
						}
						// Fim - Marcell Abreu (C0615452) - 06/07/2020 -  Tratamento para evitar erro na referência  
					}.bind(this),
					error: function () {
						// Início - Marcell Abreu (C0615452) - 06/07/2020 - Tratamento para evitar erro na referência 
						//rejected("");
						resolved(null);
						// Fim - Marcell Abreu (C0615452) - 06/07/2020 -  Tratamento para evitar erro na referência  
					}
				});
			}.bind(this));
		},

		orderMaintenanceProgressBarDueDate: function (arrayFilterUserStatusObj) {
			this.getView().byId("orderMaintenanceCardExpireDate").setBusy(true);

			var comboBox = this.getView().byId("CenterPlanningGroupVisaoDataVencimento"),
				comboBoxSelectedKey = comboBox.getSelectedKey();

			var slaPromise = this.getSLACenter(comboBoxSelectedKey);

			if (slaPromise) {
				slaPromise.then(function (param) {
					if (param) {
						this.setDateTitleOrderProgressBar(param);
						this.orderProgressBar(param, comboBoxSelectedKey, arrayFilterUserStatusObj);
						this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setVisible(false);
					} else {
						// Início - Marcell Abreu (C0615452) - 06/07/2020 - Limpeza do contador 
						this.getView().getModel().setProperty("/orderMaintenanceCountCardExpireDate", 0);
						// Fim - Marcell Abreu (C0615452) - 06/07/2020 - Limpeza do contador
						this.getView().getModel().setProperty("/orderDateObj", []);
						this.getView().byId("orderMaintenanceCardExpireDate").setBusy(false);
						// Início - Marcell Abreu (C0615452) - 07/07/2020 - Bloqueio tela de parâmetros ao pesquisar
						this.getView().byId("filterBar").setBusy(false);
						// Fim - Marcell Abreu (C0615452) - 07/07/2020 - Bloqueio tela de parâmetros ao pesquisar
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setText((this.getView().getModel("i18n").getResourceBundle()
							.getText("setTxtNoSLA")));
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setType("Warning");
						this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setVisible(true);
					}
				}.bind(this), function (param) {
					/*this.getView().getModel().setProperty("/orderDateObj", []);
					this.getView().byId("orderMaintenanceCardExpireDate").setBusy(false);
					this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setText("Um erro aconteceu. Por favor, tente novamente.");
					this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setType("Error");
					this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setVisible(true);*/
				});
			}
		},

		setDateTitleOrderProgressBar: function (sla) {
			var jModel = this.getView().getModel(),
				UntilDate = "Até " + sla + " dias",
				AfterDate = "Após " + sla + " dias";

			jModel.setProperty("/orderDateObj/2/title", UntilDate);
			jModel.setProperty("/orderDateObj/3/title", AfterDate);
		},

		orderProgressBar: function (sla, centro, arrayFilterUserStatusObj) {
			var filterWithoutDate = this.getProgressBarFilterWithoutDate(sla, centro),
				filterExpired = this.getProgressBarFilterExpired(sla, centro),
				filterUntil = this.getProgressBarFilterUntil(sla, centro),
				filterAfter = this.getProgressBarFilterAfter(sla, centro);

			if (arrayFilterUserStatusObj && arrayFilterUserStatusObj.length > 0) { //Adiciona os filtros de Status de Usuário caso o usuário tenha selecionado algum
				filterWithoutDate = filterWithoutDate.concat(arrayFilterUserStatusObj);
				filterExpired = filterExpired.concat(arrayFilterUserStatusObj);
				filterUntil = filterUntil.concat(arrayFilterUserStatusObj);
				filterAfter = filterAfter.concat(arrayFilterUserStatusObj);
			}

			var promiseOrdersCount = this.promiseOrdersCount(centro, arrayFilterUserStatusObj);

			promiseOrdersCount.then(function (ordersCount) {
				this.getView().getModel().setProperty("/orderMaintenanceCountCardExpireDate", ordersCount);
				var promiseWithoutDate = this.orderMaintenanceProgressBar(filterWithoutDate, sla, ordersCount, "Sem Data", "None"),
					promiseExpired = this.orderMaintenanceProgressBar(filterExpired, sla, ordersCount, "Vencidos", "Error"),
					promiseUntil = this.orderMaintenanceProgressBar(filterUntil, sla, ordersCount, "Até " + sla + " dias", "Warning"), //Less or equal
					promiseAfter = this.orderMaintenanceProgressBar(filterAfter, sla, ordersCount, "Após " + sla + " dias", "Success"); //Greater than

				Promise.all([promiseWithoutDate, promiseExpired, promiseUntil, promiseAfter]).then(function (arrayObjct) {
					this.getView().getModel().setProperty("/orderDateObj", arrayObjct);
					this.getView().byId("orderMaintenanceCardExpireDate").setBusy(false);
					// Início - Marcell Abreu (C0615452) - 07/07/2020 - Bloqueio tela de parâmetros ao pesquisar
					this.getView().byId("filterBar").setBusy(false);
					// Fim - Marcell Abreu (C0615452) - 07/07/2020 - Bloqueio tela de parâmetros ao pesquisar
				}.bind(this));
			}.bind(this));
		},

		promiseOrdersCount: function (centro, arrayFilterUserStatusObj) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getCockpitModel(),
					oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro);

				if (arrayFilterUserStatusObj && arrayFilterUserStatusObj.length > 0) {
					oDataFilters = arrayFilterUserStatusObj.concat(oDataFilters);
				}

				var path = "/OrdemManutencaoSet/$count";
				oModel.read(path, {
					filters: oDataFilters,
					success: function (odata, response) {
						resolved(odata);
					},
					error: function () {
						rejected(0);
					}
				});
			}.bind(this));
		},

		getProgressBarFilterWithoutDate: function (sla, centro) {
			var oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro);

			oDataFilters.push(new Filter("DiaRestante", FilterOperator.EQ, null));

			return oDataFilters;
		},

		getProgressBarFilterExpired: function (sla, centro) {
			var oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro);

			oDataFilters.push(new Filter("DiaRestante", FilterOperator.LT, 0));

			return oDataFilters;
		},

		getProgressBarFilterUntil: function (sla, centro) {
			var oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro);

			oDataFilters.push(new Filter("DiaRestante", FilterOperator.BT, 0, sla));

			return oDataFilters;
		},

		getProgressBarFilterAfter: function (sla, centro) {
			var oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro);

			oDataFilters.push(new Filter("DiaRestante", FilterOperator.GT, sla));

			return oDataFilters;
		},

		orderMaintenanceProgressBar: function (oDataFilters, sla, ordersCount, title, color) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getCockpitModel();

				var path = "/OrdemManutencaoSet/$count";
				oModel.read(path, {
					filters: oDataFilters,
					success: function (odata, response) {
						var percentage = 0;

						if (odata >= 0 && ordersCount > 0) {
							percentage = (odata / ordersCount * 100);
						}

						resolved({
							title: title,
							quantity: odata,
							color: color,
							percentage: percentage.toFixed(2),
							sla: sla
						});
					}.bind(this),
					error: function () {
						rejected({
							// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
							title: this.getView().getModel("i18n").getResourceBundle().getText("ttlError"),
							// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
							quantity: 0,
							color: "Error",
							percentage: 0,
							sla: 0
						});
					}
				});
			}.bind(this));
		},

		onPressButtonOrderProgressBar: function () {
			var oModel = this._getModelFilter(),
				userStatus = oModel.getProperty("/UserStatus"),
				arrayFilterObj;

			if (userStatus && userStatus.length > 0) {
				//Início - Gabriel Aquino - C0621885 - 27/09/2022 - Buscando pela Key e não subKey.
				//userStatus = this.getSubKeyFromObjFilters(userStatus);
				userStatus = this.getKeyFromObjFilters(userStatus);
				//Fim - Gabriel Aquino - C0621885 - 27/09/2022 - Buscando pela Key e não subKey.

				arrayFilterObj = this.createArrayObjFilters(userStatus, "TxtStatusUsuario", true);
			}

			// Início - Raphael Barros (C0615451) - 09/07/2020 - Nova recuperação dos contadores do dashboard

			//this.orderMaintenanceProgressBarDueDate(arrayFilterObj);
			
			var oModelCockpit = this.getCockpitModel();
			var comboBox = this.getView().byId("CenterPlanningGroupVisaoDataVencimento");
			var comboBoxSelectedKey = comboBox.getSelectedKey();
			var oDataFilters;
			if (comboBoxSelectedKey === "TODOS") {
				oDataFilters = this.getFilters(true);
				this.SLAOrdem = 21; //Ajustes relacionados ao Incidente INC02823472
			} else {
				oDataFilters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey, true);
				this.SLAOrdem = 21; //Ajustes relacionados ao Incidente INC02823472
			}
			
			var select = "Mandante, QTDOrdem, QTDOrdemSemData, QTDOrdemVencida, QTDOrdemAteSLA, QTDOrdemAposSLA";
			var context = this;

			context.getView().byId("orderMaintenanceCardExpireDate").setBusy(true);
			//oModelCockpit.setProperty("/orderMaintenanceChartRiskAGMTCount", 0);

			if (arrayFilterObj && arrayFilterObj.length > 0) {
				oDataFilters = oDataFilters.concat(arrayFilterObj);
			}

			//Inicio - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços
			var serviceLanguage = this.getLanguageServices();
			oDataFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			//Fim - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços

			//Obtenção de dados de Ordens
			oModelCockpit.read("/DashAprovOrdemSet", {
				filters: oDataFilters,
				urlParameters: {
					"$select": select
				},
				success: function (odata, response) {
					var map = odata.results[0];
					if (map) {
						//Início - Gabriel Aquino - C0621885 - Ajustes relacionados ao Incidente INC02823472
						context.setProgressBarDueDate(context.SLAOrdem, map.QTDOrdem, map.QTDOrdemSemData, map.QTDOrdemVencida, map.QTDOrdemAteSLA, map.QTDOrdemAposSLA);
						//Fim - Gabriel Aquino - C0621885 - Ajustes relacionados ao Incidente INC02823472
						//oModelCockpit.setProperty("/orderMaintenanceChartRiskAGMTCount", map.QTDOrdem);
					} else {
						context.setProgressBarDueDate(0, 0, 0, 0, 0, 0);
					}
				},
				error: function (response) {
					MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("errorMsgOrderData")); //"Não foi possível obter dados de Ordens
				}
			});
			// Fim - Raphael Barros (C0615451) - 09/07/2020 - Nova recuperação dos contadores do dashboard 
		},

		//////FIM/////// Card Barras de Progresso: Visão por data de vencimento /////////////

		//////INICIO/////// Card Lista: Visão por data de vencimento /////////////
		/*
		 * Catch all the registers in OrdemManutencaoSet.
		 */
		orderMaintenanceExpireDateRegisters: function () {
			var filterModel = this._getModelFilter(),
				UserStatusList = filterModel.getProperty("/UserStatusList"),
				comboBoxList = this.getView().byId("CenterPlanningGroupVisaoDataVencimentoList"),
				centro = comboBoxList.getSelectedKey(),
				arrayFilterObj = [];

			if (centro && centro.length > 0) {
				// Início - Raphael Barros (C0615451) - 13/07/2020 - Nova recuperação dos contadores do dashboard
				if (centro === "TODOS") {
					arrayFilterObj = this.getFilters(true);
				} else {
					arrayFilterObj = this.getFiltersReplacingCenterPlanningGroup(centro, true);
				}
				//arrayFilterObj = this.getFiltersReplacingCenterPlanningGroup(centro);
				// Fim - Raphael Barros (C0615451) - 13/07/2020 - Nova recuperação dos contadores do dashboard

			}

			if (UserStatusList && UserStatusList.length > 0) {
				//Início - Gabriel Aquino - C0621885 - 27/09/2022 - Buscando pela Key e não subKey.
				//UserStatusList = this.getSubKeyFromObjFilters(UserStatusList);
				UserStatusList = this.getKeyFromObjFilters(UserStatusList);
				//Fim - Gabriel Aquino - C0621885 - 27/09/2022 - Buscando pela Key e não subKey.

				var arrayFilterObjUserStatus = this.createArrayObjFilters(UserStatusList, "TxtStatusUsuario", true);

				arrayFilterObj = arrayFilterObj.concat(arrayFilterObjUserStatus);
			}

			var comboBox = this.getView().byId("listOrderMaintenanceCardExpireDateRegisters");

			var oSorter = new Sorter({
				path: "DataVencimento",
				// Início - Raphael Barros (C0615451) - 27/07/2020 - Ordenação crescente
				//descending: true
				descending: false
					// Início - Raphael Barros (C0615451) - 27/07/2020 - Ordenação crescente
			});

			//Inicio - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços
			var serviceLanguage = this.getLanguageServices();
			arrayFilterObj.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			//Fim - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços

			comboBox.bindAggregation("items", {
				path: "oModelCockpitOM_BWHANA>/DashOrdemListaSet",
				//path: "oModelCockpitOM_BWHANA>/OrdemManutencaoSet",
				template: this.getView().byId("columnListItemOrderMaintenance"),
				templateShareable: true,
				filters: arrayFilterObj,
				sorter: oSorter,
				length: 20
					// Início - Marcell Abreu (C0615452) - 07/07/2020 - Removida utilização de expand
					/*,
					parameters: {
						expand: "NotifyRef"
					}*/
					// Fim - Marcell Abreu (C0615452) - 07/07/2020 - Removida utilização de expand
			});

			// Início - Raphael Barros (C0615451) - 10/07/2020 - Nova recuperação dos contadores do dashboard
			// Trecho
			//this.promiseOrdersCountList(arrayFilterObj);

			// Fim - Raphael Barros (C0615451) - 10/07/2020 - Nova recuperação dos contadores do dashboard
		},

		promiseOrdersCountList: function (arrayFilterObj) {
			var oModel = this.getCockpitModel();

			var path = "/OrdemManutencaoSet/$count";
			oModel.read(path, {
				filters: arrayFilterObj,
				success: function (odata, response) {
					this.getView().getModel().setProperty("/orderMaintenanceCountCardExpireDateList", odata);
				}.bind(this),
				error: function () {
					this.getView().getModel().setProperty("/orderMaintenanceCountCardExpireDateList", 0);
				}.bind(this)
			});
		},

		//////FIM/////// Card Lista: Visão por data de vencimento /////////////

		orderMaintenanceS1Delivery: function () {
			var jModel = this.getView().getModel();

			var tile = this.getView().byId("deliveryS1Tile");
			var info = this.getView().byId("deliveryS1Info");

			var oDataFilters = this.getFilters(true); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

			oDataFilters.push(new Filter("DiasEntregaArmazem", FilterOperator.LE, 7));

			var promiseS1DeliveryRequisition = this.buildCountPromise("RequisicaoSet", oDataFilters);
			var promiseS1DeliveryReserve = this.buildCountPromise("ReservaSet", oDataFilters);

			Promise.all([promiseS1DeliveryRequisition, promiseS1DeliveryReserve]).then(function (arrayObjct) {
				var result = arrayObjct.reduce(function (acumulador, valorAtual, index, array) {
					return acumulador + valorAtual;
				});
				jModel.setProperty("/orderMaintenanceS1Delivery", result);
				tile.setBusy(false);
				info.setVisible(true);
			}.bind(this));
		},

		orderMaintenanceS2Delivery: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var tile = this.getView().byId("deliveryS2Tile");
			var info = this.getView().byId("deliveryS2Info");

			var oDataFilters = this.getFilters(true); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

			oDataFilters.push(new Filter("DiasEntregaArmazem", FilterOperator.LE, 15));

			var promiseS2DeliveryRequisition = this.buildCountPromise("RequisicaoSet", oDataFilters);
			var promiseS2DeliveryReserve = this.buildCountPromise("ReservaSet", oDataFilters);

			Promise.all([promiseS2DeliveryRequisition, promiseS2DeliveryReserve]).then(function (arrayObjct) {
				var result = arrayObjct.reduce(function (acumulador, valorAtual, index, array) {
					return acumulador + valorAtual;
				});
				jModel.setProperty("/orderMaintenanceS2Delivery", result);
				tile.setBusy(false);
				info.setVisible(true);
			}.bind(this));
		},

		buildCountPromise: function (entity, filter) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getCockpitModel();

				var path = "/" + entity + "/$count";

				oModel.read(path, {
					filters: filter,
					success: function (odata, response) {
						resolved(parseInt(odata));
					},
					error: function () {
						rejected(0);
					}
				});
			}.bind(this));
		},

		orderMaintenanceS1Stock: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters(true); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

			oDataFilters.push(new Filter("S1S2DiasEstInsuficiente", FilterOperator.LE, 7));

			var tile = this.getView().byId("stockS1Tile");
			var info = this.getView().byId("stockS1Info");

			var path = "/ReservaSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					jModel.setProperty("/orderMaintenanceS1Stock", odata);
					tile.setBusy(false);
					info.setVisible(true);
				}
			});
		},

		orderMaintenanceS2Stock: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters(true); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

			oDataFilters.push(new Filter("S1S2DiasEstInsuficiente", FilterOperator.LE, 15));

			var tile = this.getView().byId("stockS2Tile");
			var info = this.getView().byId("stockS2Info");

			var path = "/ReservaSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					jModel.setProperty("/orderMaintenanceS2Stock", odata);
					tile.setBusy(false);
					info.setVisible(true);
				}
			});
		},

		orderMaintenanceABERAGMTCount: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters(true);

			var tile = this.getView().byId("orderTile");
			var info = this.getView().byId("orderInfo");

			// Aplica ao filtro status usuário como novo
			oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "AGMT"));
			oDataFilters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, "ABER"));

			var path = "/OrdemManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					jModel.setProperty("/orderMaintenanceABERAGMTCount", odata);
					tile.setBusy(false);
					info.setVisible(true);
				}.bind(this)
			});
		},
		// Início - Marcell Abreu (C0615452) - 02/07/2020 - Alteração do Status para filtro de ordens
		orderMaintenanceABERAGARCount: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters(true);

			var tile = this.getView().byId("orderTile");
			var info = this.getView().byId("orderInfo");

			// Aplica ao filtro status usuário como novo
			oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "AGAR"));
			oDataFilters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, "ABER"));

			var path = "/OrdemManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					jModel.setProperty("/orderMaintenanceABERAGARCount", odata);
					tile.setBusy(false);
					info.setVisible(true);
				}.bind(this)
			});
		},
		// Fim - Marcell Abreu (C0615452) - 02/07/2020 - Alteração do Status para filtro de ordens		
		orderMaintenanceAfterExpired: function () {
			var jModel = this.getView().getModel();

			var tile = this.getView().byId("orderExpiredTile");
			var info = this.getView().byId("orderExpiredInfo");

			// Aplica ao filtro status usuário como novo
			//	oDataFilters.push(new Filter("DataNecessidade", FilterOperator.EQ, "AGMT"));
			//	oDataFilters.push(new Filter("StatusSistema", FilterOperator.EQ, "ABER"));

			var oDataFilters = this.getFilters(true); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

			oDataFilters.push(new Filter("ChegadaMatAposVencKey", FilterOperator.EQ, 1));

			var promiseAfterExpiredRequisition = this.buildCountPromise("RequisicaoSet", oDataFilters);
			var promiseAfterExpiredReserve = this.buildCountPromise("ReservaSet", oDataFilters);

			Promise.all([promiseAfterExpiredRequisition, promiseAfterExpiredReserve]).then(function (arrayObjct) {
				var result = arrayObjct.reduce(function (acumulador, valorAtual, index, array) {
					return acumulador + valorAtual;
				});
				jModel.setProperty("/orderMaintenanceAfterExpired", result);
				tile.setBusy(false);
				info.setVisible(true);
			}.bind(this));
		},

		navigationFromList: function (oEvent) {
			this.getView().setBusy(true);

			var oModel = this.getCockpitModel(),
				objKeys = this.getObjWithKeys(), // Recupera as chaves dos filtros do cabeçalho
				selectedItem = oEvent.getSource().getSelectedContextPaths()[0], // Pega o caminho do objeto selecionado
				objSelected = oModel.getProperty(selectedItem), // Pega o objeto inteiro direto na model
				filterModel = this._getModelFilter(),
				UserStatusList = filterModel.getProperty("/UserStatusList"), // Pega os tokens selecionados no filtro de Status de Usuário do card
				comboBoxList = this.getView().byId("CenterPlanningGroupVisaoDataVencimentoList"), // Recupera o comboBox de centro de planejamento do card
				comboBoxSelectedKey = comboBoxList.getSelectedKey(); // Seleciona a Key do centro selecionado
			// Início - Raphael Barros (C0615451) - 13/07/2020 - Apontamento do combobox para navegação
			//oDataFilters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey, true),
			var oDataFilters;

			if (comboBoxSelectedKey === "TODOS") {
				oDataFilters = this.getFilters();
			} else {
				oDataFilters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey);
			}
			// Fim - Raphael Barros (C0615451) - 13/07/2020 - Apontamento do combobox para navegação

			var oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey), // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox
				hash = "",
				objParams;

			// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.	
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.

			filters.push(new Filter("CodOrdem", FilterOperator.EQ, objSelected.CodOrdem));

			objParams = {
				// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
				"cardTitle": i18nModel.getText("cardTitleOrdManVisDatVenc"),
				// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
				"filters": filters,
				"formFiltersDashboard": [{
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblCodOrd"),
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					"key": [objSelected.CodOrdem]
				}]
			};

			if (UserStatusList && UserStatusList.length > 0) {
				// Início - Gabriel Aquino - C0621885 - 28/09/2022 - Buscando pela Key e não subKey.
				//UserStatusList = this.getSubKeyFromObjFilters(UserStatusList);
				UserStatusList = this.getKeyFromObjFilters(UserStatusList);
				// Fim - Gabriel Aquino - C0621885 - 28/09/2022 - Buscando pela Key e não subKey.

				objParams.filters = filters.concat(this.createArrayObjFilters(UserStatusList, "TxtStatusUsuario", true));

				objParams.formFiltersDashboard.push({
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					"key": UserStatusList
				});
			}

			// Início - Raphael Barros (C0615451) - 13/07/2020 - Apontamento do combobox para navegação
			if (comboBoxSelectedKey != "TODOS") {

				objKeys.find(function (item) { // Troca todos os Centros de planejamento selecionados no topo da tela, pelo selecionado no combobox de dentro do card
					// Início - Gabriel Aquino - (C0621885) - 27/11/2020 - Apontamento de texto i18n.
					if (item.label === i18nModel.getText("lblCP")) {
						// Fim - Gabriel Aquino - (C0621885) - 27/11/2020 - Apontamento de texto i18n.	
						item.key = comboBoxSelectedKey;
					}
				});
			}
			// Fim - Raphael Barros (C0615451) - 13/07/2020 - Apontamento do combobox para navegação

			objParams.formFiltersDashboard.push({
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				//"key": ["ABER", "LIB"]
				// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
				"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
						this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
					]
					// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.	   
			});

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "OrderList");
		},

		navigationFromChart: function (oEvent) {
			this.getView().setBusy(true);
			// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
			//var selectedStatus = oEvent.getSource().vizSelection()[0].data.Status,
			var contextRowNumber = oEvent.getSource().vizSelection()[0].data._context_row_number,
				objChart = this.getView().getModel().getProperty("/orderChartObj"),
				selectedStatus = objChart[contextRowNumber].IdStatus,
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				objKeys = this.getObjWithKeys(),
				hash = "",
				objParams = {};
			// Início - Raphael Barros (C0615451) - 13/07/2020 - Apontamento do combobox para navegação
			//filters = this.getFilters();
			var filters;
			var comboBox = this.getView().byId("CenterPlanningGroupOrderMaintenanceCardChart"), // Recupera o comboBox de centro do Card
				comboBoxSelectedKey = comboBox.getSelectedKey(); // Recupera o centro selecionado do comboBox

			// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.	
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.

			// Início - Gabriel Aquino - C0621885 - 29/12/2021 - Backlog 496082.
			var filterModel = this._getModelFilter(),
				UserStatusList = filterModel.getProperty("/UserStatusChart");
			// Fim - Gabriel Aquino - C0621885 - 29/12/2021 - Backlog 496082.

			if (comboBoxSelectedKey === "TODOS") {
				filters = this.getFilters();
			} else {
				filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey);
			}
			// Fim - Raphael Barros (C0615451) - 13/07/2020 - Apontamento do combobox para navegação

			// Início - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido
			// filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
			// 	"keyAGMT")));
			// Fim - Raphael Barros (C0615451) - 29.01.2021 - Navegar para Lista de ordens passando status de usuário traduzido
			// Fim - Raphael Barros - (C0615451) - 01.02.2020 - Ajustar posicionamento dos cards (TASK 99424)

			// Início - Ricardo Ferreira - (C0622403) - 13/08/2021 - RiscoCMA para texto
			switch (selectedStatus) {
				// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				//case "Baixo":
			case 1:
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de ID risco CMA
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 1));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Baixo"));
				// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de ID risco CMA

				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"cardTitle": i18nModel.getText("cardTitleOrdManVisRiscCart"),
					// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblRisco"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						//"key": ["Baixo"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyBaixo")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
				// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.	
				//case "Médio":
			case 2:
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				// Inicio - Marcell Abreu (C0615452) - 06/08/2020 - Erro ao navegar ( Bug 92976 )
				//filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Medio"));
				// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de ID risco CMA
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 2));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Médio"));
				// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de ID risco CMA
				// Fim - Marcell Abreu (C0615452) - 06/08/2020 - Erro ao navegar ( Bug 92976 )

				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"cardTitle": i18nModel.getText("cardTitleOrdManVisRiscCart"),
					// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblRisco"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						//"key": ["Médio"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyMedio")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
				// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.	
				//case "Alto":
			case 3:
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de ID risco CMA
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 3));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Alto"));
				// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de ID risco CMA

				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"cardTitle": i18nModel.getText("cardTitleOrdManVisRiscCart"),
					// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblRisco"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						//"key": ["Alto"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAlto")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
				// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				//case "Muito Alto":
			case 4:
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de ID risco CMA
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 4));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Muito Alto"));
				// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de ID risco CMA

				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"cardTitle": i18nModel.getText("cardTitleOrdManVisRiscCart"),
					// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblRisco"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						//"key": ["Muito Alto"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyMuitoAlto")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
				// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.	
				//case "Emergencial":
			case 5:
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de ID risco CMA
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 5));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Emergencial"));
				// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de ID risco CMA

				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"cardTitle": i18nModel.getText("cardTitleOrdManVisRiscCart"),
					// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblRisco"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						//"key": ["Emergencial"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyEmergencial")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
				// Inicio - Marcell Abreu (C0615452) - 07/08/2020 - Inclusão Campo GRN  (Task 93142)
				// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				//case "GRN":
			case 6:
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.

				// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de ID risco CMA
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 6));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));
				// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de ID risco CMA

				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"cardTitle": i18nModel.getText("cardTitleOrdManVisRiscCart"),
					// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblRisco"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						// Início - Raphael Barros - (C0615451) - 03.02.2021 - Tradução do GRN
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyGRN")]
							// Fim - Raphael Barros - (C0615451) - 03.02.2021 - Tradução do GRN

					}]
				};
				break;
				// Fim - Marcell Abreu (C0615452) - 07/08/2020 - Inclusão Campo GRN  (Task 93142)	
				// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				//case "S/classificação":
				// Fim - Ricardo Ferreira - (C0622403) - 13/08/2021 - RiscoCMA para texto
			case 7:
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, null));

				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"cardTitle": i18nModel.getText("cardTitleOrdManVisRiscCart"),
					// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblRisco"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						//"key": ["Sem classificação"]
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keySemClass")]
							// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
			}

			// Início - Gabriel Aquino - C0621885 - 29/12/2021 - Backlog 496082.
			if (UserStatusList && UserStatusList.length > 0) {
				// Início - Gabriel Aquino - C0621885 - 28/09/2022 - Buscando pela Key e não subKey.
				//UserStatusList = this.getSubKeyFromObjFilters(UserStatusList);
				UserStatusList = this.getKeyFromObjFilters(UserStatusList);
				// Fim - Gabriel Aquino - C0621885 - 28/09/2022 - Buscando pela Key e não subKey.

				objParams.filters = filters.concat(this.createArrayObjFilters(UserStatusList, "TxtStatusUsuario", true));
				objParams.formFiltersDashboard.push({
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
					"key": UserStatusList
				});
			}
			// Fim - Gabriel Aquino - C0621885 - 29/12/2021 - Backlog 496082.

			objParams.formFiltersDashboard.push({
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				//"key": ["ABER", "LIB"]
				// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
				"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
						this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
					]
					// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
			});

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "OrderList");
		},

		navigationFromProgressBarDueDate: function (oEvent) {
			this.getView().setBusy(true);
			var selectedStatus = oEvent.getSource().getBindingContextPath(),
				oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				oModelFilter = this._getModelFilter(),
				oModel = this.getView().getModel(),
				objLine = oModel.getProperty(selectedStatus), // Recupera o objeto da linha selecionada
				objKeys = this.getObjWithKeys(), // Recupera as chaves dos filtros do cabeçalho
				hash = "",
				objParams = {},
				comboBox = this.getView().byId("CenterPlanningGroupVisaoDataVencimento"), // Recupera o comboBox de centro do Card
				comboBoxSelectedKey = comboBox.getSelectedKey(), // Recupera o centro selecionado do comboBox
				userStatus = oModelFilter.getProperty("/UserStatus"); // Recupera os status de usuário selecionados no card
			// Início - Raphael Barros (C0615451) - 13/07/2020 - Apontamento do combobox para navegação
			//filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey); // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox
			var filters;

			// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de textos i18n.
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de textos i18n.

			if (comboBoxSelectedKey === "TODOS") {
				filters = this.getFilters();
			} else {
				filters = filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey); // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox
			}
			// Fim - Raphael Barros (C0615451) - 13/07/2020 - Apontamento do combobox para navegação 

			switch (selectedStatus) {
			case "/orderDateObj/0":
				filters.push(new Filter("DiaRestante", FilterOperator.EQ, null));
				break;
			case "/orderDateObj/1":
				filters.push(new Filter("DiaRestante", FilterOperator.LT, 0));
				break;
			case "/orderDateObj/2":
				filters.push(new Filter("DiaRestante", FilterOperator.BT, 0, objLine.sla));
				break;
			case "/orderDateObj/3":
				filters.push(new Filter("DiaRestante", FilterOperator.GT, objLine.sla));
				break;
			}

			objParams = {
				// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
				"cardTitle": i18nModel.getText("cardTitleOrdManVisDatVenc"),
				// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
				"filters": filters,
				"formFiltersDashboard": [{
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblDV"),
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					"key": objLine.title
				}]
			};

			if (userStatus && userStatus.length > 0) {
				// Início - Gabriel Aquino - C0621885 - 28/09/2022 - Buscando pela Key e não subKey.
				//userStatus = this.getSubKeyFromObjFilters(userStatus);
				userStatus = this.getKeyFromObjFilters(userStatus);
				// Fim - Gabriel Aquino - C0621885 - 28/09/2022 - Buscando pela Key e não subKey.

				objParams.filters = filters.concat(this.createArrayObjFilters(userStatus, "TxtStatusUsuario", true));

				objParams.formFiltersDashboard.push({
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					"key": userStatus
				});
			}

			// Início - Raphael Barros (C0615451) - 13/07/2020 - Apontamento do combobox para navegação
			if (comboBoxSelectedKey !== "TODOS") {

				objKeys.find(function (item) { // Troca todos os Centros de planejamento selecionados no topo da tela, pelo selecionado no combobox de dentro do card
					// Início - Gabriel Aquino - (C0621885) - 27/11/2020 - Apontamento de texto i18n.
					if (item.label === i18nModel.getText("lblCP")) {
						// Fim - Gabriel Aquino - (C0621885) - 27/11/2020 - Apontamento de texto i18n.
						item.key = comboBoxSelectedKey;
					}
				});
			}
			// Fim - Raphael Barros (C0615451) - 13/07/2020 - Apontamento do combobox para navegação

			objParams.formFiltersDashboard.push({
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				//"key": ["ABER", "LIB"]
				// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
				"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
						this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
					]
					// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
			});

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "OrderList");
		},

		navigationFromProgressBarWithoutMaterial: function (oEvent) {
			this.getView().setBusy(true);
			var selectedStatus = oEvent.getSource().getBindingContextPath(),
				oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				oModelFilter = this._getModelFilter(),
				oModel = this.getView().getModel(),
				objLine = oModel.getProperty(selectedStatus), // Recupera o objeto da linha selecionada
				objKeys = this.getObjWithKeys(), // Recupera as chaves dos filtros do cabeçalho
				filters = this.getFilters(true),
				hash = "",
				objParams = {},
				filter1;

			// Início - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido
			filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
				"keyAGMT")));
			// Fim - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido
			// Início - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
			filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
				"keyLIB")));
			// Inicio - Ricardo Ferreira (C0622403) - 01.02.2022 - LIB e ABER sendo passados na navegação na barra sem material
			filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
				"keyABER")));
			// Fim - Ricardo Ferreira (C0622403) - 01.02.2022 - LIB e ABER sendo passados na navegação na barra sem material
			// Fim - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
			// Início - Ricardo Ferreira (C0622403) - 26.01.2022 - Substituição de EntrMateriais para QtdeRequisitada
			//filters.push(new Filter("EntrMateriais", FilterOperator.EQ, 0));
			filters.push(new Filter("QtdeRequisitada", FilterOperator.EQ, 0));
			// Fim - Ricardo Ferreira (C0622403) - 26.01.2022 - Substituição de EntrMateriais para QtdeRequisitada
			// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA
			// var statusRiscoId;	
			// switch (objLine.IdStatus) {
			// 	case 1) :
			// 		statusRiscoId = 1;	
			// 		break;
			// 	case 2 :
			// 		statusRiscoId = 2;	
			// 		break;
			// 	case 3 :
			// 		statusRiscoId = 3;	
			// 		break;
			// 	case 4 :
			// 		statusRiscoId = 4;	
			// 		break;
			// 	case this.getView().getModel("i18n").getResourceBundle().getText("statusEmerg") :
			// 		statusRiscoId = 5;	
			// 		break;
			// 	case this.getView().getModel("i18n").getResourceBundle().getText("statusGRN") :
			// 		statusRiscoId = 6;	
			// 		break;		
			// }		

			//filters.push(new Filter("RiscoCMA", FilterOperator.EQ, objLine.IdStatus));
			filters = this.filtroRiscoCMA(filters, objLine.IdStatus);
			// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA

			// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de textos i18n.
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de textos i18n.

			objParams = {
				// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
				"cardTitle": i18nModel.getText("cardTitleOrdManVisDatVenc"),
				// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
				"filters": filters,
				"formFiltersDashboard": [{
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblRisco"),
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					"key": [objLine.title]
				}, {
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					//"key": ["AGMT"]
					// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGMT")]
						// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
				}, {
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					//"key": ["ABER"]
					// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
					// Inicio - Ricardo Ferreira (C0622403) - 01.02.2022 - LIB e ABER sendo passados na navegação na barra sem material
					"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]
						// Fim - Ricardo Ferreira (C0622403) - 01.02.2022 - LIB e ABER sendo passados na navegação na barra sem material
						// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
				}, {
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblEM"),
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					//"key": ["Sem material"]
					// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"key": [this.getView().getModel("i18n").getResourceBundle().getText("keySemMaterial")]
						// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
				}]
			};

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "OrderList");
		},

		navigationTile: function (tile) {
			this.getView().setBusy(true);

			var oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				objKeys = this.getObjWithKeys(),
				objParams = {},
				filters = [];

			// Início - Raphael Barros - (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// Fim - Raphael Barros - (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
			// A seguir, os filtros que estão comentados é pelo fator redundância, já que esses filtros estão sendo aplicados diretamente no metodo "getFilters"

			switch (tile) {
			case "orderTile":
				filters = this.getFilters(true);

				// Início - Marcell Abreu (C0615452) - 02/07/2020 - Alteração do Status para filtro de ordens
				//filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "AGMT"));
				// Início - Raphael Barros (C0615451) - 29.01.2021 - Navegar para Lista de ordens passando status de usuário traduzido
				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGAR")));
				// Fim - Raphael Barros (C0615451) - 29.01.2021 - Navegar para Lista de ordens passando status de usuário traduzido
				// Fim - Marcell Abreu (C0615452) - 02/07/2020 - Alteração do Status para filtro de ordens				
				// Início - Raphael Barros (C0615451) - 28.01.2021 - Navegar para Lista de ordens passando status de sistema traduzido
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyABER")));
				// Início - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão do filtro LIB.
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyLIB")));
				// Fim - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão do filtro LIB.
				// Fim - Raphael Barros (C0615451) - 28.01.2021 - Navegar para Lista de ordens passando status de sistema traduzido
				objParams = {
					// Início - Marcell Abreu (C0615452) - 02/07/2020 - Alteração do Status para filtro de ordens
					//"cardTitle": "Ordens de manutenção - ABER AGMT",
					// Início - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					//"cardTitle": "Ordens de manutenção - ABER AGAR",
					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("ordersMaintenance"), //"Ordens de manutenção - ABER AGAR",
					// Fim - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					// Fim - Marcell Abreu (C0615452) - 02/07/2020 - Alteração do Status para filtro de ordens
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						// Início - Marcell Abreu (C0615452) - 02/07/2020 - Alteração do Status para filtro de ordens
						//"key": ["AGMT"]
						// Início - Raphael Barros (C0615451) - 29.01.2021 - Navegar para Lista de ordens passando status de usuário traduzido
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGAR")]
							// Fim - Raphael Barros (C0615451) - 29.01.2021 - Navegar para Lista de ordens passando status de usuário traduzido

						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						// "key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGAR")]
						// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						// Fim - Marcell Abreu (C0615452) - 02/07/2020 - Alteração do Status para filtro de ordens
					}, {
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						//"key": ["ABER"]
						// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
								// Início - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão do filtro LIB.
								this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
							]
							// Fim - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão do filtro LIB. 
							// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
					}]
				};
				break;
			case "workshopTile":
				filters = this.getFilters();

				// Início - Raphael Barros (C0615451) - 29.01.2021 - Navegar para Lista de ordens passando status de usuário traduzido
				// Início - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGOF")));
				// Fim - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
				// Fim - Raphael Barros (C0615451) - 29.01.2021 - Navegar para Lista de ordens passando status de usuário traduzido

				objParams = {
					// Início - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					//"cardTitle": "Ordens de manutenção - Aguardando Oficina",
					// Início - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("orderMaintenanceDescAGOF"),
					// Fim - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
					// Fim - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						// Início - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido
						// Início - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGOF")]
							// Fim - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
							// Fim - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido
							// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
							// "key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGSI")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}, {
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						//"key": ["ABER", "LIB"]
						// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
								this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
							]
							// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
					}]
				};
				break;
			case "serviceTile":
				filters = this.getFilters();
				// Inicio - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido
				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGSE")));
				// Fim - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido

				objParams = {
					// Início - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					//"cardTitle": "Ordens de manutenção - Aguardando Serviços Externos",
					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("orderMaintenanceWaitingExternServicesSub"),
					// Fim - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)

					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						// Inicio - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGSE")]
							// Fim - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido

					}, {
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						//"key": ["ABER", "LIB"]
						// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
								this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
							]
							// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
					}]
				};
				break;
			case "engineeringTile":
				filters = this.getFilters();
				// Inicio - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido
				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGEN")));
				// Fim - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido
				objParams = {
					// Início - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					//"cardTitle": "Ordens de manutenção - Aguardando Engenharia",
					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("orderMaintenanceWaitingEngineeringSub"),
					// Fim - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)

					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						// Inicio - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGEN")]
							// Fim - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido

					}, {
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						//"key": ["ABER", "LIB"]
						// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
								this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
							]
							// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
					}]
				};
				break;
			case "materialTile":
				filters = this.getFilters();
				
				// Inicio - Ricardo Ferreira (C0622403) - 13/07/2023 - Perceptual maior que 1 e menor que 100
				var aTemp = [];
				aTemp.push(new Filter("Percentual", FilterOperator.GE, "1"));
				aTemp.push(new Filter("Percentual", FilterOperator.LT, "100"));
				var andFilter = new Filter({
					filters: aTemp,
					and: true
				});
				filters.push(andFilter);
				// Fim - Ricardo Ferreira (C0622403) - 13/07/2023 - Perceptual maior que 1 e menor que 100

				// Inicio - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido
				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGMT")));
				// Fim - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido

				objParams = {
					// Início - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					//"cardTitle": "Ordens de manutenção - Todos os materiais disponíveis",
					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("orderMaintenanceWaitingAllMaterialsSub"),
					// Fim - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)

					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblEM"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"key": ["100%"]
					}, {
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						// Inicio - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGMT")]
							// Fim - Raphael Barros (C0615451) - 01.02.2021 - Navegar para Lista de ordens passando status de usuário traduzido

					}, {
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						//"key": ["ABER", "LIB"]
						// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
								this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
							]
							// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
					}]
				};
				break;
				// Início - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)	
			case "orderGRNTile":
				filters = this.getFilters(true);
				// Início - Raphael Barros (C0615451) - Navegação para Lista passando status de sistema traduzido
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyABER")));
				// Início - Gabriel Aquino - (C0621885) - 26/10/2021 - Inclusão do filtro LIB. 
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyLIB")));
				// Fim - Gabriel Aquino - (C0621885) - 26/10/2021 - Inclusão do filtro LIB. 
				// Fim - Raphael Barros (C0615451) - Navegação para Lista passando status de sistema traduzido
				// Início - Gabriel Aquino (C0621885) - 27/10/2021 - Inclusão do filtro por RiscoCMA.
				//filters.push(new Filter("AtivoCritico", FilterOperator.EQ, "X"));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));
				// Fim - Gabriel Aquino (C0621885) - 27/10/2021 - Inclusão do filtro por RiscoCMA.

				objParams = {
					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("orderMaintenanceABERGRNSub"),
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblFlagAC"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						//"key": ["Sim"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keySim")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}, {
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						//"key": ["ABER"]
						// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
								// Início - Gabriel Aquino - (C0621885) - 26/10/2021 - Inclusão do filtro LIB. 
								this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
							]
							// Fim - Gabriel Aquino - (C0621885) - 26/10/2021 - Inclusão do filtro LIB.
							// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
					}]
				};
				break;
			case "orderAGMTTile":
				filters = this.getFilters(true);

				// Início - Raphael Barros (C0615451) - Navegação para Lista passando status de sistema traduzido
				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGMT")));
				// Início - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão dos filtros ABER e LIB.
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyABER")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyLIB")));
				// Fim - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão dos filtros ABER e LIB.
				// Fim - Raphael Barros (C0615451) - Navegação para Lista passando status de sistema traduzido
				
				// Condição para ignorar o status "LBRJ"
    			filters.push(new Filter({
			        filters: [
			            new Filter("TxtStatusSistema", FilterOperator.NotContains, "LBRJ"),
			            new Filter("TxtStatusSistema", FilterOperator.NotContains, "RELR") // Para inglês
			        ],
			        and: true
			    }));
				
				objParams = {
					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("orderMaintenanceAGMT"),
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						//"key": ["AGMT"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGMT")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}, {
						// Início - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão dos filtros ABER e LIB.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
								this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
							]
							// Fim - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão dos filtros ABER e LIB.       
					}]
				};
				break;
				// Fim - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)	
			case "orderGrnAgmtTile":
				filters = this.getFilters(true);

				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGMT")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyABER")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyLIB")));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));
				objParams = {
					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("orderMaintenanceAGMTGRN"),
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGMT")]
					}, {
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]
					}]
				};
				break;
			case "orderGrnAgarTile":
				filters = this.getFilters(true);

				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGAR")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyABER")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyLIB")));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));
				objParams = {
					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("orderMaintenanceAGARGRN"),
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGAR")]
					}, {
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]
					}]
				};
				break;
			case "orderAGAZTile":
				filters = this.getFilters();

				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGAZ")));
					
				objParams = {
					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("orderMaintenanceAGAZ"),
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGAZ")]
					}, {
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]
					}]
				};
				break;
			}

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "OrderList");
		},

		navigationTileDiligenciamento: function (tile) {
			this.getView().setBusy(true);

			var objKeys = this.getObjWithKeys(),
				hash = "",
				objParams = {};

			var i18nModel = this.getView().getModel("i18n").getResourceBundle();

			// Início - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
			var filters = this.getFilters();
			// Fim - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido

			switch (tile) {
			case "deliveryS1Tile":
				filters.push(new Filter("DiasEntregaArmazem", FilterOperator.LE, 7));
				//Início - Gabriel Aquino - C0621885 - 28/09/2023 - Aplicando filtros de item eliminado.
				filters.push(new Filter("ItemRejeitado", FilterOperator.EQ, 0));
				//Fim - Gabriel Aquino - C0621885 - 28/09/2023 - Aplicando filtros de item eliminado.

				objParams = {
					// Início - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					//"cardTitle": "Ordens de manutenção - Entregas do Armazem (S + 1)",
					"cardTitle": i18nModel.getText("warehouseDelivery") + " - " + i18nModel.getText("deliveryS1"),
					// Fim - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)

					"list": "2", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [
							// Início - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
							{

								"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
								"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
									this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
								]

							}
						]
						// Fim - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
				};
				break;
			case "deliveryS2Tile":
				filters.push(new Filter("DiasEntregaArmazem", FilterOperator.LE, 15));
				//Início - Gabriel Aquino - C0621885 - 28/09/2023 - Aplicando filtros de item eliminado.
				filters.push(new Filter("ItemRejeitado", FilterOperator.EQ, 0));
				//Fim - Gabriel Aquino - C0621885 - 28/09/2023 - Aplicando filtros de item eliminado.

				objParams = {
					// Início - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					//"cardTitle": "Ordens de manutenção - Entregas do Armazem (S + 2)",
					"cardTitle": i18nModel.getText("warehouseDelivery") + " - " + i18nModel.getText("deliveryS2"),
					// Fim - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					"list": "2", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [
							// Início - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
							{

								"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
								"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
									this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
								]

							}
						]
						// Fim - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
				};
				break;
			case "stockS1Tile":
				filters.push(new Filter("S1S2DiasEstInsuficiente", FilterOperator.LE, 7));

				objParams = {
					// Início - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					//"cardTitle": "Ordens de manutenção - Estoque insuficiente ou zerado (S + 1)",
					"cardTitle": i18nModel.getText("insufficientStock") + " - " + i18nModel.getText("deliveryS2"),
					// Fim - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					"list": "1", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [
							// Início - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
							{

								"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
								"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
									this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
								]

							}
						]
						// Fim - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
				};
				break;
			case "stockS2Tile":
				filters.push(new Filter("S1S2DiasEstInsuficiente", FilterOperator.LE, 15));

				objParams = {
					// Início - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					//"cardTitle": "Ordens de manutenção - Estoque insuficiente ou zerado (S + 2)",
					"cardTitle": i18nModel.getText("insufficientStock") + " - " + i18nModel.getText("deliveryS2"),
					// Fim - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					"list": "1", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [
							// Início - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
							{

								"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
								"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
									this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
								]

							}
						]
						// Fim - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
				};
				break;
			case "orderExpiredTile":
				filters.push(new Filter("ChegadaMatAposVencKey", FilterOperator.EQ, 1));
				//Início - Gabriel Aquino - C0621885 - 28/09/2023 - Aplicando filtros de item eliminado.
				filters.push(new Filter("ItemRejeitado", FilterOperator.EQ, 0));
				//Fim - Gabriel Aquino - C0621885 - 28/09/2023 - Aplicando filtros de item eliminado.

				objParams = {
					// Início - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					//"cardTitle": "Ordens de manutenção - Com chegada de material prevista após vencimento",
					"cardTitle": i18nModel.getText("orderMaintenanceAfterExpired") + " - " + i18nModel.getText("total"),
					// Fim - Raphael Barros  (C0615451) - 10.09.2020 - Ajustar posicionamento dos cards (TASK 99424)
					"list": "2", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [
							// Início - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
							{

								"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
								"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
									this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
								]

							}
						]
						// Fim - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
				};
				break;
				/* Raphael Barros  (C0615451) - Inicio 04.09.2020 - Ajustar posicionamento dos cards (TASK 99424) */
			case "deliveryS1GRNTile":
				filters.push(new Filter("DiasEntregaArmazem", FilterOperator.LE, 7));
				// Início - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão do filtro por RiscoCMA.
				//filters.push(new Filter("AtivoCritico", FilterOperator.EQ, "X"));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));
				// Fim - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão do filtro por RiscoCMA.
				//Início - Gabriel Aquino - C0621885 - 28/09/2023 - Aplicando filtros de item eliminado.
				filters.push(new Filter("ItemRejeitado", FilterOperator.EQ, 0));
				//Fim - Gabriel Aquino - C0621885 - 28/09/2023 - Aplicando filtros de item eliminado.

				objParams = {

					"cardTitle": i18nModel.getText("warehouseDelivery") + " - " + i18nModel.getText("deliveryGRNS1"), //"Entregas do armazém - Materiais (S + 1)",
					"list": "2", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [
							// Início - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
							{

								"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
								"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
									this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
								]

							}
						]
						// Fim - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido	
				};
				break;
			case "deliveryS2GRNTile":
				filters.push(new Filter("DiasEntregaArmazem", FilterOperator.LE, 15));
				// Início - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão do filtro por RiscoCMA.
				//filters.push(new Filter("AtivoCritico", FilterOperator.EQ, "X"));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));
				// Fim - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão do filtro por RiscoCMA.
				//Início - Gabriel Aquino - C0621885 - 28/09/2023 - Aplicando filtros de item eliminado.
				filters.push(new Filter("ItemRejeitado", FilterOperator.EQ, 0));
				//Fim - Gabriel Aquino - C0621885 - 28/09/2023 - Aplicando filtros de item eliminado.

				objParams = {
					"cardTitle": i18nModel.getText("warehouseDelivery") + " - " + i18nModel.getText("deliveryGRNS2"), //"Entregas do armazém - Materiais (S + 2)",
					"list": "2", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [
							// Início - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
							{

								"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
								"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
									this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
								]

							}
						]
						// Fim - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido	
				};
				break;
			case "stockS1GRNTile":
				filters.push(new Filter("S1S2DiasEstInsuficiente", FilterOperator.LE, 7));
				// Início - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão do filtro por RiscoCMA.
				//filters.push(new Filter("AtivoCritico", FilterOperator.EQ, "X"));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));
				// Fim - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão do filtro por RiscoCMA.

				objParams = {
					"cardTitle": i18nModel.getText("insufficientStock") + " - " + i18nModel.getText("deliveryGRNS2"), //"Estoque insuficiente ou zerado - GRN (S + 1)",
					"list": "1", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [
							// Início - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
							{

								"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
								"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
									this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
								]

							}
						]
						// Fim - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido	
				};
				break;
			case "stockS2GRNTile":
				filters.push(new Filter("S1S2DiasEstInsuficiente", FilterOperator.LE, 15));
				// Início - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão do filtro por RiscoCMA.
				//filters.push(new Filter("AtivoCritico", FilterOperator.EQ, "X"));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));
				// Fim - Gabriel Aquino (C0621885) - 26/10/2021 - Inclusão do filtro por RiscoCMA.

				objParams = {
					"cardTitle": i18nModel.getText("insufficientStock") + " - " + i18nModel.getText("deliveryGRNS2"), //"Estoque insuficiente ou zerado - GRN (S + 2)",
					"list": "1", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [
							// Início - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
							{

								"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
								"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
									this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
								]

							}
						]
						// Fim - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido	
				};
				break;
			case "orderExpiredGRNTile":
				filters.push(new Filter("ChegadaMatAposVencKey", FilterOperator.EQ, 1));
				//Início - Gabriel Aquino - C0621885 - 28/09/2023 - Aplicando filtros de item eliminado.
				filters.push(new Filter("ItemRejeitado", FilterOperator.EQ, 0));
				//Fim - Gabriel Aquino - C0621885 - 28/09/2023 - Aplicando filtros de item eliminado.

				//Inicio - Marcell Abreu - C0615452 - Backlog 572331
				//filters.push(new Filter("AtivoCritico", FilterOperator.EQ, "X"));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));
				//im - Marcell Abreu - C0615452 - Backlog 572331

				objParams = {
					"cardTitle": i18nModel.getText("orderMaintenanceAfterExpired") + " - " + i18nModel.getText("orderMaintenanceGRN"), //"Chegada prevista após data vencimento - GRN",
					"list": "2", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [
							// Início - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido
							{

								"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
								"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
									this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
								]

							}
						]
						// Fim - Raphael Barros (C0615451) - 02.02.2021 - Navegar para Lista de ordens passando status de sistema traduzido	
				};
				break;
				/* Raphael Barros  (C0615451) - Fim 04.09.2020 -  Ajustar posicionamento dos cards (TASK 99424) */
			}

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "DiligenceList");
		},

		crossAppNavigation: function (objParams, sObject) {
			//Inicio - Ricardo Ferreira (C0622403) 10-05-2023 - Atualização da navegação de forma assíncrona
			// var oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
			// 	oAppState = oCrossAppNavigator.createEmptyAppState(this.getOwnerComponent()),
			// 	hash = "";
			//Fim - Ricardo Ferreira (C0622403) 10-05-2023 - Atualização da navegação de forma assíncrona

			// var oStateToSave = {
			// 	oModel: this.getView().getModel().getData(),
			// 	oModelCockpitOM_BWHANA: this.getView().getModel("oModelCockpitOM_BWHANA").getData(),
			// 	oModelFilter: this.getView().getModel("filterDashboard").getData()
			// };

			// oAppState.setData(oStateToSave); // object of values needed to be restored
			// oAppState.save();

			var date = new Date();
			var dateHour = "" + date.getDate() + date.getMonth() + date.getUTCFullYear() + date.getHours() + date.getMinutes() + date.getMilliseconds();
			var storageName = "FilterStorage" + dateHour;
			//Get Storage object to use
			var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);
			//Set data into Storage
			oStorage.put(storageName, JSON.stringify(objParams));

			// Início - Gabriel Aquino - (C0621885) - 04/11/2020 - Navegação de retorno das aplicações.
			var modelFilter = this.getObjFilters(); //Recupera os filtros que foram preenchidos na tela 
			var storageNameViewFilters = "ViewFilter" + dateHour;
			oStorage.put(storageNameViewFilters, JSON.stringify(modelFilter)); // Cadastra no storage(área de salvamento local do navegador) os filtros que vão ser recuperados na lista de ordem.
			// Fim - Gabriel Aquino - (C0621885) - 04/11/2020 - Navegação de retorno das aplicações.
			// Início - Ricardo Ferreira (C0622403) - 18.07.2022 - Navegação de retorno das aplicações com status dos usuarios nos cards
			var CenterPlanningGroupComboBoxselectedKey = this._getModelFilter().getProperty("/CenterPlanningGroupComboBoxselectedKey");
			var CenterPlanningGroupDateComboBoxselectedKey = this._getModelFilter().getProperty("/CenterPlanningGroupDateComboBoxselectedKey");
			var CenterPlanningGroupVisaoDataVencimentoList = this.getView().byId("CenterPlanningGroupVisaoDataVencimentoList").getSelectedKey();
			var UserStatusChart = this._getModelFilter().getProperty("/UserStatusChart");
			var UserStatus = this._getModelFilter().getProperty("/UserStatus");
			var UserStatusList = this._getModelFilter().getProperty("/UserStatusList");
			var oData = {
				CenterPlanningGroupComboBoxselectedKey: CenterPlanningGroupComboBoxselectedKey,
				CenterPlanningGroupDateComboBoxselectedKey: CenterPlanningGroupDateComboBoxselectedKey,
				CenterPlanningGroupVisaoDataVencimentoList: CenterPlanningGroupVisaoDataVencimentoList,
				UserStatusChart: UserStatusChart,
				UserStatus: UserStatus,
				UserStatusList: UserStatusList
			};
			var storageUserStatus = "UserStatus" + dateHour;
			oStorage.put(storageUserStatus, JSON.stringify(oData));
			// Fim - Ricardo Ferreira (C0622403) - 18.07.2022 - Navegação de retorno das aplicações com status dos usuarios nos cards
			//Inicio - Ricardo Ferreira (C0622403) 10-05-2023 - Atualização da navegação de forma assíncrona
			sap.ushell.Container.getServiceAsync("CrossApplicationNavigation").then(function (oCrossAppNavigator) {
				oCrossAppNavigator.hrefForExternalAsync({
					target: {
						semanticObject: sObject,
						action: "Display"
					},
					params: {
						"filterName": storageName,
						"origin": "ProvisioningDashboard",
						// Início - Gabriel Aquino - (C0621885) - 04/11/2020 - Navegação de retorno das aplicações.
						"viewFilter": storageNameViewFilters,
						// Fim - Gabriel Aquino - (C0621885) - 04/11/2020 - Navegação de retorno das aplicações.
						// Inicio - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios no card
						"UserStatusFilter": storageUserStatus,
						// Fim - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios no card
					}
				}).then(function (sHref) {
					oCrossAppNavigator.toExternal({
						target: {
							shellHash: sHref
						}
					});
				});
			});
			//Fim - Ricardo Ferreira (C0622403) 10-05-2023 - Atualização da navegação de forma assíncrona
		},
		// Início - Raphael Barros (C0615451) - 09/07/2020 - Nova recuperação dos contadores do dashboard
		loadCounts: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters(true);

			//Inicio - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços
			var serviceLanguage = this.getLanguageServices();
			oDataFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			//Fim - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços

			// Ordem
			var orderPath = "/DashAprovOrdemSet";
			var context = this;
			oModel.read(orderPath, {
				filters: oDataFilters,
				//	urlParameters: '$select=QTDOrdem,QTDOrdemABER_AGAP,QTDOrdemABER_APRV,QTDOrdemABER_AGAR,QTDOrdemRiscoBaixo,QTDOrdemRiscoMedio,QTDOrdemRiscoAlto,QTDOrdemRiscoMuitoAlto,QTDOrdemRiscoEmergencial,QTDOrdemRiscoSemClassif,QTDOrdemSemData,QTDOrdemVencida,QTDOrdemAteSLA,QTDOrdemAposSLA,QTDOrdemLIB_AGMT,QTDOrdemLIB_AGMT_SemMat,QTDOrdemLIB_AGMT_SemMatRiscoBaixo,QTDOrdemLIB_AGMT_SemMatRiscoMedio,QTDOrdemLIB_AGMT_SemMatRiscoAlto,QTDOrdemLIB_AGMT_SemMatRiscoMuitoAlto,QTDOrdemLIB_AGMT_SemMatRiscoEmergencial,QTDOrdemLIB_AGMT_SemMatRiscoSemClassif,QTDOrdemMatDisp,QTDOrdemOfic,QTDOrdemServExt,QTDOrdemEnge,SLAOrdem',
				urlParameters: '$select=QTDOrdem,QTDOrdemABER_AGAP,QTDOrdemABER_APRV,QTDOrdemABER_AGAR,QTDOrdemAGMT,QTDOrdemABER_GRN,QTDOrdemRiscoBaixo,QTDOrdemRiscoMedio,QTDOrdemRiscoAlto,QTDOrdemRiscoMuitoAlto,QTDOrdemRiscoEmergencial,QTDOrdemRiscoGRN,QTDOrdemRiscoSemClassif,QTDOrdemSemData,QTDOrdemVencida,QTDOrdemAteSLA,QTDOrdemAposSLA,QTDOrdemLIB_AGMT,QTDOrdemLIB_AGMT_SemMat,QTDOrdemLIB_AGMT_SemMatRiscoBaixo,QTDOrdemLIB_AGMT_SemMatRiscoMedio,QTDOrdemLIB_AGMT_SemMatRiscoAlto,QTDOrdemLIB_AGMT_SemMatRiscoMuitoAlto,QTDOrdemLIB_AGMT_SemMatRiscoEmergencial,QTDOrdemLIB_AGMT_SemMatRiscoGRN,QTDOrdemLIB_AGMT_SemMatRiscoSemClassif,QTDOrdemMatDisp,QTDOrdemOfic,QTDOrdemServExt,QTDOrdemEnge,SLAOrdem,QTDOrdemAGAR_RiscoGRN,QTDOrdemAGMT_RiscoGRN,QTDOrdem_AGAZ,QTDAgarSemVPTS',
				success: function (odata, response) {
					var map = odata.results[0];
					if (map) {

						jModel.setProperty("/orderMaintenanceCount", map.QTDOrdem);
						jModel.setProperty("/orderMaintenanceChartRiskAGMTCount", map.QTDOrdem);
						jModel.setProperty("/orderMaintenanceABERAGARCount", map.QTDOrdemABER_AGAR);
						jModel.setProperty("/orderMaintenanceWaitingAllMaterials", map.QTDOrdemMatDisp);
						// Início - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
						//jModel.setProperty("/orderMaintenanceWaitingWorkshop", map.QTDOrdemOfic);
						jModel.setProperty("/orderMaintenanceAGOF", map.QTDOrdemOfic);
						// Fim - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
						jModel.setProperty("/orderMaintenanceWaitingEngineering", map.QTDOrdemEnge);
						jModel.setProperty("/orderMaintenanceWaitingExternServices", map.QTDOrdemServExt);
						/* Raphael Barros - Inicio 03.09.2020 */
						jModel.setProperty("/orderMaintenanceAGMTCount", map.QTDOrdemAGMT);
						jModel.setProperty("/orderMaintenanceABERGRNCount", map.QTDOrdemABER_GRN);
						/* Raphael Barros - Fim 03.90.2020 */
						/* Ricardo Ferreira- Inicio 23.12.2021 - Indicador AGAZ no dashboard Aprovisionador*/
						jModel.setProperty("/orderMaintenanceAGAZCount", map.QTDOrdem_AGAZ);
						jModel.setProperty("/orderMaintenanceAGAR_RiscoGRN", map.QTDOrdemAGAR_RiscoGRN);
						jModel.setProperty("/orderMaintenanceAGMT_RiscoGRN", map.QTDOrdemAGMT_RiscoGRN);
						/* Ricardo Ferreira- Fim 23.12.2021 - Indicador AGAZ no dashboard Aprovisionador*/

						//Inicio - Ricardo Ferreira - (C0622403) - 11/09/2023 - Inclusão da navegação totalde ordens e sem vpts (Task 975350 e 1055744)
						jModel.setProperty("/orderMaintenanceChartSemVTPSCount", map.QTDAgarSemVPTS);
						//Fim - Ricardo Ferreira - (C0622403) - 11/09/2023 - Inclusão da navegação totalde ordens e sem vpts (Task 975350 e 1055744)

						context.orderMaintenanceExpireDateRegisters(); // Card Lista: Ordens por Data de Vencimento 
						context.setChartData(map.QTDOrdem, map.QTDOrdemRiscoBaixo, map.QTDOrdemRiscoMedio, map.QTDOrdemRiscoAlto, map.QTDOrdemRiscoMuitoAlto,
							map.QTDOrdemRiscoEmergencial,
							map.QTDOrdemRiscoGRN, // Marcell Abreu (C0615452) - 07/08/2020 - Inclusão Campo GRN  (Task 93142)		
							map.QTDOrdemRiscoSemClassif);
						context.setProgressBarDueDate(map.SLAOrdem, map.QTDOrdem, map.QTDOrdemSemData, map.QTDOrdemVencida, map.QTDOrdemAteSLA,
							map.QTDOrdemAposSLA);
						context.setProgressBarWithoutMaterial(map.QTDOrdemLIB_AGMT_SemMat, map.QTDOrdemLIB_AGMT_SemMatRiscoBaixo, map.QTDOrdemLIB_AGMT_SemMatRiscoMedio,
							map.QTDOrdemLIB_AGMT_SemMatRiscoAlto, map.QTDOrdemLIB_AGMT_SemMatRiscoMuitoAlto, map.QTDOrdemLIB_AGMT_SemMatRiscoEmergencial,
							map.QTDOrdemLIB_AGMT_SemMatRiscoGRN
						);

					} else {
						jModel.setProperty("/orderMaintenanceCount", 0);
						jModel.setProperty("/orderMaintenanceChartRiskAGMTCount", 0);
						jModel.setProperty("/orderMaintenanceABERAGARCount", 0);
						jModel.setProperty("/orderMaintenanceWaitingAllMaterials", 0);
						// Início - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
						//jModel.setProperty("/orderMaintenanceWaitingWorkshop", 0);
						jModel.setProperty("/orderMaintenanceAGOF", 0);
						// Fim - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
						jModel.setProperty("/orderMaintenanceWaitingEngineering", 0);
						jModel.setProperty("/orderMaintenanceWaitingExternServices", 0);
						/* Raphael Barros - Inicio 03.09.2020 */
						jModel.setProperty("/orderMaintenanceAGMTCount", 0);
						jModel.setProperty("/orderMaintenanceABERGRNCount", 0);
						/* Raphael Barros - Fim 03.90.2020 */
						/* Ricardo Ferreira- Inicio 23.12.2021 - Indicador AGAZ no dashboard Aprovisionador*/
						jModel.setProperty("/orderMaintenanceAGAZCount", 0);
						jModel.setProperty("/orderMaintenanceAGAR_RiscoGRN", 0);
						jModel.setProperty("/orderMaintenanceAGMT_RiscoGRN", 0);
						/* Ricardo Ferreira- Fim 23.12.2021 - Indicador AGAZ no dashboard Aprovisionador*/

						//Inicio - Ricardo Ferreira - (C0622403) - 11/09/2023 - Inclusão da navegação totalde ordens e sem vpts (Task 975350 e 1055744)
						jModel.setProperty("/orderMaintenanceChartSemVTPSCount", 0);
						//Fim - Ricardo Ferreira - (C0622403) - 11/09/2023 - Inclusão da navegação totalde ordens e sem vpts (Task 975350 e 1055744)

						context.orderMaintenanceExpireDateRegisters(); // Card Lista: Ordens por Data de Vencimento 
						context.setChartData(0, 0, 0, 0, 0, 0, 0);
						context.setProgressBarDueDate(0, 0, 0, 0, 0, 0);
						context.setProgressBarWithoutMaterial(0, 0, 0, 0, 0, 0);

					}

					context.getView().byId("orderInfo").setVisible(true);
					context.getView().byId("orderExpiredInfo").setVisible(true);
					context.getView().byId("workshopInfo").setVisible(true);
					context.getView().byId("serviceInfo").setVisible(true);
					context.getView().byId("engineeringInfo").setVisible(true);
					//context.getView().byId("materialTile").setBusy(false);
					context.getView().byId("materialInfo").setVisible(true);
					/* Raphael Barros - Inicio 31.08.2020 - Ajustar posicionamento dos cards (TASK 99424) */
					/* Ricardo Ferreira- Inicio 23.12.2021 - Indicador AGAZ no dashboard Aprovisionador*/
					//context.getView().byId("orderGRNInfo").setVisible(true);
					context.getView().byId("orderAGAZInfo").setVisible(true);
					context.getView().byId("orderGRNAGMT").setVisible(true);
					context.getView().byId("orderGRNAGAR").setVisible(true);
					/* Ricardo Ferreira- Fim 23.12.2021 - Indicador AGAZ no dashboard Aprovisionador*/
					context.getView().byId("orderAGMTInfo").setVisible(true);
					context.getView().byId("orderExpiredGRNInfo").setVisible(true);
					context.getView().byId("orderMaintenanceTile").setBusy(false);
					/* Raphael Barros - Fim 31.08.2020 - Ajustar posicionamento dos cards (TASK 99424) */
					
				}.bind(this),
				error: function (e) {

					jModel.setProperty("/orderMaintenanceCount", 0);
					jModel.setProperty("/orderMaintenanceChartRiskAGMTCount", 0);
					jModel.setProperty("/orderMaintenanceABERAGARCount", 0);
					jModel.setProperty("/orderMaintenanceWaitingAllMaterials", 0);
					// Início - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
					//jModel.setProperty("/orderMaintenanceWaitingWorkshop", 0);
					jModel.setProperty("/orderMaintenanceAGOF", 0);
					// Fim - Gabriel Aquino - C0621885 - 24/05/2022 - Trocando o AGSI pelo AGOF.
					jModel.setProperty("/orderMaintenanceWaitingEngineering", 0);
					jModel.setProperty("/orderMaintenanceWaitingExternServices", 0);
					/* Raphael Barros - Inicio 03.09.2020 */
					jModel.setProperty("/orderMaintenanceAGMTCount", 0);
					jModel.setProperty("/orderMaintenanceABERGRNCount", 0);
					/* Raphael Barros - Fim 03.90.2020 */
					/* Ricardo Ferreira- Inicio 23.12.2021 - Indicador AGAZ no dashboard Aprovisionador*/
					jModel.setProperty("/orderMaintenanceAGAZCount", 0);
					jModel.setProperty("/orderMaintenanceAGAR_RiscoGRN", 0);
					jModel.setProperty("/orderMaintenanceAGMT_RiscoGRN", 0);
					/* Ricardo Ferreira- Fim 23.12.2021 - Indicador AGAZ no dashboard Aprovisionador*/

					context.orderMaintenanceExpireDateRegisters(); // Card Lista: Ordens por Data de Vencimento 
					context.setChartData(0, 0, 0, 0, 0, 0, 0);
					context.setProgressBarDueDate(0, 0, 0, 0, 0, 0);
					context.setProgressBarWithoutMaterial(0, 0, 0, 0, 0, 0);

					context.getView().byId("orderInfo").setVisible(true);
					context.getView().byId("orderExpiredInfo").setVisible(true);
					context.getView().byId("workshopInfo").setVisible(true);
					context.getView().byId("serviceInfo").setVisible(true);
					context.getView().byId("engineeringInfo").setVisible(true);
					//context.getView().byId("materialTile").setBusy(false);
					context.getView().byId("materialInfo").setVisible(true);
					/* Raphael Barros - Inicio 31.08.2020 - Ajustar posicionamento dos cards (TASK 99424) */
					/* Ricardo Ferreira- Inicio 23.12.2021 - Indicador AGAZ no dashboard Aprovisionador*/
					//context.getView().byId("orderGRNInfo").setVisible(true);
					context.getView().byId("orderAGAZInfo").setVisible(true);
					context.getView().byId("orderGRNAGMT").setVisible(true);
					context.getView().byId("orderGRNAGAR").setVisible(true);
					/* Ricardo Ferreira- Fim 23.12.2021 - Indicador AGAZ no dashboard Aprovisionador*/
					context.getView().byId("orderAGMTInfo").setVisible(true);
					context.getView().byId("orderExpiredGRNInfo").setVisible(true);
					context.getView().byId("orderMaintenanceTile").setBusy(false);
					/* Raphael Barros - Fim 31.08.2020 - Ajustar posicionamento dos cards (TASK 99424) */

					// Inicio - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios no card
					context.onPressButtonOrderProgressBar();
					context.onPressButtonOrderOrderMaintenanceCardChart();
					// Fim - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios no card

					MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("errorMsgOrderData")); //"Não foi possível obter dados de Ordens	
				}
			});

			// Início - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem
			// Reserva/Requisição
			var reqPath = "/DashAprovResReqSet";

			oModel.read(reqPath, {
				filters: oDataFilters,
				urlParameters: '$select=Mandante,QTDItens,QTDItensGRN,QTDItensRESERVA,QTDItensRESERVAGRN,QTDItensREQUISICAO,QTDItensREQUISICAOGRN,QTDItensEntregaS1,QTDItensEntregaS1GRN,QTDItensEntregaS2,QTDItensEntregaS2GRN,QTDItensEstInsufS1,QTDItensEstInsufS1GRN,QTDItensEstInsufS2,QTDItensEstInsufS2GRN,QTDItensChegAposVenc,QTDItensChegAposVencGRN',
				success: function (odata, response) {
					// Fim - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem
					var map = odata.results[0];

					if (map) {
						jModel.setProperty("/diligenceCount", map.QTDItens);
						jModel.setProperty("/diligenceReserveCount", map.QTDItensRESERVA);
						jModel.setProperty("/orderMaintenanceS1Delivery", map.QTDItensEntregaS1);
						jModel.setProperty("/orderMaintenanceS2Delivery", map.QTDItensEntregaS2);
						jModel.setProperty("/orderMaintenanceS1Stock", map.QTDItensEstInsufS1);
						jModel.setProperty("/orderMaintenanceS2Stock", map.QTDItensEstInsufS2);
						jModel.setProperty("/orderMaintenanceAfterExpired", map.QTDItensChegAposVenc);
						/* Raphael Barros - Inicio 03.09.2020 -  */
						jModel.setProperty("/diligenceCountGRN", map.QTDItensGRN);
						jModel.setProperty("/diligenceReserveCountGRN", map.QTDItensRESERVAGRN);
						jModel.setProperty("/orderMaintenanceS1DeliveryGRN", map.QTDItensEntregaS1GRN);
						jModel.setProperty("/orderMaintenanceS2DeliveryGRN", map.QTDItensEntregaS2GRN);
						jModel.setProperty("/orderMaintenanceS1StockGRN", map.QTDItensEstInsufS1GRN);
						jModel.setProperty("/orderMaintenanceS2StockGRN", map.QTDItensEstInsufS2GRN);
						jModel.setProperty("/orderMaintenanceAfterExpiredGRN", map.QTDItensChegAposVencGRN);
						/* Raphael Barros - Fim 03.09.2020 */

					} else {
						jModel.setProperty("/diligenceCount", 0);
						jModel.setProperty("/diligenceReserveCount", 0);
						jModel.setProperty("/orderMaintenanceS1Delivery", 0);
						jModel.setProperty("/orderMaintenanceS2Delivery", 0);
						jModel.setProperty("/orderMaintenanceS1Stock", 0);
						jModel.setProperty("/orderMaintenanceS2Stock", 0);
						jModel.setProperty("/orderMaintenanceAfterExpired", 0);
						/* Raphael Barros - Inicio 03.09.2020 -  */
						jModel.setProperty("/diligenceCountGRN", 0);
						jModel.setProperty("/diligenceReserveCount", 0);
						jModel.setProperty("/orderMaintenanceS1DeliveryGRN", 0);
						jModel.setProperty("/orderMaintenanceS2DeliveryGRN", 0);
						jModel.setProperty("/orderMaintenanceS1StockGRN", 0);
						jModel.setProperty("/orderMaintenanceS2StockGRN", 0);
						jModel.setProperty("/orderMaintenanceAfterExpiredGRN", 0);
						/* Raphael Barros - Fim 03.09.2020 */

					}

					context.getView().byId("deliveryS1Info").setVisible(true);
					context.getView().byId("deliveryS2Info").setVisible(true);
					context.getView().byId("stockS1Info").setVisible(true);
					context.getView().byId("stockS2Info").setVisible(true);
					context.getView().byId("filterBar").setBusy(false);
					/* Raphael Barros - Inicio 31.08.2020 - Ajustar posicionamento dos cards (TASK 99424) */
					context.getView().byId("warehouseDeliveryTile").setBusy(false);
					context.getView().byId("insufficientStock").setBusy(false);
					/* Raphael Barros - Fim 31.08.2020 - Ajustar posicionamento dos cards (TASK 99424) */

				}.bind(this),
				error: function (e) {
					jModel.setProperty("/diligenceCount", 0);
					jModel.setProperty("/diligenceReserveCount", 0);
					jModel.setProperty("/orderMaintenanceS1Delivery", 0);
					jModel.setProperty("/orderMaintenanceS2Delivery", 0);
					jModel.setProperty("/orderMaintenanceS1Stock", 0);
					jModel.setProperty("/orderMaintenanceS2Stock", 0);
					jModel.setProperty("/orderMaintenanceAfterExpired", 0);

					context.getView().byId("deliveryS1Info").setVisible(true);
					context.getView().byId("deliveryS2Info").setVisible(true);
					context.getView().byId("stockS1Info").setVisible(true);
					context.getView().byId("stockS2Info").setVisible(true);
					context.getView().byId("filterBar").setBusy(false);
					/* Raphael Barros - Inicio 31.08.2020 - Ajustar posicionamento dos cards (TASK 99424) */
					context.getView().byId("warehouseDeliveryTile").setBusy(false);
					context.getView().byId("insufficientStock").setBusy(false);
					/* Raphael Barros - Fim 31.08.2020 - Ajustar posicionamento dos cards (TASK 99424) */

					MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("errorMsgOrderData")); //"Não foi possível obter dados de Ordens	
				}
			});

		},
		setChartData: function (QTDOrdem, QTDOrdemRiscoBaixo, QTDOrdemRiscoMedio, QTDOrdemRiscoAlto, QTDOrdemRiscoMuitoAlto,
			QTDOrdemRiscoEmergencial,
			QTDOrdemRiscoGRN, // Marcell Abreu (C0615452) - 07/08/2020 - Inclusão Campo GRN  (Task 93142)		
			QTDOrdemRiscoSemClassif) {

			var obj = [{
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					Status: this.getView().getModel("i18n").getResourceBundle().getText("statusBaixo"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					Quantity: parseInt(QTDOrdemRiscoBaixo, 0),
					// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
					IdStatus: 1
						// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				}, {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					Status: this.getView().getModel("i18n").getResourceBundle().getText("statusMedio"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					Quantity: parseInt(QTDOrdemRiscoMedio, 0),
					// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
					IdStatus: 2
						// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				}, {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					Status: this.getView().getModel("i18n").getResourceBundle().getText("statusAlto"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					Quantity: parseInt(QTDOrdemRiscoAlto, 0),
					// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
					IdStatus: 3
						// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				}, {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					Status: this.getView().getModel("i18n").getResourceBundle().getText("statusMAlto"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					Quantity: parseInt(QTDOrdemRiscoMuitoAlto, 0),
					// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
					IdStatus: 4
						// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				}, {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					Status: this.getView().getModel("i18n").getResourceBundle().getText("statusEmerg"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					Quantity: parseInt(QTDOrdemRiscoEmergencial, 0),
					// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
					IdStatus: 5
						// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				},
				// Início - Marcell Abreu (C0615452) - 07/08/2020 - Inclusão Campo GRN  (Task 93142)
				{
					// Início - Raphael Barros (C0615451) - 03.02.2021 - Tradução de GRN
					Status: this.getView().getModel("i18n").getResourceBundle().getText("statusGRN"),
					// Fim - Raphael Barros (C0615451) - 03.02.2021 - Tradução de GRN
					Quantity: parseInt(QTDOrdemRiscoGRN, 0),
					// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
					IdStatus: 6
						// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				},
				// Fim - Marcell Abreu (C0615452) - 07/08/2020 - Inclusão Campo GRN  (Task 93142)
				{
					//Status: "S/classificação",
					// Início - Gabriel Aquino - (C0621885) - 03/12/2020 - Apontamento de texto i18n.
					Status: this.getView().getModel("i18n").getResourceBundle().getText("statusSclassificacao"),
					// Fim - Gabriel Aquino - (C0621885) - 03/12/2020 - Apontamento de texto i18n.
					Quantity: parseInt(QTDOrdemRiscoSemClassif, 0),
					// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
					IdStatus: 7
						// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				}
			];

			this.getView().getModel().setProperty("/orderChartObj", obj);
			this.getView().getModel().setProperty("/orderMaintenanceChartRiskAGMTCount", QTDOrdem);
			this.getView().byId("orderMaintenanceCardChart").setBusy(false);
		},

		setProgressBarDueDate: function (SLAOrdem, QTDOrdem, QTDOrdemSemData, QTDOrdemVencida, QTDOrdemAteSLA, QTDOrdemAposSLA) {

			var percentSemData = 0;
			if (QTDOrdemSemData === 0) {
				percentSemData = 0;
			} else {
				percentSemData = (QTDOrdemSemData / QTDOrdem * 100).toFixed(2);
			}

			var percentVencida = 0;
			if (QTDOrdemVencida === 0) {
				percentVencida = 0;
			} else {
				percentVencida = (QTDOrdemVencida / QTDOrdem * 100).toFixed(2);
			}

			var percenteSLA = 0;
			if (QTDOrdemAteSLA === 0) {
				percenteSLA = 0;
			} else {
				percenteSLA = (QTDOrdemAteSLA / QTDOrdem * 100).toFixed(2);
			}

			var percentAposSLA = 0;
			if (QTDOrdemAposSLA === 0) {
				percentAposSLA = 0;
			} else {
				percentAposSLA = (QTDOrdemAposSLA / QTDOrdem * 100).toFixed(2);
			}

			var arrayObject = [{
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlSD"),
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				quantity: parseInt(QTDOrdemSemData, 0),
				color: "None",
				percentage: percentSemData,
				sla: SLAOrdem
			}, {
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlVencidosOM"),
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				quantity: parseInt(QTDOrdemVencida, 0),
				color: "Error",
				percentage: percentVencida,
				sla: SLAOrdem
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlAte") + " " + SLAOrdem + " " +
					this.getView().getModel("i18n").getResourceBundle().getText("ttlDias"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: parseInt(QTDOrdemAteSLA, 0),
				color: "Warning",
				percentage: percenteSLA,
				sla: SLAOrdem
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlApos") + " " + SLAOrdem + " " +
					this.getView().getModel("i18n").getResourceBundle().getText("ttlDias"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: parseInt(QTDOrdemAposSLA, 0),
				color: "Success",
				percentage: percentAposSLA,
				sla: SLAOrdem
			}];

			this.setDateTitleOrderProgressBar(SLAOrdem);

			this.getView().getModel().setProperty("/orderMaintenanceCountCardExpireDateList", QTDOrdem);
			this.getView().getModel().setProperty("/orderMaintenanceCountCardExpireDate", QTDOrdem);
			this.getView().getModel().setProperty("/orderDateObj", arrayObject);

			this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setVisible(false);
			this.getView().byId("orderMaintenanceCardExpireDate").setBusy(false);

			//this.getView().byId("filterBar").setBusy(false);
		},
		setProgressBarWithoutMaterial: function (QTDOrdemLIB_AGMT_SemMat, QTDOrdemLIB_AGMT_SemMatRiscoBaixo,
			QTDOrdemLIB_AGMT_SemMatRiscoMedio, QTDOrdemLIB_AGMT_SemMatRiscoAlto, QTDOrdemLIB_AGMT_SemMatRiscoMuitoAlto,
			QTDOrdemLIB_AGMT_SemMatRiscoEmergencial, QTDOrdemLIB_AGMT_SemMatRiscoGRN) {

			var percentEmergencial = 0;
			if (QTDOrdemLIB_AGMT_SemMatRiscoEmergencial === 0) {
				percentEmergencial = 0;
			} else {
				percentEmergencial = (QTDOrdemLIB_AGMT_SemMatRiscoEmergencial / QTDOrdemLIB_AGMT_SemMat * 100).toFixed(2);
			}

			var percentMuitoAlto = 0;
			if (QTDOrdemLIB_AGMT_SemMatRiscoMuitoAlto === 0) {
				percentMuitoAlto = 0;
			} else {
				percentMuitoAlto = (QTDOrdemLIB_AGMT_SemMatRiscoMuitoAlto / QTDOrdemLIB_AGMT_SemMat * 100).toFixed(2);
			}

			var percentAlto = 0;
			if (QTDOrdemLIB_AGMT_SemMatRiscoAlto === 0) {
				percentAlto = 0;
			} else {
				percentAlto = (QTDOrdemLIB_AGMT_SemMatRiscoAlto / QTDOrdemLIB_AGMT_SemMat * 100).toFixed(2);
			}

			var percentMedio = 0;
			if (QTDOrdemLIB_AGMT_SemMatRiscoMedio === 0) {
				percentMedio = 0;
			} else {
				percentMedio = (QTDOrdemLIB_AGMT_SemMatRiscoMedio / QTDOrdemLIB_AGMT_SemMat * 100).toFixed(2);
			}

			var percentBaixo = 0;
			if (QTDOrdemLIB_AGMT_SemMatRiscoBaixo === 0) {
				percentBaixo = 0;
			} else {
				percentBaixo = (QTDOrdemLIB_AGMT_SemMatRiscoBaixo / QTDOrdemLIB_AGMT_SemMat * 100).toFixed(2);
			}
			// Inicio - Marcell Abreu - 10/08/2020
			var percentGRN = 0;
			if (QTDOrdemLIB_AGMT_SemMatRiscoGRN === 0) {
				percentGRN = 0;
			} else {
				percentGRN = (QTDOrdemLIB_AGMT_SemMatRiscoGRN / QTDOrdemLIB_AGMT_SemMat * 100).toFixed(2);
			}
			// Fim - Marcell Abreu - 10/08/2020
			var arrayObject = [
				// Inicio - Marcell Abreu - 10/08/2020
				{
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					title: this.getView().getModel("i18n").getResourceBundle().getText("ttlGRN"),
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					quantity: parseInt(QTDOrdemLIB_AGMT_SemMatRiscoGRN, 0),
					color: "None",
					percentage: percentGRN,
					// Início - Raphael Barros (C0615451) - 09.02.2021 - Identificador de risco CMA
					IdStatus: 6
						// Fim - Raphael Barros (C0615451) - 09.02.2021 - Identificador de risco CMA
				},
				// Fim - Marcell Abreu - 10/08/2020
				{
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					title: this.getView().getModel("i18n").getResourceBundle().getText("ttlEmerg"),
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					quantity: parseInt(QTDOrdemLIB_AGMT_SemMatRiscoEmergencial, 0),
					color: "None",
					percentage: percentEmergencial,
					// Início - Raphael Barros (C0615451) - 09.02.2021 - Identificador de risco CMA
					IdStatus: 5
						// Fim - Raphael Barros (C0615451) - 09.02.2021 - Identificador de risco CMA
				}, {
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					title: this.getView().getModel("i18n").getResourceBundle().getText("ttlMA"),
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					quantity: parseInt(QTDOrdemLIB_AGMT_SemMatRiscoMuitoAlto, 0),
					color: "Error",
					percentage: percentMuitoAlto,
					// Início - Raphael Barros (C0615451) - 09.02.2021 - Identificador de risco CMA
					IdStatus: 4
						// Fim - Raphael Barros (C0615451) - 09.02.2021 - Identificador de risco CMA
				}, {
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					title: this.getView().getModel("i18n").getResourceBundle().getText("ttlAlto"),
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					quantity: parseInt(QTDOrdemLIB_AGMT_SemMatRiscoAlto, 0),
					color: "Information",
					percentage: percentAlto,
					// Início - Raphael Barros (C0615451) - 09.02.2021 - Identificador de risco CMA
					IdStatus: 3
						// Fim - Raphael Barros (C0615451) - 09.02.2021 - Identificador de risco CMA
				}, {
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					title: this.getView().getModel("i18n").getResourceBundle().getText("ttlMedio"),
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					quantity: parseInt(QTDOrdemLIB_AGMT_SemMatRiscoMedio, 0),
					color: "Warning",
					percentage: percentMedio,
					// Início - Raphael Barros (C0615451) - 09.02.2021 - Identificador de risco CMA
					IdStatus: 2
						// Fim - Raphael Barros (C0615451) - 09.02.2021 - Identificador de risco CMA
				}, {
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					title: this.getView().getModel("i18n").getResourceBundle().getText("ttlBaixo"),
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					quantity: parseInt(QTDOrdemLIB_AGMT_SemMatRiscoBaixo, 0),
					color: "Success",
					percentage: percentBaixo,
					// Início - Raphael Barros (C0615451) - 09.02.2021 - Identificador de risco CMA
					IdStatus: 1
						// Fim - Raphael Barros (C0615451) - 09.02.2021 - Identificador de risco CMA
				}
			];

			this.getView().getModel().setProperty("/orderMaintenanceCardWithoutMaterialProgressBarCount", QTDOrdemLIB_AGMT_SemMat);
			this.getView().getModel().setProperty("/orderMaterialObj", arrayObject);
			this.getView().byId("orderMaintenanceCardWithoutMaterial").setBusy(false);

		},
		// Fim - Raphael Barros (C0615451) - 09/07/2020 - Nova recuperação dos contadores do dashboard

		// Inicio - Gabriel Aquino (C0621885) - 04/11/2020 - Navegação de retorno das aplicações.
		checkReturnNavigation: function () {
			var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);
			var filtersBeforeNavigation = oStorage.get("filtersBeforeNavigation");
			// Se existe, então se trata de um retorno de uma navegação para outra aplicação
			// Início - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios nos cards
			// Recupera o model de filtros, e seta com os valores recuperados
			var oModelFilter = this.getView().getModel("filterDashboard");

			if (filtersBeforeNavigation) {
				var objFilters = JSON.parse(decodeURI(filtersBeforeNavigation));
				// Deleta do storage
				oStorage.remove("filtersBeforeNavigation");
				// Início - Ricardo Ferreira - (C0622403) - 18/11/2020 - Navegação entre aplicações.
				oModelFilter.setData({
					TipoOrdem: []
				});
				// Fim - Ricardo Ferreira - (C0622403) - 18/11/2020 - Navegação entre aplicações.
				oModelFilter.setData(objFilters);
				//this.onSearch();
				//this.getView().byId("demoGrid").setVisible(true);
			}
			// Inicio - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios nos cards
			var filterUserStatusNavigation = oStorage.get("filterUserStatusNavigation");
			if (filterUserStatusNavigation) {
				var objFilterUserStatusNavigation = JSON.parse(decodeURI(filterUserStatusNavigation));
				oStorage.remove("filterUserStatusNavigation");
				oModelFilter.setProperty("/UserStatus", objFilterUserStatusNavigation.UserStatus);
				oModelFilter.setProperty("/UserStatusList", objFilterUserStatusNavigation.UserStatusList);
				oModelFilter.setProperty("/UserStatusChart", objFilterUserStatusNavigation.UserStatusChart);
				oModelFilter.setProperty("/CenterPlanningGroupComboBoxselectedKey", objFilterUserStatusNavigation.CenterPlanningGroupComboBoxselectedKey);
				oModelFilter.setProperty("/CenterPlanningGroupDateComboBoxselectedKey", objFilterUserStatusNavigation.CenterPlanningGroupDateComboBoxselectedKey);
				this.getView().byId("CenterPlanningGroupVisaoDataVencimentoList").setSelectedKey(objFilterUserStatusNavigation.CenterPlanningGroupVisaoDataVencimentoList);
			}
			if (filtersBeforeNavigation) {
				this.onSearch();
				this.getView().byId("demoGrid").setVisible(true);
			}
			// Fim - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios nos cards		
		},
		// Fim - Gabriel Aquino (C0621885) - 04/11/2020 - Navegação de retorno das aplicações.
		filtroRiscoCMA: function (filters, IdStatus) {
			switch (IdStatus) {
			case 1:
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 1));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Baixo"));
				break;
			case 2:
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 2));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Médio"));
				break;
			case 3:
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 3));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Alto"));
				break;
			case 4:
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 4));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Muito Alto"));
				break;
			case 5:
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 5));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Emergencial"));
				break;
			case 6:
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 6));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));
				break;
			}
			return filters;
		},
		//Inicio - Ricardo Ferreira - (C0622403) - 11/09/2023 - Inclusão da navegação totalde ordens e sem vpts (Task 975350 e 1055744)
		onPressRiskAGMTCount: function (oEvent) {
			this.getView().setBusy(true);
			
			var objKeys = this.getObjWithKeys(),
				objParams = {};
			var filters;
			var comboBox = this.getView().byId("CenterPlanningGroupOrderMaintenanceCardChart"),
				comboBoxSelectedKey = comboBox.getSelectedKey();
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			var filterModel = this._getModelFilter(),
				UserStatusList = filterModel.getProperty("/UserStatusChart");
				
			if (comboBoxSelectedKey === "TODOS") {
				filters = this.getFilters();
			} else {
				filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey);
			}

			objParams = {
				"cardTitle": i18nModel.getText("cardTitleOrdManVisRiscCart"),
				"filters": filters,
				"formFiltersDashboard": [{
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblTotal"),

					"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyTotal")]
				}]
			};
			if (UserStatusList && UserStatusList.length > 0) {
				UserStatusList = this.getKeyFromObjFilters(UserStatusList);
				objParams.filters = filters.concat(this.createArrayObjFilters(UserStatusList, "TxtStatusUsuario", true));
				objParams.formFiltersDashboard.push({
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
					"key": UserStatusList
				});
			}

			objParams.formFiltersDashboard.push({
				"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
				"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
						this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
					]
			});

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);
			this.crossAppNavigation(objParams, "OrderList");
		},
		onPressWithOutVPTSCount: function (oEvent) {
			this.getView().setBusy(true);

			var objKeys = this.getObjWithKeys(),
				objParams = {};
			var filters;
			var comboBox = this.getView().byId("CenterPlanningGroupOrderMaintenanceCardChart"),
				comboBoxSelectedKey = comboBox.getSelectedKey();
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			var filterModel = this._getModelFilter(),
				UserStatusList = filterModel.getProperty("/UserStatusChart");
			if (comboBoxSelectedKey === "TODOS") {
				filters = this.getFilters();
			} else {
				filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey);
			}
			objParams = {
				"cardTitle": i18nModel.getText("cardTitleOrdManVisRiscCart"),
				"filters": filters,
				"formFiltersDashboard": [{
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblSemVPTS"),
					"key": [this.getView().getModel("i18n").getResourceBundle().getText("keySemVPTS")]
				}]
			};
			UserStatusList = [this.getView().getModel("i18n").getResourceBundle().getText("keySemVPTS"),
				this.getView().getModel("i18n").getResourceBundle().getText("keyAGAR")];
			//objParams.filters.concat();
			var aTemp = [];
			aTemp.push(new Filter("TxtStatusUsuario", FilterOperator.NotContains, "VPTS"));
			aTemp.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, 
				this.getView().getModel("i18n").getResourceBundle().getText("keyAGAR")));
			var andFilter = new Filter({
				filters: aTemp,
				and: true
			});
			objParams.filters = objParams.filters.concat(andFilter);
			objParams.formFiltersDashboard.push({
				"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
				"key": UserStatusList
			});
				
			objParams.formFiltersDashboard.push({
				"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
				"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
						this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
					]
			});
			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);
			this.crossAppNavigation(objParams, "OrderList");
		}
		//Fim - Ricardo Ferreira - (C0622403) - 11/09/2023 - Inclusão da navegação totalde ordens e sem vpts (Task 975350 e 1055744)
	});
});