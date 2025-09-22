sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"./Base",
	"./Formatter",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/m/MessageToast",
	"sap/ui/integration/widgets/Card",
	"sap/ui/model/Sorter",
	"sap/ui/model/resource/ResourceModel"
], function (JSONModel, Base, Formatter, Filter, FilterOperator, MessageToast, Card, Sorter, ResourceModel) {
	"use strict";

	return Base.extend("PlannerDashboard.OM-Cockpit-PlannerDashboard.controller.Dashboard", {
		formatter: Formatter,

		/*
		 * Set the JSON model and start the progress bar model with default values.
		 */
		onInit: function () {
			var oModel = new JSONModel();
			this.getView().setModel(oModel);
			//	this.setProgressBarObj();

			// set i18n model on view
			var i18nModel = new ResourceModel({
				bundleName: "PlannerDashboard.OM-Cockpit-PlannerDashboard.i18n.i18n"
			});
			this.getView().setModel(i18nModel, "i18n");
			this.oBundle = this.getView().getModel("i18n").getResourceBundle();
			// Início - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem Task 356538
			this.initTipoOrdemModel();
			// Fim - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem Task 356538

			// Início - Gabriel Aquino (C0621885) - 03/11/2021 - Inclusão do campo Tipo da Ordem.
			this.initTipoNotaModel();
			// Fim - Gabriel Aquino (C0621885) - 03/11/2021 - Inclusão do campo Tipo da Ordem.
			// Início - Ricardo Ferreira - (C0622403) - 18/11/2020 - Navegação entre aplicações.
			this.getOwnerComponent().getModel("filterDashboard").setData({
				TipoOrdem: [],
				TipoNota: []
			});
			// Fim - Ricardo Ferreira - (C0622403) - 18/11/2020 - Navegação entre aplicações.
		},

		onBeforeRendering: function () {
			this.fetchingVariantsDefault();
			this.setChartModel();
			this.setOrderDateObj();
			// Início - Gabriel Aquino - C0621885 - 30/09/2022 - Definindo valores default nos cards com status usuario.
			this.setDefaultUserStatus();
			// Fim - Gabriel Aquino - C0621885 - 30/09/2022 - Definindo valores default nos cards com status usuario.
		},
		// Inicio - Raphael Barros (C0615451) - 26.11.2020 - Navegação de retorno das aplicações
		onAfterRendering: function () {
			this.checkReturnNavigation();
		},
		// Fim - Raphael Barros (C0615451) - 26.11.2020 - Navegação de retorno das aplicações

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
				Status: this.getView().getModel("i18n").getResourceBundle().getText("statusMAlto"),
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
		 * Initialize the order date model with the title, quantity, color and percentage.
		 */
		setOrderDateObj: function (qtd) {
			var obj = [{
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlSemData"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "None",
				percentage: 0
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlVencidos"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "Error",
				percentage: 0
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlAteDias"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "Warning",
				percentage: 0
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlAposDias"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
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
			// Fim - Ricardo Ferreira (C0622403) - 15/07/2022 - Seleção do combobox mantida apos navegação

			this.getView().byId("newStatusInfo").setVisible(false);
			/* Raphael Barros - Inicio - 28.08.2020 - Ajuste do posicionamento dos cards (TASK 99422) */
			this.getView().byId("ativoCriticoInfo").setVisible(false);
			/* Raphael Barros - Fim - 28.08.2020 - Ajuste do posicionamento dos cards (TASK 99422) */
			this.getView().byId("newStatusTile").setBusy(true);
			this.getView().byId("noOrderInfo").setVisible(false);
			//	this.getView().byId("noOrderTile").setBusy(true);
			this.getView().byId("noteMaintenanceCardProgressBar").setBusy(true);
			this.getView().byId("orderMaintenanceCardExpireDate").setBusy(true);
			this.getView().byId("orderMaintenanceCardChart").setBusy(true);

			// Início - Marcell Abreu (C0615452) - 07/07/2020 - Bloqueio tela de parâmetros ao pesquisar
			this.getView().byId("filterBar").setBusy(true);
			// Fim - Marcell Abreu (C0615452) - 07/07/2020 - Bloqueio tela de parâmetros ao pesquisar

			var filterModel = this._getModelFilter(),
				centerList = filterModel.getProperty("/CenterPlanningGroup");

			// Início - Marcell Abreu (C0615452) - 07/07/2020 - Bloqueio tela de parâmetros ao pesquisar
			//Inclui opção "Todos" no combobox
			var comboCenterList = centerList.slice();
			comboCenterList.unshift({
				key: 'TODOS',
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				text: this.getView().getModel("i18n").getResourceBundle().getText("txtAll")
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
			});
			filterModel.setProperty("/CenterPlanningGroupComboBox", comboCenterList); // Popula o combobox do Centro de Planejamento
			//filterModel.setProperty("/CenterPlanningGroupComboBox", centerList); // Popula o combobox do Centro de Planejamento
			// Fim - Marcell Abreu (C0615452) - 07/07/2020 - Bloqueio tela de parâmetros ao pesquisar

			var comboBox = this.getView().byId("CenterPlanningGroupVisaoDataVencimento");
			// Início - Ricardo Ferreira (C0622403) - 15/07/2022 - Seleção do combobox mantida apos navegação
			if (comboBox.getSelectedKey() === "" || onButtonPress) {
				comboBox.setSelectedKey(comboCenterList[0].key); // Seleciona o primeiro centro do card de progresso
			}

			var comboBoxList = this.getView().byId("CenterPlanningGroupVisaoDataVencimentoList");
			if (comboBoxList.getSelectedKey() === "" || onButtonPress) {
				comboBoxList.setSelectedKey(comboCenterList[0].key); // Seleciona o primeiro centro do card da lista
			}

			var comboBoxChart = this.getView().byId("CenterPlanningGroupOrderMaintenanceCardChart");
			if (comboBoxChart.getSelectedKey() === "" || onButtonPress) {
				comboBoxChart.setSelectedKey(comboCenterList[0].key); // Seleciona o primeiro centro do Card Chart	
			}
			// Fim - Ricardo Ferreira (C0622403) - 15/07/2022 - Seleção do combobox mantida apos navegação

			// Início - Marcell Abreu (C0615452) - 09/07/2020 - Tratamento na requisição de contadores dos cards
			/*this.noteMaintenanceCount();
			this.noteMaintenanceStatusAsNewCount();
			this.noteMaintenanceNoOrderAssociatedCount();
			this.noteMaintenanceOnTimeProgressBar();
			this.orderMaintenanceChartRiskAGMT(); // Card Gráfico: Ordens de manutenção (Visão por Risco da Caretira - AGMT)
			this.orderMaintenanceProgressBarDueDate(); // Card Barras de Progresso: Ordens com por Data de Vencimento*/
			this.loadCardCounts();
			// Fim - Marcell Abreu (C0615452) - 09/07/2020 - Tratamento na requisição de contadores dos cards

			this.noteMaintenanceOnTimeList();
			this.orderMaintenanceExpireDateRegisters(); // Card Lista: Ordens por Data de Vencimento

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

				this.getView().byId("demoGrid").setVisible(true);
			} else {
				if (input) {
					input.setValueState(sap.ui.core.ValueState.Error);
				}

				// Início - Gabriel Aquino - (C0621885) - 04/11/2020 - Apontamento de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgCntPlan"));
				// Fim - Gabriel Aquino - (C0621885) - 04/11/2020 - Apontamento de texto i18n.
			}
		},

		//----------------------------------------------------------------------------------------------------//
		// Inicio - Marcell Abreu (C0615452) - 09/07/2020 - Tratamento na requisição de contadores dos cards  //
		//----------------------------------------------------------------------------------------------------//
		loadCardCounts: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();
			// Início - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem Task 356538
			// Início - Gabriel Aquino (C0621885) - 04/11/2021 - Inclusão do campo Tipo da nota.	
			var _ = undefined;
			// Fim - Gabriel Aquino (C0621885) - 04/11/2021 - Inclusão do campo Tipo da nota.	
			//var oDataFilters = this.getFilters(true);
			// Inicio - Ricardo Ferreira - (C0622403) - 19/11/2021 - Correção da Navegação do dashboard
			var oDataFilters = this.getFilters(true, _, false, true); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB
			// Fim - Ricardo Ferreira - (C0622403) - 19/11/2021 - Correção da Navegação do dashboard
			// Fim - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem Task 356538
			var context = this;

			//Zera contadores
			jModel.setProperty("/orderMaintenanceCountCardExpireDateList", 0);
			jModel.setProperty("/noteMaintenanceCount", 0);
			jModel.setProperty("/noteMaintenanceStatusAsNewCount", 0);
			jModel.setProperty("/noteMaintenanceNoOrderAssociatedCount", 0);
			jModel.setProperty("/orderMaintenanceCountCardExpireDate", 0);
			jModel.setProperty("/notMaintenanceOnDateCount", 0);
			jModel.setProperty("/notMaintenanceOnDateProgressBarCount", 0);
			jModel.setProperty("/orderMaintenanceChartRiskAGMTCount", 0);

			context.setProgressBarOrder(0, 0, 0, 0, 0, 0);
			context.setChartData(0, 0, 0, 0, 0, 0, 0, 0);
			context.setProgressBarNote(0, 0, 0, 0);
			context.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setVisible(false);
			// Inicio - Raphael Barros (C0615451) - 11.09.2020 - Ajustar posicionamento dos cards (TASK 99422)
			var select =
				"Mandante,QTDNotas,QTDNotaStatusNovo,QTDNotaAceitaSemOM,QTDNotaNoPrazo,QTDNotaVencida,QTDNotasGRN,QTDNotaStatusNovoGRN";
			// Fim - Raphael Barros (C0615451) - 11.09.2020 - Ajustar posicionamento dos cards (TASK 99422)

			// Início - Gabriel Aquino - (C0621885) 03/11/2021 - Inclusão do campo Tipo da Nota.
			var serviceLanguage = this.getLanguageServices();
			var oDataFiltersDashPlanNotaListaSet = this.getFilters(true, _, false, true); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB
			//oDataFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			oDataFiltersDashPlanNotaListaSet.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			// Fim - Gabriel Aquino - (C0621885) 03/11/2021 - Inclusão do campo Tipo da Nota.

			//Obtenção de dados de Notas
			oModel.read("/DashPlanNotaSet", {
				filters: oDataFiltersDashPlanNotaListaSet,
				urlParameters: {
					"$select": select
				},
				success: function (odata, response) {
					var map = odata.results[0];
					if (map) {
						jModel.setProperty("/noteMaintenanceCount", map.QTDNotas);
						jModel.setProperty("/noteMaintenanceStatusAsNewCount", map.QTDNotaStatusNovo);
						jModel.setProperty("/noteMaintenanceNoOrderAssociatedCount", map.QTDNotaAceitaSemOM);
						jModel.setProperty("/notMaintenanceOnDateProgressBarCount", map.QTDNotaStatusNovo);
						jModel.setProperty("/notMaintenanceOnDateCount", map.QTDNotaStatusNovo);
						// Inicio - Raphael Barros (C0615451) - 11.09.2020
						// Inicio INC02808883 - Marcell Abreu (C0615452) - 08.07.2024
						jModel.setProperty("/notMaintenanceAtivoCriticoCount", map.QTDNotaStatusNovoGRN);
						// Fim INC02808883 - Marcell Abreu (C0615452) - 08.07.2024
						context.setProgressBarNote(map.QTDNotas, map.QTDNotaNoPrazo, map.QTDNotaVencida, map.QTDNotaStatusNovoGRN);
						// Fim - Raphael Barros (C0615451) - 11.09.2020
					}
					context.getView().byId("noteMaintenanceCardProgressBar").setBusy(false);
					context.getView().byId("newStatusTile").setBusy(false);
					//context.getView().byId("noOrderTile").setBusy(false);
					context.getView().byId("newStatusInfo").setVisible(true);
					/* Raphael Barros - Inicio - 28.08.2020 - Ajuste do posicionamento dos cards (TASK 99422) */
					context.getView().byId("ativoCriticoInfo").setVisible(true);
					/* Raphael Barros - Fim - 28.08.2020 - Ajuste do posicionamento dos cards (TASK 99422) */
					context.getView().byId("noOrderInfo").setVisible(true);

					//Início - Gabriel Aquino - C0621885 - 27/09/2022 - Definindo valores default nos cards com status usuario.
					//Busca geral considerando filtros default dos status usuario.
					//Navegação de retorno das aplicações com status dos usuarios no card.
					// context.onPressButtonOrderProgressBar();
					// context.onPressButtonOrderOrderMaintenanceCardChart();
					//Fim - Gabriel Aquino - C0621885 - 27/09/2022 - Definindo valores default nos cards com status usuario.
				},
				error: function (response) {
					// Início - Gabriel Aquino - (C0621885) - 04/11/2020 - Ampontamento de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgDadNot"));
					// Fim - Gabriel Aquino - (C0621885) - 04/11/2020 - Ampontamento de texto i18n.
				}
			});

			select =
				//"Mandante,QTDOrdem,SLAOrdem,QTDOrdemRiscoBaixo,QTDOrdemRiscoMedio,QTDOrdemRiscoAlto,QTDOrdemRiscoMuitoAlto,QTDOrdemRiscoEmergencial,QTDOrdemRiscoSemClassif,QTDOrdemSemData,QTDOrdemVencida,QTDOrdemAteSLA,QTDOrdemAposSLA";
				"Mandante,QTDOrdem,SLAOrdem,QTDOrdemRiscoBaixo,QTDOrdemRiscoMedio,QTDOrdemRiscoAlto,QTDOrdemRiscoMuitoAlto,QTDOrdemRiscoEmergencial,QTDOrdemRiscoGRN,QTDOrdemRiscoSemClassif,QTDOrdemSemData,QTDOrdemVencida,QTDOrdemAteSLA,QTDOrdemAposSLA";

			//Inicio - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços
			var serviceLanguage = this.getLanguageServices();
			// Início - Ricardo Ferreira - (C0622403) - 04/08/2021 - Inclusão do campo Tipo Ordem Task 356538
			var oDataFiltersDashPlanOrdemSet = this.getFilters(true, _, _, false); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB
			oDataFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			oDataFiltersDashPlanOrdemSet.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			//Fim - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços

			// Início - Gabriel Aquino - C0621885 - Resolução do erro do serviço sendo chamado 2X.
			this.onPressButtonOrderProgressBar();
			this.onPressButtonOrderOrderMaintenanceCardChart();

			this.getView().byId("filterBar").setBusy(false);
			// Fim - Gabriel Aquino - C0621885 - Resolução do erro do serviço sendo chamado 2X.

			//Obtenção de dados de Ordens
			// oModel.read("/DashPlanOrdemSet", {
			// 	filters: oDataFiltersDashPlanOrdemSet,
			// 	urlParameters: {
			// 		"$select": select
			// 	},
			// 	success: function (odata, response) {
			// 		// Fim - Ricardo Ferreira - (C0622403) - 04/08/2021 - Inclusão do campo Tipo Ordem Task 356538
			// 		var map = odata.results[0];
			// 		if (map) {
			// 			context.setProgressBarOrder(map.QTDOrdem, map.QTDOrdemSemData, map.QTDOrdemVencida, map.QTDOrdemAteSLA, map.QTDOrdemAposSLA,
			// 				map.SLAOrdem);
			// 			context.setChartData(map.QTDOrdem,
			// 							 map.QTDOrdemRiscoBaixo == 0 ? null : map.QTDOrdemRiscoBaixo, 
			// 							 map.QTDOrdemRiscoMedio == 0 ? null : map.QTDOrdemRiscoMedio,
			// 							 map.QTDOrdemRiscoAlto == 0 ? null : map.QTDOrdemRiscoAlto,
			// 							 map.QTDOrdemRiscoMuitoAlto == 0 ? null : map.QTDOrdemRiscoMuitoAlto,
			// 							 map.QTDOrdemRiscoEmergencial == 0 ? null : map.QTDOrdemRiscoEmergencial,
			// 							 map.QTDOrdemRiscoGRN == 0 ? null : map.QTDOrdemRiscoGRN, // Marcell Abreu (C0615452) - 07/08/2020 - Inclusão Campo GRN  (Task 93141)		
			// 							 map.QTDOrdemRiscoSemClassif == 0 ? null : map.QTDOrdemRiscoSemClassif);
			// 			jModel.setProperty("/orderMaintenanceChartRiskAGMTCount", map.QTDOrdem);
			// 			jModel.setProperty("/orderMaintenanceCountCardExpireDate", map.QTDOrdem);

			// 			if (!map.SLAOrdem) {
			// 				context.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setText(context.oBundle.getText("errorMsgOrderSLA"));
			// 			}

			// 			//	} else {
			// 			//		context.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setText(context.oBundle.getText("errorMsgOrderData"));
			// 			//		context.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setType("Warning");
			// 			//		context.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setVisible(true);
			// 		}
			// 		context.getView().byId("orderMaintenanceCardExpireDate").setBusy(false);
			// 		context.getView().byId("orderMaintenanceCardChart").setBusy(false);
			// 		context.getView().byId("filterBar").setBusy(false);
			// 		// Inicio - Ricardo Ferreira (C0622403) - 01.07.2022 - Navegação de retorno das aplicações com status dos usuarios no card
			// 		context.onPressButtonOrderProgressBar();
			// 		context.onPressButtonOrderOrderMaintenanceCardChart();
			// 		// Fim - Ricardo Ferreira (C0622403) - 01.07.2022 - Navegação de retorno das aplicações com status dos usuarios no card

			// 	},
			// 	error: function (response) {
			// 		MessageToast.show(context.oBundle.getText("errorMsgOrderData")); //"Não foi possível obter dados de Ordens
			// 		context.getView().byId("filterBar").setBusy(false);
			// 	}
			// });
		},
		setProgressBarNote: function (QTDNotaStatusNovo, QTDNotaNoPrazo, QTDNotaVencida, QTDNotaStatusNovoGRN) {
			// Inicio - Raphael Barros (C0615451) - 11.09.2020 - Ajustar posicionamento dos cards (TASK 99422)
			var percentNoPrazo = 0,
				percentVencido = 0,
				percentAtivoCritico = 0;
			// Fim - Raphael Barros (C0615451) - 11.09.2020 - Ajustar posicionamento dos cards (TASK 99422)

			if (QTDNotaStatusNovo) {
				percentNoPrazo = (QTDNotaNoPrazo / QTDNotaStatusNovo * 100);
				percentVencido = (QTDNotaVencida / QTDNotaStatusNovo * 100);
				// Inicio - Raphael Barros (C0615451) - 11.09.2020 - Ajustar posicionamento dos cards (TASK 99422)
				percentAtivoCritico = (QTDNotaStatusNovoGRN / QTDNotaStatusNovo * 100);
				// FIm - Raphael Barros (C0615451) - 11.09.2020 - Ajustar posicionamento dos cards (TASK 99422)
			}

			var noteObj = [{
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlNoPrazo"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: QTDNotaNoPrazo,
				color: "Success",
				percentage: percentNoPrazo.toFixed(2)
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlVencidos"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: QTDNotaVencida,
				color: "Error",
				percentage: percentVencido.toFixed(2)
			}];
			this.getView().getModel().setProperty("/noteProgressObj", noteObj);
		},
		setProgressBarOrder: function (QTDOrdem, QTDOrdemSemData, QTDOrdemVencida, QTDOrdemAteSLA, QTDOrdemAposSLA, SLAOrdem) {
			var percentSemData = 0,
				percentVencida = 0,
				percentAteSLA = 0,
				percentAposSLA = 0;

			if (QTDOrdem) {
				percentSemData = (QTDOrdemSemData * 100) / QTDOrdem;
				percentVencida = (QTDOrdemVencida * 100) / QTDOrdem;
				percentAteSLA = (QTDOrdemAteSLA * 100) / QTDOrdem;
				percentAposSLA = (QTDOrdemAposSLA * 100) / QTDOrdem;
			}

			var orderObj = [{
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlSemData"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: QTDOrdemSemData,
				color: "None",
				percentage: percentSemData.toFixed(2),
				sla: SLAOrdem // Marcell Abreu - 08/07/2021 - Navigation Error from expiration date card
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlVencidosOM"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: QTDOrdemVencida,
				color: "Error",
				percentage: percentVencida.toFixed(2),
				sla: SLAOrdem // Marcell Abreu - 08/07/2021 - Navigation Error from expiration date card
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlAte") + " " + SLAOrdem + " " +
					this.getView().getModel("i18n").getResourceBundle().getText("ttlDias"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: QTDOrdemAteSLA,
				color: "Warning",
				percentage: percentAteSLA.toFixed(2),
				sla: SLAOrdem // Marcell Abreu - 08/07/2021 - Navigation Error from expiration date card
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlApos") + " " + SLAOrdem + " " +
					this.getView().getModel("i18n").getResourceBundle().getText("ttlDias"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: QTDOrdemAposSLA,
				color: "Success",
				percentage: percentAposSLA.toFixed(2),
				sla: SLAOrdem // Marcell Abreu - 08/07/2021 - Navigation Error from expiration date card
			}];

			this.getView().getModel().setProperty("/orderDateObj", orderObj);
		},
		setChartData: function (QTDOrdem, QTDOrdemRiscoBaixo, QTDOrdemRiscoMedio, QTDOrdemRiscoAlto, QTDOrdemRiscoMuitoAlto,
			QTDOrdemRiscoEmergencial,
			QTDOrdemRiscoGRN, // Marcell Abreu (C0615452) - 07/08/2020 - Inclusão Campo GRN  (Task 93141)
			QTDOrdemRiscoSemClassif) {
			/*	if (QTDOrdemRiscoBaixo == "0") {
				QTDOrdemRiscoBaixo = null;
			}
			if (QTDOrdemRiscoMedio == "0") {
				QTDOrdemRiscoMedio = null;
			}
			if (QTDOrdemRiscoAlto == "0") {
				QTDOrdemRiscoAlto = null;
			}
			if (QTDOrdemRiscoMuitoAlto == "0") {
				QTDOrdemRiscoMuitoAlto = null;
			}
			if (QTDOrdemRiscoEmergencial == "0") {
				QTDOrdemRiscoEmergencial = null;
			}
			if (QTDOrdemRiscoSemClassif == "0") {
				QTDOrdemRiscoSemClassif = null;
			}
*/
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
				// Início - Marcell Abreu (C0615452) - 07/08/2020 - Inclusão Campo GRN  (Task 93141)
				{
					//Status: "GRN", (c0623035 - Renomear GRN para ATCR)
					Status: "ATCR",
					Quantity: parseInt(QTDOrdemRiscoGRN, 0),
					// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
					IdStatus: 6
						// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				},
				// Fim - Marcell Abreu (C0615452) - 07/08/2020 - Inclusão Campo GRN  (Task 93141)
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

		},
		//----------------------------------------------------------------------------------------------------//
		// Fim - Marcell Abreu (C0615452) - 09/07/2020 - Tratamento na requisição de contadores dos cards     //
		//----------------------------------------------------------------------------------------------------//

		/*
		 * Initialize the progressbar model with the title, quantity, color and percentage.
		 */
		setProgressBarObj: function () {

			var noteObj = [{
				title: "No prazo",
				quantity: 0,
				color: "Success",
				percentage: 0,
				event: "navigationTile($event, 'onTime')"
			}, {
				title: "Vencidos",
				quantity: 0,
				color: "Error",
				percentage: 0,
				event: "navigationTile($event, 'noteExpired')"
			}];

			var orderObj = [{
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlSemData"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "None",
				percentage: 0,
				event: "navigationTile($event, 'withoutDate')"
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlVencidosOM"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "Error",
				percentage: 0,
				event: "navigationTile($event, 'orderExpired')"
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlAte21D"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "Warning",
				percentage: 0,
				event: "navigationTile($event, 'until21Days')"
			}, {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				title: this.getView().getModel("i18n").getResourceBundle().getText("ttlApos21D"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				quantity: 0,
				color: "Success",
				percentage: 0,
				event: "navigationTile($event, 'after21Days')"
			}];

			this.getView().getModel().setProperty("/noteProgressObj", noteObj);
			this.getView().getModel().setProperty("/orderProgressObj", orderObj);
		},

		/*
		 * Count the number of registers in NotaManutencaoSet.
		 */
		noteMaintenanceCount: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters(true); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

			var path = "/NotaManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					jModel.setProperty("/noteMaintenanceCount", odata);
				}
			});
		},

		/*
		 * Count the number of registers in NotaManutencaoSet where status is new.
		 */
		noteMaintenanceStatusAsNewCount: function () {
			var tile = this.getView().byId("newStatusTile");
			var info = this.getView().byId("newStatusInfo");
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters(true); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB
			oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "NOVO"));

			var path = "/NotaManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					jModel.setProperty("/noteMaintenanceStatusAsNewCount", odata);
					tile.setBusy(false);
					info.setVisible(true);
				}.bind(this),
				error: function (response) {
					tile.setBusy(true);
					info.setVisible(false);
				}
			});
		},

		/*
		 * Count all the registers in NotaManutencaoSet where CodOrdem is empty.
		 */
		noteMaintenanceNoOrderAssociatedCount: function () {
			var tile = this.getView().byId("noOrderTile");
			var info = this.getView().byId("noOrderInfo");

			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters(true); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

			//Início - Raphael Barros (C0615451) - 08.02.2021 - Tradução dos status de usuário 
			oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
				"keyACTO")));
			//Fim - Raphael Barros (C0615451) - 08.02.2021 - Tradução dos status de usuário 
			oDataFilters.push(new Filter("OrdemNumero", FilterOperator.EQ, ""));

			var path = "/NotaManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					jModel.setProperty("/noteMaintenanceNoOrderAssociatedCount", odata);
					tile.setBusy(false);
					info.setVisible(true);
				},
				error: function (response) {
					tile.setBusy(true);
					info.setVisible(false);
				}
			});
		},

		/*
		 * Count all the registers in NotaManutencaoSet where status is new and days left is zero.
		 */
		noteMaintenanceProgressBarExpired: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters();
			oDataFilters.push(new Filter("DiaRestante", FilterOperator.EQ, 0));
			oDataFilters.push(new Filter("StatusUsuario", FilterOperator.EQ, "NOVO"));

			var path = "/NotaManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					jModel.setProperty("/noteProgressObj/1/quantity", odata);

					var total = jModel.getProperty("/noteMaintenanceStatusAsNewCount");
					var quantityOnTime = jModel.getProperty("/noteProgressObj/1/quantity");
					var percentageExpired = 0;

					if (total !== "0") {
						percentageExpired = Math.floor((quantityOnTime * 100) / total);
					}

					jModel.setProperty("/noteProgressObj/1/percentage", percentageExpired);
				}
			});
		},

		//////INICIO///////  Card Barras de Progresso: Notas de manutenção - Por idade - Status Novo ////////////
		noteMaintenanceOnTimeProgressBar: function () {
			var promiseNoteOnTimeCountProgressBar = this.promiseNoteOnTimeCountProgressBar();

			promiseNoteOnTimeCountProgressBar.then(function (noteCount) {
				this.getView().getModel().setProperty("/notMaintenanceOnDateCount", noteCount);

				var promiseOn = this.promiseNoteMaintenanceOnDateProgressBar(noteCount, 0, "No prazo", "Success"),
					promiseExpired = this.promiseNoteMaintenanceOnDateProgressBar(noteCount, 1, "Vencido", "Error");

				Promise.all([promiseOn, promiseExpired]).then(function (arrayObjct) {
					this.getView().getModel().setProperty("/noteProgressObj", arrayObjct);
					this.getView().byId("noteMaintenanceCardProgressBar").setBusy(false);
				}.bind(this));
			}.bind(this));
		},

		promiseNoteMaintenanceOnDateProgressBar: function (noteCount, boolExpired, title, state) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getCockpitModel(),
					oDataFilters = this.getFilters(true); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

				oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "NOVO"));
				oDataFilters.push(new Filter("Vencido", FilterOperator.EQ, boolExpired));

				var path = "/NotaManutencaoSet/$count";
				oModel.read(path, {
					filters: oDataFilters,
					success: function (odata, response) {
						var percentage = 0;

						if (odata >= 0 && noteCount > 0) {
							percentage = (odata / noteCount * 100);
						}

						resolved({
							title: title,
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

		promiseNoteOnTimeCountProgressBar: function () {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getCockpitModel(),
					oDataFilters = this.getFilters(true); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

				oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "NOVO"));

				var path = "/NotaManutencaoSet/$count";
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
		//////FIM///////  Card Barras de Progresso: Notas de manutenção - Por idade - Status Novo ////////////

		//////INICIO/////// Card Lista: Notas de manutenção - Por idade - Status Novo /////////////
		noteMaintenanceOnTimeList: function () {
			// Início - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem Task 356538
			var _ = undefined;
			var arrayFilterObj = this.getFilters(true, _, false); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB
			//var arrayFilterObj = this.getFilters(true); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB
			// Fim - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem Task 356538
			//	arrayFilterObj.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "NOVO"));

			var list = this.getView().byId("notMaintenanceOnDateList");

			// Início - Marcell Abreu (C0615452) - 27/07/2020 - Ajuste na ordenação  (Task 88874)
			var oSorter = new Sorter({
				path: "DiasEmAberto",
				descending: true
			});
			// Fim - Marcell Abreu (C0615452) - 27/07/2020 - Ajuste na ordenação  (Task 88874)

			//Inicio - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços
			var serviceLanguage = this.getLanguageServices();
			arrayFilterObj.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			//Fim - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços

			list.bindAggregation("items", {
				//path: "oModelCockpitOM_BWHANA>/NotaManutencaoSet",
				path: "oModelCockpitOM_BWHANA>/DashPlanNotaListaSet",
				template: this.getView().byId("columnListItemNoteMaintenance"),
				templateShareable: true,
				filters: arrayFilterObj,
				sorter: oSorter, // Marcell Abreu (C0615452) - 27/07/2020 - Ajuste na ordenação (Task 88874)
				length: 20
			});
		},

		//////FIM/////// Card Lista: Notas de manutenção - Por idade - Status Novo /////////////

		//////INICIO/////// Card Gráfico Pizza: Visão por risco da carteira - AGMT /////////////

		orderMaintenanceChartRiskAGMT: function (arrayFilterUserStatusObj) {
			this.getView().byId("orderMaintenanceCardChart").setBusy(true);

			var oModel = this._getModelFilter(),
				comboBoxSelectedKey = oModel.getProperty("/CenterPlanningGroupComboBoxselectedKey");

			var promiseLow = this.buildPromiseOrderMaintenanceChartRiskAGMT("Baixo", "Baixo", comboBoxSelectedKey, arrayFilterUserStatusObj);
			var promiseMedium = this.buildPromiseOrderMaintenanceChartRiskAGMT("Medio", "Médio", comboBoxSelectedKey, arrayFilterUserStatusObj);
			var promiseHigh = this.buildPromiseOrderMaintenanceChartRiskAGMT("Alto", "Alto", comboBoxSelectedKey, arrayFilterUserStatusObj);
			var promiseVeryHigh = this.buildPromiseOrderMaintenanceChartRiskAGMT("Muito Alto", "Muito Alto", comboBoxSelectedKey,
				arrayFilterUserStatusObj);
			var promiseEmerg = this.buildPromiseOrderMaintenanceChartRiskAGMT("Emergencial", "Emergencial", comboBoxSelectedKey,
				arrayFilterUserStatusObj);
			var promiseNull = this.buildPromiseOrderMaintenanceChartRiskAGMT(null, "S/classificação", comboBoxSelectedKey,
				arrayFilterUserStatusObj);

			this.orderMaintenanceChartRiskAGMTCount(comboBoxSelectedKey, arrayFilterUserStatusObj);

			Promise.all([promiseLow, promiseMedium, promiseHigh, promiseVeryHigh, promiseEmerg, promiseNull]).then(function (arrayObjct) {
				this.getView().getModel().setProperty("/orderChartObj", arrayObjct);
				this.getView().byId("orderMaintenanceCardChart").setBusy(false);
			}.bind(this));
		},

		buildPromiseOrderMaintenanceChartRiskAGMT: function (statusRisco, textoRisco, centro, arrayFilterUserStatusObj) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getCockpitModel(),
					oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro);
				// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de ID risco CMA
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
				// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de ID risco CMA

				if (arrayFilterUserStatusObj && arrayFilterUserStatusObj.length > 0) {
					oDataFilters = oDataFilters.concat(arrayFilterUserStatusObj);
				}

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
							Quantity: 0
						});
					}
				});
			}.bind(this));
		},

		orderMaintenanceChartRiskAGMTCount: function (centro, arrayFilterUserStatusObj) {
			var oModel = this.getCockpitModel(),
				oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro);

			if (arrayFilterUserStatusObj && arrayFilterUserStatusObj.length > 0) {
				oDataFilters = arrayFilterUserStatusObj.concat(oDataFilters);
			}

			var path = "/OrdemManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					this.getView().getModel().setProperty("/orderMaintenanceChartRiskAGMTCount", odata);
				}.bind(this),
				error: function () {
					this.getView().getModel().setProperty("/orderMaintenanceChartRiskAGMTCount", 0);
				}.bind(this)
			});
		},

		onPressButtonOrderOrderMaintenanceCardChart: function () {

			var oModelCockpit = this.getCockpitModel();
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

			// Inicio - Marcell Abreu (C0615452) - 09/07/2020 - Tratamento na requisição de contadores dos cards    
			var centro = oModel.getProperty("/CenterPlanningGroupComboBoxselectedKey");
			// Início - Ricardo Ferreira (C0622403) - 14/07/2022 - Tratamento na inclusão do campo TipoNota
			var _ = undefined;
			if (centro == 'TODOS') {
				//var oDataFilters = this.getFilters(true);
				var oDataFilters = this.getFilters(true, _, true, false);
			} else {
				var oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro, true, true, false);
			}
			// Fim - Ricardo Ferreira (C0622403) - 14/07/2022 - Tratamento na inclusão do campo TipoNota

			var select =
				//"Mandante,SLAOrdem, QTDOrdem,QTDOrdemRiscoBaixo,QTDOrdemRiscoMedio,QTDOrdemRiscoAlto,QTDOrdemRiscoMuitoAlto,QTDOrdemRiscoEmergencial,QTDOrdemRiscoSemClassif";
				"Mandante,QTDOrdem,QTDOrdemRiscoBaixo,QTDOrdemRiscoMedio,QTDOrdemRiscoAlto,QTDOrdemRiscoMuitoAlto,QTDOrdemRiscoEmergencial,QTDOrdemRiscoGRN,QTDOrdemRiscoSemClassif,QTDAgplSemVPTS";
			var context = this;

			context.getView().byId("orderMaintenanceCardChart").setBusy(true);

			context.getView().getModel().setProperty("/orderMaintenanceChartRiskAGMTCount", 0);
			//Início - Gabriel Aquino - C0621885 - 19/09/2023 - Adicionando links de navegação.
			context.getView().getModel().setProperty("/orderMaintenanceChartRiskSemVPTS", 0);
			//Fim - Gabriel Aquino - C0621885 - 19/09/2023 - Adicionando links de navegação.
			context.setChartData(0, 0, 0, 0, 0, 0, 0, 0);
			//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
			//if (arrayFilterObj && arrayFilterObj.length > 0) {
			oDataFilters = oDataFilters.concat(arrayFilterObj);
			//}
			//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
			//Inicio - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços
			var serviceLanguage = this.getLanguageServices();
			oDataFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			//Fim - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços

			//Obtenção de dados de Ordens
			oModelCockpit.read("/DashPlanOrdemSet", {
				filters: oDataFilters,
				urlParameters: {
					"$select": select
				},
				success: function (odata, response) {
					var map = odata.results[0];
					if (map) {
						context.setChartData(map.QTDOrdem,
							map.QTDOrdemRiscoBaixo == 0 ? null : map.QTDOrdemRiscoBaixo,
							map.QTDOrdemRiscoMedio == 0 ? null : map.QTDOrdemRiscoMedio,
							map.QTDOrdemRiscoAlto == 0 ? null : map.QTDOrdemRiscoAlto,
							map.QTDOrdemRiscoMuitoAlto == 0 ? null : map.QTDOrdemRiscoMuitoAlto,
							map.QTDOrdemRiscoEmergencial == 0 ? null : map.QTDOrdemRiscoEmergencial,
							map.QTDOrdemRiscoGRN == 0 ? null : map.QTDOrdemRiscoGRN, // Marcell Abreu (C0615452) - 07/08/2020 - Inclusão Campo GRN  (Task 93141)
							map.QTDOrdemRiscoSemClassif == 0 ? null : map.QTDOrdemRiscoSemClassif);

						context.getView().getModel().setProperty("/orderMaintenanceChartRiskAGMTCount", map.QTDOrdem);
						//Início - Gabriel Aquino - C0621885 - 19/09/2023 - Adicionando links de navegação.
						context.getView().getModel().setProperty("/orderMaintenanceChartRiskSemVPTS", map.QTDAgplSemVPTS);
						//Fim - Gabriel Aquino - C0621885 - 19/09/2023 - Adicionando links de navegação.
					}
					context.getView().byId("orderMaintenanceCardChart").setBusy(false);
				},
				error: function (response) {
					MessageToast.show(context.oBundle.getText("errorMsgOrderData")); //"Não foi possível obter dados de Ordens
				}
			});

			//this.orderMaintenanceChartRiskAGMT(arrayFilterObj);
			// Fim - Marcell Abreu (C0615452) - 09/07/2020 - Tratamento na requisição de contadores dos cards 
		},

		//////FIM/////// Card Gráfico Pizza: Visão por risco da carteira - AGMT /////////////

		//////INICIO///////  Card Barras de Progresso: Visão por data de vencimento ////////////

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
						// Início - Raphael Barros (C0615451) - 02/07/2020 - Limpeza do contador
						this.getView().getModel().setProperty("/orderMaintenanceCountCardExpireDate", 0);
						// Fim - Raphael Barros (C0615451) - 02/07/2020 - Limpeza do contador
						this.getView().getModel().setProperty("/orderDateObj", []);
						this.getView().byId("orderMaintenanceCardExpireDate").setBusy(false);
						// Início - Marcell Abreu (C0615452) - 07/07/2020 - Bloqueio tela de parâmetros ao pesquisar
						this.getView().byId("filterBar").setBusy(false);
						// Fim - Marcell Abreu (C0615452) - 07/07/2020 - Bloqueio tela de parâmetros ao pesquisar
						// Início - Gabriel Aquino (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setText((this.getView().getModel("i18n").getResourceBundle()
							.getText("txtSLAcntInfo")));
						// Fim - Gabriel Aquino (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setType("Warning");
						this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setVisible(true);
					}
				}.bind(this), function (param) {
					this.getView().getModel().setProperty("/orderDateObj", []);
					this.getView().byId("orderMaintenanceCardExpireDate").setBusy(false);
					// Início - Gabriel Aquino (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setText((this.getView().getModel("i18n").getResourceBundle().getText(
						"txtError")));
					// Fim - Gabriel Aquino (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setType("Error");
					this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setVisible(true);
				});
			}

		},

		getSLACenter: function (Centro) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getCockpitModel();

				var oDataFilters = [new Filter("IWERK", FilterOperator.EQ, Centro)];

				var path = "/FiltroSlaSet";
				oModel.read(path, {
					filters: oDataFilters,
					success: function (odata, response) {
						// Início - Raphael Barros (C0615451) - 02/07/2020 - Tratamento para evitar erro na referência
						if (odata.results[0]) {
							resolved(odata.results[0].SLAORDER);
						} else {
							resolved(null);
						}
						// Fim - Raphael Barros (C0615451) - 02/07/2020 - Tratamento para evitar erro na referência
					}.bind(this),
					error: function () {
						// Início - Raphael Barros (C0615451) - 02/07/2020 - Tratamento para evitar erro na referência
						//rejected("-1");
						resolved(null);
						// Fim - Raphael Barros (C0615451) - 02/07/2020 - Tratamento para evitar erro na referência
					}
				});
			}.bind(this));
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
							// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
							title: this.getView().getModel("i18n").getResourceBundle().getText("ttlError"),
							// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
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

			// Inicio - Marcell Abreu (C0615452) - 09/07/2020 - Tratamento na requisição de contadores dos cards 
			var oModelCockpit = this.getCockpitModel();
			var UserStatusList = oModel.getProperty("/UserStatusList"),
				centro = oModel.getProperty("/CenterPlanningGroupDateComboBoxselectedKey");
			// Início - Ricardo Ferreira (C0622403) - 14/07/2022 - Tratamento na inclusão do campo TipoNota
			var _ = undefined;
			if (centro == 'TODOS') {
				var oDataFilters = this.getFilters(true, _, true, false);
				this.slaOrdem = 21; // Valor fixado temporariamente
			} else {
				var oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro, true, true, false);
				this.slaOrdem = 21; // Valor fixado temporariamente
			}
			// Fim - Ricardo Ferreira (C0622403) - 14/07/2022 - Tratamento na inclusão do campo TipoNota

			var select = "Mandante,QTDOrdem,QTDOrdemSemData,QTDOrdemVencida,QTDOrdemAteSLA,QTDOrdemAposSLA";
			var context = this;

			context.getView().byId("orderMaintenanceCardExpireDate").setBusy(true);

			context.getView().getModel().setProperty("/orderMaintenanceCountCardExpireDate", 0);
			context.setProgressBarOrder(0, 0, 0, 0, 0, 0);
			//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
			//if (arrayFilterObj && arrayFilterObj.length > 0) {
			oDataFilters = oDataFilters.concat(arrayFilterObj);
			//}
			//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
			//Inicio - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços
			var serviceLanguage = this.getLanguageServices();
			oDataFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			//Fim - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços

			//Obtenção de dados de Ordens
			oModelCockpit.read("/DashPlanOrdemSet", {
				filters: oDataFilters,
				urlParameters: {
					"$select": select
				},
				success: function (odata, response) {
					var map = odata.results[0];
					if (map) {
						context.setProgressBarOrder(map.QTDOrdem, map.QTDOrdemSemData, map.QTDOrdemVencida, map.QTDOrdemAteSLA, map.QTDOrdemAposSLA,
							context.slaOrdem);
						context.getView().getModel().setProperty("/orderMaintenanceCountCardExpireDate", map.QTDOrdem);
					}

					context.getView().byId("orderMaintenanceCardExpireDate").setBusy(false);
				},
				error: function (response) {
					MessageToast.show(context.oBundle.getText("errorMsgOrderData")); //"Não foi possível obter dados de Ordens
				}
			});

			//this.orderMaintenanceProgressBarDueDate(arrayFilterObj);
			// Fim - Marcell Abreu (C0615452) - 09/07/2020 - Tratamento na requisição de contadores dos cards 			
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

			// Início - Gabriel Aquino (C0621885) - 04/11/2021 - Inclusão do campo Tipo da nota.	
			var _ = undefined;
			// Fim - Gabriel Aquino (C0621885) - 04/11/2021 - Inclusão do campo Tipo da nota.

			if (centro && centro.length > 0) {
				// Início - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards
				// Início - Ricardo Ferreira (C0622403) - 14/07/2022 - Tratamento na inclusão do campo TipoNota
				if (centro == 'TODOS') {
					arrayFilterObj = this.getFilters(true, _, true, false);
				} else {
					arrayFilterObj = this.getFiltersReplacingCenterPlanningGroup(centro, true, true, false);
					//arrayFilterObj = this.getFiltersReplacingCenterPlanningGroup(centro);
					// Fim - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards
				}
				// Fim - Ricardo Ferreira (C0622403) - 14/07/2022 - Tratamento na inclusão do campo TipoNota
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
				// Início - Marcell Abreu (C0615452) - 24/07/2020 - Ajuste na ordenação (Task 87828)
				//descending: true
				descending: false
					// Fim - Marcell Abreu (C0615452) - 24/07/2020 - Ajuste na ordenação (Task 87828)
			});

			//Inicio - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços
			var serviceLanguage = this.getLanguageServices();
			arrayFilterObj.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			//Fim - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços

			comboBox.bindAggregation("items", {
				//path: "oModelCockpitOM_BWHANA>/OrdemManutencaoSet",
				path: "oModelCockpitOM_BWHANA>/DashOrdemListaSet",
				template: this.getView().byId("columnListItemOrderMaintenance"),
				templateShareable: true,
				filters: arrayFilterObj,
				sorter: oSorter,
				length: 20
					//,
					//parameters: {
					//  expand: "NotifyRef"
					//}
			});

			//this.promiseOrdersCountList(arrayFilterObj);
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

		//Navigation Order
		navigationFromProgressBarDueDate: function (oEvent) {
			var oModelI18n = this.getView().getModel("i18n").getResourceBundle();
			this.getView().setBusy(true);
			var selectedStatus = oEvent.getSource().getBindingContextPath(),
				oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				oModelFilter = this._getModelFilter(),
				oModel = this.getView().getModel(),
				objLine = oModel.getProperty(selectedStatus), // Recupera o objeto da linha selecionada
				//Inicio - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
				objKeys = this.getObjWithKeys(true, false), // Recupera as chaves dos filtros do cabeçalho
				//Fim - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
				hash = "",
				objParams = {},
				comboBox = this.getView().byId("CenterPlanningGroupVisaoDataVencimento"), // Recupera o comboBox de centro do Card
				comboBoxSelectedKey = comboBox.getSelectedKey(), // Recupera o centro selecionado do comboBox
				userStatus = oModelFilter.getProperty("/UserStatus"), // Recupera os status de usuário selecionados no card
				// Início - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards
				//filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey); // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox
				filters;

			//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
			var UserStatusListFormFilter = userStatus;
			//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados

			// Início - Ricardo Ferreira (C0622403) - 14/07/2022 - Tratamento na inclusão do campo TipoNota
			var _ = undefined;
			if (comboBoxSelectedKey == 'TODOS') {
				//Início - Raphael Barros (C0615451) - Passagem de status de sistema default em navegação para Listas
				// Inicio - Ricardo Ferreira - (C0622403) - 19/11/2021 - Correção da Navegação do dashboard
				filters = this.getFilters(_, _, true, false);
				// Fim - Ricardo Ferreira - (C0622403) - 19/11/2021 - Correção da Navegação do dashboard
				//Fim - Raphael Barros (C0615451) - Passagem de status de sistema default em navegação para Listas
			} else {
				//Início - Raphael Barros (C0615451) - Passagem de status de sistema default em navegação para Listas
				filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey, _, true, false); // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox
				//Início - Raphael Barros (C0615451) - Passagem de status de sistema default em navegação para Listas
			}
			// Fim - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards
			// Fim - Ricardo Ferreira (C0622403) - 14/07/2022 - Tratamento na inclusão do campo TipoNota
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
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				"cardTitle": oModelI18n.getText("cardTtlOMvis"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				"filters": filters,
				"formFiltersDashboard": [{
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"label": oModelI18n.getText("lblDataVenc"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"key": objLine.title
				}]
			};

			if (userStatus && userStatus.length > 0) {
				// Início - Gabriel Aquino - C0621885 - 28/07/2022 - Buscando pela Key e não subKey.
				//userStatus = this.getSubKeyFromObjFilters(userStatus);
				userStatus = this.getKeyFromObjFilters(userStatus);
				//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
				UserStatusListFormFilter = this.getKeyFromObjFilters(UserStatusListFormFilter);
				//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
				// Fim - Gabriel Aquino - C0621885 - 28/07/2022 - Buscando pela Key e não subKey.

				objParams.filters = filters.concat(this.createArrayObjFilters(userStatus, "TxtStatusUsuario", true));

				objParams.formFiltersDashboard.push({
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"label": oModelI18n.getText("lblStatusUser"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
					"key": UserStatusListFormFilter
						//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
				});
			}

			// Inicio - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards
			if (comboBoxSelectedKey != 'TODOS') {
				// Fim - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards

				objKeys.find(function (item) { // Troca todos os Centros de planejamento selecionados no topo da tela, pelo selecionado no combobox de dentro do card
					// Início - Raphael Barros (C0615451) - 08.02.2021 - Ajuste de i18n 
					if (item.label === oModelI18n.getText("lblCntPlan")) {
						// Fim - Raphael Barros (C0615451) - 08.02.2021 - Ajuste de i18n
						item.key = comboBoxSelectedKey;
					}
				});

				// Inicio - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards
			}
			// Fim - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards

			objParams.formFiltersDashboard.push({
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				"label": oModelI18n.getText("lblStatusSist"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				//"key": ["ABER", "LIB"]
				// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
				"key": [oModelI18n.getText("keyABER"),
						oModelI18n.getText("keyLIB")
					]
					// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
			});

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "OrderList");
		},

		navigationFromOrderList: function (oEvent) {
			var oModelI18n = this.getView().getModel("i18n").getResourceBundle();
			this.getView().setBusy(true);

			var oModel = this.getCockpitModel(), //Inicio - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
				objKeys = this.getObjWithKeys(true, false), // Recupera as chaves dos filtros do cabeçalho 	//Fim - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
				selectedItem = oEvent.getSource().getSelectedContextPaths()[0], // Pega o caminho do objeto selecionado
				objSelected = oModel.getProperty(selectedItem), // Pega o objeto inteiro direto na model
				filterModel = this._getModelFilter(),
				UserStatusList = filterModel.getProperty("/UserStatusList"), // Pega os tokens selecionados no filtro de Status de Usuário do card
				comboBoxList = this.getView().byId("CenterPlanningGroupVisaoDataVencimentoList"), // Recupera o comboBox de centro de planejamento do card
				comboBoxSelectedKey = comboBoxList.getSelectedKey(), // Seleciona a Key do centro selecionado
				oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				filters, // = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey), // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox
				hash = "",
				objParams;

			//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
			var UserStatusListFormFilter = UserStatusList;
			//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados

			// Início - Ricardo Ferreira (C0622403) - 14/07/2022 - Tratamento na inclusão do campo TipoNota
			var _ = undefined;
			// Início - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards
			if (comboBoxSelectedKey == 'TODOS') {
				// Inicio - Ricardo Ferreira - (C0622403) - 19/11/2021 - Correção da Navegação do dashboard
				filters = this.getFilters(_, _, true, false);
				// Fim - Ricardo Ferreira - (C0622403) - 19/11/2021 - Correção da Navegação do dashboard
			} else {
				filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey, true, true, false); // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox
			}
			// Fim - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards
			// Fim - Ricardo Ferreira (C0622403) - 14/07/2022 - Tratamento na inclusão do campo TipoNota
			filters.push(new Filter("CodOrdem", FilterOperator.EQ, objSelected.CodOrdem));

			objParams = {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				"cardTitle": oModelI18n.getText("cardTtlOMvis"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				"filters": filters,
				"formFiltersDashboard": [{
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"label": oModelI18n.getText("lblCO"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"key": [objSelected.CodOrdem]
				}]
			};

			if (UserStatusList && UserStatusList.length > 0) {
				// Início - Gabriel Aquino - C0621885 - 28/07/2022 - Buscando pela Key e não subKey.
				//UserStatusList = this.getSubKeyFromObjFilters(UserStatusList);
				UserStatusList = this.getKeyFromObjFilters(UserStatusList);
				// Fim - Gabriel Aquino - C0621885 - 28/07/2022 - Buscando pela Key e não subKey.
				//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
				UserStatusListFormFilter = this.getKeyFromObjFilters(UserStatusListFormFilter);
				//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
				objParams.filters = filters.concat(this.createArrayObjFilters(UserStatusList, "TxtStatusUsuario", true));

				objParams.formFiltersDashboard.push({
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"label": oModelI18n.getText("lblStatusUser"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
					"key": UserStatusListFormFilter
						//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
				});
			}

			// Inicio - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards
			if (comboBoxSelectedKey != 'TODOS') {
				// Fim - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards

				objKeys.find(function (item) { // Troca todos os Centros de planejamento selecionados no topo da tela, pelo selecionado no combobox de dentro do card
					// Início - Raphael Barros (C0615451) - 08.02.2021 - Ajuste de i18n 
					if (item.label === oModelI18n.getText("lblCntPlan")) {
						// Fim - Raphael Barros (C0615451) - 08.02.2021 - Ajuste de i18n
						item.key = comboBoxSelectedKey;
					}
				});

				// Inicio - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards
			}
			// Fim - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards

			objParams.formFiltersDashboard.push({
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				"label": oModelI18n.getText("lblStatusSist"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				//"key": ["ABER", "LIB"]
				// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
				"key": [oModelI18n.getText("keyABER"),
						oModelI18n.getText("keyLIB")
					]
					// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.

			});

			// Início - C0621885 - Gabriel Silva - 04/07/2025 - Adicionando filtro de Sem OM Assoc.
			objParams.formFiltersDashboard.push({
				"label": this.getView().getModel("i18n").getResourceBundle().getText("lblSemOMAssoc"),
				"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyNao")]
					// Fim - C0621885 - Gabriel Silva - 04/07/2025 - Adicionando filtro de Sem OM Assoc.
			});

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "OrderList");
		},

		navigationFromChart: function (oEvent) {
			var oModelI18n = this.getView().getModel("i18n").getResourceBundle();
			this.getView().setBusy(true);
			// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
			//var selectedStatus = oEvent.getSource().vizSelection()[0].data.Status,
			var contextRowNumber = oEvent.getSource().vizSelection()[0].data._context_row_number,
				objChart = this.getView().getModel().getProperty("/orderChartObj"),
				selectedStatus = objChart[contextRowNumber].IdStatus,
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"), //Inicio - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
				objKeys = this.getObjWithKeys(true, false), //Fim - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
				hash = "",
				objParams = {},
				filterModel = this._getModelFilter(),
				UserStatusList = filterModel.getProperty("/UserStatusChart"), // Pega os tokens selecionados no filtro de Status de Usuário do card
				comboBoxSelectedKey = filterModel.getProperty("/CenterPlanningGroupComboBoxselectedKey"), // Recupera  a Key do comboBox de centro de planejamento do card
				// Início - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards
				//filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey); // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox				
				filters;

			//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
			var UserStatusListFormFilter = UserStatusList;
			//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados	

			// Início - Ricardo Ferreira (C0622403) - 14/07/2022 - Tratamento na inclusão do campo TipoNota
			var _ = undefined;
			if (comboBoxSelectedKey == 'TODOS') {
				//Início - Raphael Barros (C0615451) - Passagem de status de sistema default em navegação para Listas
				// Inicio - Ricardo Ferreira - (C0622403) - 19/11/2021 - Correção da Navegação do dashboard
				filters = this.getFilters(_, _, true, false);
				// Fim - Ricardo Ferreira - (C0622403) - 19/11/2021 - Correção da Navegação do dashboard
				//Fim - Raphael Barros (C0615451) - Passagem de status de sistema default em navegação para Listas
			} else {
				//Início - Raphael Barros (C0615451) - Passagem de status de sistema default em navegação para Listas
				filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey, _, true, false); // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox
				//Fim - Raphael Barros (C0615451) - Passagem de status de sistema default em navegação para Listas
			}
			// Fim - Ricardo Ferreira (C0622403) - 14/07/2022 - Tratamento na inclusão do campo TipoNota
			// Fim - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards

			switch (selectedStatus) {
				// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				//case "Baixo":
				// Início - Ricardo Ferreira - (C0622403) - 13/08/2021 - RiscoCMA para texto
			case 1:
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 1));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Baixo"));
				// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA
				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"cardTitle": oModelI18n.getText("cardTtlOMvisC"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": oModelI18n.getText("lblRisco"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						//"key": ["Baixo"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [oModelI18n.getText("keyBaixo")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
				// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.	
				//case "Médio":
			case 2:
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				// Inicio - Marcell Abreu (C0615452) - 06/08/2020 - Erro ao navegar ( Bug 92973 )
				//filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Medio"));
				// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 2));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Médio"));
				// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA
				// Fim - Marcell Abreu (C0615452) - 06/08/2020 - Erro ao navegar ( Bug 92973 )
				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"cardTitle": oModelI18n.getText("cardTtlOMvisC"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": oModelI18n.getText("lblRisco"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						//"key": ["Médio"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [oModelI18n.getText("keyMedio")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
				// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.	
				//case "Alto":
			case 3:
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.	
				// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 3));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Alto"));
				// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA
				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"cardTitle": oModelI18n.getText("cardTtlOMvisC"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": oModelI18n.getText("lblRisco"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						//"key": ["Alto"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [oModelI18n.getText("keyAlto")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
				// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				//case "Muito Alto":
			case 4:
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA	
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 4));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Muito Alto"));
				// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA
				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"cardTitle": oModelI18n.getText("cardTtlOMvisC"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": oModelI18n.getText("lblRisco"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						//"key": ["Muito Alto"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [oModelI18n.getText("keyMuitoAlto")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
				// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.	
				//case "Emergencial":
			case 5:
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 5));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Emergencial"));
				// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA
				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"cardTitle": oModelI18n.getText("cardTtlOMvisC"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": oModelI18n.getText("lblRisco"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						//"key": ["Emergencial"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [oModelI18n.getText("keyEmergencial")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
				// Inicio - Marcell Abreu (C0615452) - 07/08/2020 - Inclusão Campo GRN  (Task 93141)
				// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				//case "GRN":
			case 6:
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				// Início - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 6));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));
				// Fim - Raphael Barros (C0615451) - 08.02.2021 - Substituição de id do RiscoCMA
				// Fim - Ricardo Ferreira - (C0622403) - 13/08/2021 - RiscoCMA para texto
				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"cardTitle": oModelI18n.getText("cardTtlOMvisC"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": oModelI18n.getText("lblRisco"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						// Início - Raphael Barros (C0615451) - 08.02.2021 - Tradução de textos para navegação
						"key": [oModelI18n.getText("keyGNR")]
							// Fim - Raphael Barros (C0615451) - 08.02.2021 - Tradução de textos para navegação

					}]
				};
				break;
				// Fim - Marcell Abreu (C0615452) - 07/08/2020 - Inclusão Campo GRN  (Task 93141)		
				// Início - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.
				//case "S/classificação":
			case 7:
				// Fim - Raphael Barros - (C0615451) - 25/11/2020 - Criação de idStatus.	
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, null));

				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"cardTitle": oModelI18n.getText("cardTtlOMvisC"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": oModelI18n.getText("lblRisco"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						//"key": ["Sem classificação"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [oModelI18n.getText("keySemClass")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
			}

			if (UserStatusList && UserStatusList.length > 0) {
				// Início - Gabriel Aquino - C0621885 - 28/09/2022 - Buscando pela Key e não subKey.
				//UserStatusList = this.getSubKeyFromObjFilters(UserStatusList);
				UserStatusList = this.getKeyFromObjFilters(UserStatusList);
				// Fim - Gabriel Aquino - C0621885 - 28/09/2022 - Buscando pela Key e não subKey.
				//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
				UserStatusListFormFilter = this.getKeyFromObjFilters(UserStatusListFormFilter);
				//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
				objParams.filters = filters.concat(this.createArrayObjFilters(UserStatusList, "TxtStatusUsuario", true));

				objParams.formFiltersDashboard.push({
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"label": oModelI18n.getText("lblStatusUser"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
					"key": UserStatusListFormFilter
						//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
				});
			}

			// Inicio - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards
			if (comboBoxSelectedKey != 'TODOS') {
				// Fim - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards

				objKeys.find(function (item) { // Troca todos os Centros de planejamento selecionados no topo da tela, pelo selecionado no combobox de dentro do card
					// Início - Raphael Barros (C0615451) - 08.02.2021 - Ajuste de i18n 
					if (item.label === oModelI18n.getText("lblCntPlan")) {
						// Fim - Raphael Barros (C0615451) - 08.02.2021 - Ajuste de i18n
						item.key = comboBoxSelectedKey;
					}
				});

				// Inicio - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards
			}
			// Fim - Marcell Abreu (C0615452) - 13/07/2020 - Tratamento na requisição de contadores dos cards			

			objParams.formFiltersDashboard.push({
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				"label": oModelI18n.getText("lblStatusSist"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				//"key": ["ABER", "LIB"]
				// Início - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
				"key": [oModelI18n.getText("keyABER"),
						oModelI18n.getText("keyLIB")
					]
					// Fim - Gabriel Aquino - (C0621885) - 01/12/2020 - Apontamento de texto i18n.
			});

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "OrderList");
		},

		//Navigation Note
		navigationFromProgressOnTime: function (oEvent) {
			this.getView().setBusy(true);
			var selectedStatus = oEvent.getSource().getBindingContextPath(),
				oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				oModel = this.getView().getModel(),
				objLine = oModel.getProperty(selectedStatus), // Recupera o objeto da linha selecionada //Inicio - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
				objKeys = this.getObjWithKeys(false, true), // Recupera as chaves dos filtros do cabeçalho //Fim - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
				hash = "",
				objParams = {},
				//Início - Raphael Barros (C0615451) - Passagem de status de sistema default em navegação para Listas
				// Inicio - Ricardo Ferreira - (C0622403) - 19/11/2021 - Correção da Navegação do dashboard

				// 07/07/2025
				filters = this.getFilters(false, "NoteList", false, true);
				//filters = this.getFilters(false, "notemaintenancev2", false, true);
			// 07/07/2025

			// Fim - Ricardo Ferreira - (C0622403) - 19/11/2021 - Correção da Navegação do dashboard
			//Fim - Raphael Barros (C0615451) - Passagem de status de sistema default em navegação para Listas

			// Início - Raphael Barros (C0615451) - 08.02.2021 -  Tradução de status de Usuário
			filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
				"keyNovo")));
			// Fim - Raphael Barros (C0615451) - 08.02.2021 -  Tradução de status de Usuário

			//Início - Gabriel Aquino - C0621885 - 28/05/2024 - Resultados da navegação apenas com Notas YN
			filters.push(new Filter("TipoNota", FilterOperator.EQ, "YN"));
			//Fim - Gabriel Aquino - C0621885 - 28/05/2024 - Resultados da navegação apenas com Notas YN

			switch (selectedStatus) {
				//Inicio - Raphael Barros () - 11.09.2020 - Ajustar posicionamento dos cards (TASK 99422)	 
				/*	case "/noteProgressObj/0":
						filters.push(new Filter("AtivoCritico", FilterOperator.EQ, 'X'));

						objParams = {
							// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
							"cardTitle": this.getView().getModel("i18n").getResourceBundle().getText("cardTtlNmPiSn"),
							// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
							"filters": filters,
							"formFiltersDashboard": [{
								// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
								"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatusUser"),
								// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
								//"key": ["NOVO"]
								// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
								"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyNovo")]
									// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
							}, {
								// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
								"label": this.getView().getModel("i18n").getResourceBundle().getText("lblFlagAC"),
								// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
								//"key": ["Sim"]
								// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
								"key": [this.getView().getModel("i18n").getResourceBundle().getText("keySim")]
									// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
							}]
						};
						break;*/
			case "/noteProgressObj/0":
				filters.push(new Filter("Vencido", FilterOperator.EQ, 0));

				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"cardTitle": this.getView().getModel("i18n").getResourceBundle().getText("cardTtlNmPiSn"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatusUser"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						//"key": ["NOVO"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyNovo")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}, {
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblVencido?"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						//"key": ["Não"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyNao")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
			case "/noteProgressObj/1":
				filters.push(new Filter("Vencido", FilterOperator.EQ, 1));
				// Início - C0621885 - Gabriel Silva - 03/07/2025 - Adicionando filtro de Sem OM Assoc.
				filters.push(new Filter("OrdemNumero", FilterOperator.EQ, ""));
				// Fim - C0621885 - Gabriel Silva - 03/07/2025 - Adicionando filtro de Sem OM Assoc.
				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"cardTitle": this.getView().getModel("i18n").getResourceBundle().getText("cardTtlNmPiSn"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatusUser"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						//"key": ["NOVO"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyNovo")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}, {
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblVencido?"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						//"key": ["Sim"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keySim")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
				//Fim - Raphael Barros () - 11.09.2020 - Ajustar posicionamento dos cards (TASK 99422)
			}

			objParams.formFiltersDashboard.push({
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatusSist"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				// Início - Raphael Barros (C0615451) - 08.02.2021 -  Tradução de status de Sistema
				"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyMSPN"), this.getView().getModel("i18n").getResourceBundle()
						.getText("keyMSPR"), this.getView().getModel("i18n").getResourceBundle().getText("keyMSDI")
					]
					// Início - Raphael Barros (C0615451) - 08.02.2021 -  Tradução de status de Sistema
			});

				// Início - C0621885 - Gabriel Silva - 04/07/2025 - Adicionando filtro de Sem OM Assoc.
				objParams.formFiltersDashboard.push({
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblSemOMAssoc"),
					"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyNao")]
						// Fim - C0621885 - Gabriel Silva - 04/07/2025 - Adicionando filtro de Sem OM Assoc.
				});
			
				// Início - C0621885 - Gabriel Silva - 09/07/2025 - Adicionando o tipo da Nota.
				objParams.formFiltersDashboard.push({
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblTipoNota"),
					"key": ["YN"]
				});
				// Fim - C0621885 - Gabriel Silva - 09/07/2025 - Adicionando o tipo da Nota.

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			// 07/07/2025
			this.crossAppNavigation(objParams, "NoteList");
			//this.crossAppNavigation(objParams, "notemaintenancev2");
			// 07/07/2025
		},

		navigationFromNoteList: function (oEvent) {
			this.getView().setBusy(true);
			// Inicio - Ricardo Ferreira - (C0622403) - 19/11/2021 - Correção da Navegação do dashboard
			var _ = undefined;
			var oModel = this.getCockpitModel(),
				selectedItem = oEvent.getSource().getBindingContextPath(), // Pega o caminho do objeto selecionado
				objSelected = oModel.getProperty(selectedItem), // Pega o objeto inteiro direto na model
				oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"), //Inicio - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
				objKeys = this.getObjWithKeys(false, true), //Fim - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
				filters = this.getFilters(true, _, false, true), //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB
				hash = "",
				objParams,
				//vencido = "Não";
				// Início - Gabriel Aquino - (C0621885) - 02/12/2020 - Apontamento de texto i18n.
				vencido = this.getView().getModel("i18n").getResourceBundle().getText("vencidoNao");
			// Fim - Gabriel Aquino - (C0621885) - 0/12/2020 - Apontamento de texto i18n.
			// Fim - Ricardo Ferreira - (C0622403) - 19/11/2021 - Correção da Navegação do dashboard

			filters.push(new Filter("CodNota", FilterOperator.EQ, objSelected.CodNota));

			//Início - Gabriel Aquino - C0621885 - 28/05/2024 - Resultados da navegação apenas com Notas YN
			filters.push(new Filter("TipoNota", FilterOperator.EQ, "YN"));
			//Fim - Gabriel Aquino - C0621885 - 28/05/2024 - Resultados da navegação apenas com Notas YN

			if (objSelected.Vencido && objSelected.Vencido === 1) {
				//vencido = "Sim";
				// Início - Gabriel Aquino - (C0621885) - 02/12/2020 - Apontamento de texto i18n.
				vencido = this.getView().getModel("i18n").getResourceBundle().getText("vencidoSim");
				// Fim - Gabriel Aquino - (C0621885) - 0/12/2020 - Apontamento de texto i18n.
			}

			objParams = {
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				"cardTitle": this.getView().getModel("i18n").getResourceBundle().getText("cardTtlNmPiSn"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				"filters": filters,
				"formFiltersDashboard": [{
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblCN"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"key": [objSelected.CodNota]
				}, {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblVencida?"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"key": [vencido]
				}, {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatusUser"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					//"key": ["NOVO"]
					// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyNovo")]
						// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
				}, {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatusSist"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					// Início - Raphael Barros (C0615451) - 08.02.2021 -  Tradução de status de Sistema
					"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyMSPN"), this.getView().getModel("i18n").getResourceBundle()
							.getText("keyMSPR"), this.getView().getModel("i18n").getResourceBundle().getText("keyMSDI")
						]
						// Início - Raphael Barros (C0615451) - 08.02.2021 -  Tradução de status de Sistema
				}]
			};

				// Início - C0621885 - Gabriel Silva - 04/07/2025 - Adicionando filtro de Sem OM Assoc.
				objParams.formFiltersDashboard.push({
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblSemOMAssoc"),
					"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyNao")]
						// Fim - C0621885 - Gabriel Silva - 04/07/2025 - Adicionando filtro de Sem OM Assoc.
				});
			
				// Início - C0621885 - Gabriel Silva - 09/07/2025 - Adicionando o tipo da Nota.
				objParams.formFiltersDashboard.push({
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblTipoNota"),
					"key": ["YN"]
				});
				// Fim - C0621885 - Gabriel Silva - 09/07/2025 - Adicionando o tipo da Nota.

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			// 07/07/2025
			this.crossAppNavigation(objParams, "NoteList");
			//this.crossAppNavigation(objParams, "notemaintenancev2");
			// 07/07/2025

		},

		navigationTile: function (tile) {
			this.getView().setBusy(true);

			// Início - Raphael Barros - (C0615451) - 11.09.2020
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// Fim - Raphael Barros - (C0615451) - 11.09.2020
			var oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"), //Inicio - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
				objKeys = this.getObjWithKeys(false, true), //Fim - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
				hash = "",
				objParams = {};

			// Início - Raphael Barros (C0615451) - 05.02.2021 -  Passagem de status de sistema default na navegação
			// Inicio - Ricardo Ferreira - (C0622403) - 19/11/2021 - Correção da Navegação do dashboard

			// 07/07/2025
			var filters = this.getFilters(false, "NoteList", false, true); //Parametro "false" e Aplicação de destino NoteList para apendar status de sistema no filtro
			//var filters = this.getFilters(false, "notemaintenancev2", false, true);
			// 07/07/2025

			// Fim - Ricardo Ferreira - (C0622403) - 19/11/2021 - Correção da Navegação do dashboard
			// Fim - Raphael Barros (C0615451) - 05.02.2021 -  Passagem de status de sistema default na navegação

			//Início - Gabriel Aquino - C0621885 - 28/05/2024 - Resultados da navegação apenas com Notas YN
			filters.push(new Filter("TipoNota", FilterOperator.EQ, "YN"));
			//Fim - Gabriel Aquino - C0621885 - 28/05/2024 - Resultados da navegação apenas com Notas YN

			switch (tile) {
			case "newStatusTile":
				// Início - Raphael Barros - (C0615451) - 05.02.2021 - Passagem de status do usuário traduzido na navegação
				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyNovo")));
				filters.push(new Filter("AtivoCritico", FilterOperator.EQ, ""));
				// Início - C0621885 - Gabriel Silva - 03/07/2025 - Adicionando filtro de Sem OM Assoc.
				filters.push(new Filter("OrdemNumero", FilterOperator.EQ, ""));
				// Fim - C0621885 - Gabriel Silva - 03/07/2025 - Adicionando filtro de Sem OM Assoc.

				// Fim - Raphael Barros - (C0615451) - 05.02.2021 - Passagem de status do usuário traduzido na navegação
				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"cardTitle": this.getView().getModel("i18n").getResourceBundle().getText("cardTtlNotMnew"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatusUser"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						//"key": ["NOVO"]
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyNovo")]
							// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
			case "noOrderTile":
				//Início - Raphael Barros (C0615451) - 08.02.2021 - Tradução dos status de usuário 
				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyACTO")));
				//Fim - Raphael Barros (C0615451) - 08.02.2021 - Tradução dos status de usuário 
				filters.push(new Filter("OrdemNumero", FilterOperator.EQ, ""));

				objParams = {
					// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"cardTitle": this.getView().getModel("i18n").getResourceBundle().getText("cardTtlNmSordA"),
					// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatusUser"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						//Início - Raphael Barros (C0615451) - 08.02.2021 - Tradução dos status de usuário 
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyACTO")]
							//Fim - Raphael Barros (C0615451) - 08.02.2021 - Tradução dos status de usuário 
					}]
				};
				break;
				//Início - Raphael Barros (C0615451) - 11.09.2020 - Ajustar posicionamento dos cards (TASK 99422)
			case "ativoCriticoTile":
				filters.push(new Filter("AtivoCritico", FilterOperator.EQ, "X"));
				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyNovo")));

				objParams = {
					"cardTitle": i18nModel.getText("noteMaintenance") + " - " + i18nModel.getText("noteMaintenanceAtivoCritico"),
					"filters": filters,
					"formFiltersDashboard": [{
						// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblFlagAC"),
						// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
						//"key": ["Sim"]
						// Início - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keySim")]
							// Fim - Gabriel Aquino - (C0621885) - 26/11/2020 - Apontamento de texto i18n.
					}]
				};
				break;
				//Fim - Raphael Barros (C0615451) - 11.09.2020 - Ajustar posicionamento dos cards (TASK 99422)
			}

			objParams.formFiltersDashboard.push({
				// Início - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatusSist"),
				// Fim - Gabriel Aquino - (C0621885) - 06/11/2020 - Apontamento de texto i18n.
				// Início - Raphael Barros - (C0615451) - 05.02.2021 - Passagem de status do sistema traduzido na navegação
				"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyMSPN"), this.getView().getModel("i18n").getResourceBundle()
						.getText("keyMSPR"), this.getView().getModel("i18n").getResourceBundle().getText("keyMSDI")
					]
					// Início - Raphael Barros - (C0615451) - 05.02.2021 - Passagem de status do usuário traduzido na navegação
			});

			// Início - C0621885 - Gabriel Silva - 04/07/2025 - Adicionando filtro de Sem OM Assoc.
			objParams.formFiltersDashboard.push({
				"label": this.getView().getModel("i18n").getResourceBundle().getText("lblSemOMAssoc"),
				"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyNao")]
					// Fim - C0621885 - Gabriel Silva - 04/07/2025 - Adicionando filtro de Sem OM Assoc.
			});
			
				// Início - C0621885 - Gabriel Silva - 09/07/2025 - Adicionando o tipo da Nota.
				objParams.formFiltersDashboard.push({
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblTipoNota"),
					"key": ["YN"]
				});
				// Fim - C0621885 - Gabriel Silva - 09/07/2025 - Adicionando o tipo da Nota.

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			// 07/07/2025
			this.crossAppNavigation(objParams, "NoteList");
			//this.crossAppNavigation(objParams, "notemaintenancev2");
			// 07/07/2025

		},

		crossAppNavigation: function (objParams, sObject) {
			//Inicio - Ricardo Ferreira (C0622403) 10-05-2023 - Atualização da navegação de forma assíncrona
			//var oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
			//	hash = "";
			//Fim - Ricardo Ferreira (C0622403) 10-05-2023 - Atualização da navegação de forma assíncrona
			var date = new Date();
			var dateHour = "" + date.getDate() + date.getMonth() + date.getUTCFullYear() + date.getHours() + date.getMinutes() + date.getMilliseconds();
			var storageName = "FilterStorage" + dateHour;
			//Get Storage object to use
			var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);
			//Set data into Storage
			oStorage.put(storageName, JSON.stringify(objParams));
			// Inicio - Raphael Barros (C0615451) - 02.12.2020 - Navegação de retorno das aplicações
			var modelFilter = this.getObjFilters();
			var storageNameViewFilters = "ViewFilter" + dateHour;
			oStorage.put(storageNameViewFilters, JSON.stringify(modelFilter));
			// Fim - Raphael Barros (C0615451) - 02.12.2020 - Navegação de retorno das aplicações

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
			// Inicio - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios no card
			var storageUserStatus = "UserStatus" + dateHour;
			oStorage.put(storageUserStatus, JSON.stringify(oData));
			// Fim - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios no card
			//Inicio - Ricardo Ferreira (C0622403) 10-05-2023 - Atualização da navegação de forma assíncrona
			sap.ushell.Container.getServiceAsync("CrossApplicationNavigation").then(function (oCrossAppNavigator) {
				oCrossAppNavigator.hrefForExternalAsync({
					target: {
						semanticObject: sObject,
						action: "Display"
					},
					params: {
						"filterName": storageName,
						// Inicio - Raphael Barros (C0615451) - 02.12.2020 - Navegação de retorno das aplicações
						"viewFilter": storageNameViewFilters,
						//,
						// Fim - Raphael Barros (C0615451) - 02.12.2020 - Navegação de retorno das aplicações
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
		// Inicio - Raphael Barros (C0615451) - 26.11.2020 - Navegação de retorno das aplicações
		checkReturnNavigation: function () {
			var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);
			var filtersBeforeNavigation = oStorage.get("filtersBeforeNavigation");
			// Se existe, então se trata de um retorno de uma navegação para outra aplicação
			// Inicio - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios no card
			var oModelFilter = this.getView().getModel("filterDashboard");

			if (filtersBeforeNavigation) {
				var objFilters = JSON.parse(decodeURI(filtersBeforeNavigation));
				// Deleta do storage
				oStorage.remove("filtersBeforeNavigation");
				// Recupera o model de filtros, e seta com os valores recuperados
				// Início - Ricardo Ferreira - (C0622403) - 18/11/2020 - Navegação entre aplicações.
				oModelFilter.setData({
					TipoOrdem: [],
					TipoNota: []
				});
				// Fim - Ricardo Ferreira - (C0622403) - 18/11/2020 - Navegação entre aplicações.
				oModelFilter.setData(objFilters);
				//this.onSearch();
				//this.getView().byId("demoGrid").setVisible(true);
			}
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
			// Fim - Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios no card
		},

		//Início - Gabriel Aquino - C0621885 - 12/09/2023 - Adicionando link de navegação do número da ordem pra lista de ordem.
		onPressRiskAGPLCount: function (oEvent) {
			this.getView().setBusy(true);

			var objKeys = this.getObjWithKeys(),
				objParams = {};
			var filters;
			var comboBox = this.getView().byId("CenterPlanningGroupOrderMaintenanceCardChart"),
				comboBoxSelectedKey = comboBox.getSelectedKey();
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			var filterModel = this._getModelFilter(),
				UserStatusList = filterModel.getProperty("/UserStatusChart");
			//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
			var UserStatusListFormFilter = UserStatusList;
			//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados

			if (comboBoxSelectedKey === "TODOS") {
				filters = this.getFilters();
			} else {
				filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey);
			}

			objParams = {
				"cardTitle": i18nModel.getText("cardTitleOrdManVisDatVenc"),
				"filters": filters,
				"formFiltersDashboard": [{
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblTotal"),
					"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyTotal")]
				}]
			};
			if (UserStatusList && UserStatusList.length > 0) {
				UserStatusList = this.getKeyFromObjFilters(UserStatusList);
				//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
				UserStatusListFormFilter = this.getKeyFromObjFilters(UserStatusListFormFilter);
				//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
				objParams.filters = filters.concat(this.createArrayObjFilters(UserStatusList, "TxtStatusUsuario", true));
				objParams.formFiltersDashboard.push({
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
					//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
					"key": UserStatusListFormFilter
						//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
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
				filters.push(new Filter("TxtStatusUsuario", FilterOperator.NotContains, "VPTS"));

				objParams = {
					"cardTitle": i18nModel.getText("cardTitleOrdManVisDatVenc"),
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblSemVPTS"),

						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keySemVPTS")]
					}]
				};

				/*if (UserStatusList && UserStatusList.length > 0) {
					UserStatusList = this.getKeyFromObjFilters(UserStatusList);
					objParams.filters = filters.concat(this.createArrayObjFilters(UserStatusList, "TxtStatusUsuario", true));
					objParams.formFiltersDashboard.push({
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						"key": UserStatusList
					});
				}*/

				UserStatusList = [this.getView().getModel("i18n").getResourceBundle().getText("keySemVPTS"), this.getView().getModel("i18n").getResourceBundle()
					.getText("keyAGPL")
				];

				var aTemp = [];
				aTemp.push(new Filter("TxtStatusUsuario", FilterOperator.NotContains, "VPTS"));
				aTemp.push(new Filter("TxtStatusUsuario", FilterOperator.Contains,
					this.getView().getModel("i18n").getResourceBundle().getText("keyAGPL")));
				var andFilter = new Filter({
					filters: aTemp,
					and: true
				});

				/*objParams.filters.concat(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle()
					.getText("keyAGPL")));

				var aTemp = [];
				aTemp.push(new Filter("TxtStatusUsuario", FilterOperator.NotContains, "VPTS"));
				var andFilter = new Filter({
					filters: aTemp,
					and: true
				});*/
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
			//Fim - Gabriel Aquino - C0621885 - 12/09/2023 - Adicionando link de navegação do número da ordem pra lista de ordem.

		// Fim - Raphael Barros (C0615451) - 26.11.2020 - Navegação de retorno das aplicações
	});
});