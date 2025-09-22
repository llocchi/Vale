sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"./Base",
	"sap/ui/model/json/JSONModel",
	"./Formatter",
	"sap/ui/model/Filter",
	"sap/m/MessageToast",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",
	"sap/ui/model/resource/ResourceModel",
	"sap/m/MessageBox"
], function (Controller, Base, JSONModel, Formatter, Filter, MessageToast, FilterOperator, Sorter, ResourceModel, MessageBox) {
	"use strict";

	return Base.extend("Scheduling.OM-Cockpit-SchedulingDashboard.controller.Dashboard", {
		formatter: Formatter,

		onInit: function () {
			this.oView = this.getView();
			this.oRouter = this.getOwnerComponent().getRouter();
			var i18nModel = new ResourceModel({
				bundleName: "Scheduling.OM-Cockpit-SchedulingDashboard.i18n.i18n"
			});
			this.getView().setModel(i18nModel, "i18n");
			this.oBundle = this.getView().getModel("i18n").getResourceBundle();
			this.initTipoOrdemModel();
			this.getOwnerComponent().getModel("filterDashboard").setData({
				TipoOrdem: []
			});

			var FilterModel = new JSONModel({
				Filters: {
					"Arbpl": "",
					"Werks": "",
					"Week": ""
				}
			});

			this.oView.setModel(FilterModel, "filterModel");

			// Início - Gabriel Aquino - C06218865 - US1724012 - 20/06/2025
			// Campo Número Semana dropdown list 
			var semanaModel = new sap.ui.model.json.JSONModel({
				weekOptions: [],
				selectedWeek: "",
				nSemana: ""
			});
			this.getView().setModel(semanaModel, "semanaModel");

			this.generateWeekOptions(); // já atualiza o modelo

			// Aba Visualizar Semana Atual
			// Modelo exclusivo para a Aba Visualizar Semana Atual
			var oFilterModelVSA = new JSONModel({
				Filters: {
					Arbpl: "",
					Werks: "",
					Week: ""
				}
			});
			this.getView().setModel(oFilterModelVSA, "filterModelVSA");

			const sSemanaAtual = this.getSemanaAtualVSA(); // Ex: "202526"
			const sNumeroSemana = sSemanaAtual.slice(-2); // Ex: "26"

			const oSemanaModelVSA = new sap.ui.model.json.JSONModel({
				nSemanaVSA: sNumeroSemana,
				selectedWeekVSA: sSemanaAtual
			});

			this.getView().setModel(oSemanaModelVSA, "semanaModelVSA");

		},
		// Fim - Gabriel Aquino - C06218865 - US1724012 - 20/06/2025

		onBeforeRendering: function () {
			this.fetchingVariantsDefault();
			this.setChartModel();

			this.setOrderDateObj();
			this.setTipoOrderObj();
			this.setDefaultUserStatus();

		},

		onAfterRendering: function () {
			this.checkReturnNavigation();
		},
		loadCards: function (onButtonPress) {

			this.getView().byId("orderMaintenanceCardAtcr").setBusy(true);

			this.getView().byId("orderMaintenanceCardTipoOrdem").setBusy(true);
			this.getView().byId("orderMaintenanceCardExpireDate").setBusy(true);

			this.getView().byId("orderMaintenanceCardPieStatus").setBusy(true);

			//Início - Gabriel Aquino - C0621885 - 19/02/2024 - Card - Indicadores por prioridade do Ativo (A, B e C)

			this.getView().byId("orderMaintenanceCardPiePrioridade").setBusy(true);

			this.getView().byId("orderMaintenanceCardDeliveryS1").setBusy(true);
			this.getView().byId("demoGrid").setVisible(true);
			this.getView().byId("filterBar").setBusy(true);

			var filterModel = this._getModelFilter(),
				centerList = filterModel.getProperty("/CenterPlanningGroup");

			//Início - Gabriel Aquino - C0621885 - 13/03/2024 - Adicionando card OM-Visão por risco da carteira
			var comboCenterList = centerList.slice();
			comboCenterList.unshift({
				key: 'TODOS',
				text: this.getView().getModel("i18n").getResourceBundle().getText("txtAll")
			});
			filterModel.setProperty("/CenterPlanningGroupComboBox", comboCenterList);
			//Fim - Gabriel Aquino - C0621885 - 13/03/2024 - Adicionando card OM-Visão por risco da carteira

			var context = this;
			context.setProgressBarDueDate(0, 0, 0, 0, 0, 0);

			filterModel.setProperty("/CenterPlanningGroupComboBox", comboCenterList); // Popula o combobox do Centro de Planejamento do card GroupVisaoDataVencimento

			var comboBox = this.getView().byId("CenterPlanningGroupVisaoDataVencimentoList");
			var comboBoxList = this.getView().byId("CenterPlanningGroupVisaoDataVencimentoListTop20");
			// var comboBoxChart = this.getView().byId("CenterPlanningGroupOrderMaintenanceCardChart");

			//Início - Gabriel Aquino - C0621885 - 13/03/2024 - Adicionando card OM-Visão por risco da carteira
			var comboBoxChart = this.getView().byId("CenterPlanningGroupOrderMaintenanceCardChart");
			if (comboBoxChart.getSelectedKey() === "" || onButtonPress) {
				comboBoxChart.setSelectedKey(comboCenterList[0].key);
			}
			//Fim - Gabriel Aquino - C0621885 - 13/03/2024 - Adicionando card OM-Visão por risco da carteira

			if (comboBox.getSelectedKey() === "" || onButtonPress) {
				comboBox.setSelectedKey(comboCenterList[0].key); // Seleciona o primeiro centro do card de progresso
			}
			if (comboBoxList.getSelectedKey() === "" || onButtonPress) {
				comboBoxList.setSelectedKey(comboCenterList[0].key); // Seleciona o primeiro centro do card da lista
			}

			//Início - Gabriel Aquino - C0621885 - 12/03/2024 - Adicionando card Top20-OM
			this.orderMaintenanceExpireDateRegistersTop20();
			//Fim - Gabriel Aquino - C0621885 - 12/03/2024 - Adicionando card Top20-OM

			//Início - Gabriel Aquino - C0621885 - 12/03/2024 - Adicionando card OM-Visão por risco da carteira
			this.onPressButtonOrderOrderMaintenanceCardChart();
			//Fim - Gabriel Aquino - C0621885 - 12/03/2024 - Adicionando card OM-Visão por risco da carteira
			this.onLoadS1Card();
			this.loadCounts();

		},

		setModelPieStatus: function () {

			var oModel = this.getView().getModel();

			var aData = [{
				Index: 0,
				Status: this.getView().getModel("i18n").getResourceBundle().getText("keyAGPR"),
				Count: oModel.getProperty("/orderMaintenanceQTDOrdem_AGPR")
			}, {
				Index: 1,
				Status: this.getView().getModel("i18n").getResourceBundle().getText("keyAGRP"),
				Count: oModel.getProperty("/orderMaintenanceQTDOrdem_AGRP")
			}, {
				Index: 2,
				Status: this.getView().getModel("i18n").getResourceBundle().getText("keyAGEF"),
				Count: oModel.getProperty("/orderMaintenanceQTDOrdem_AGEF")
			}, {
				Index: 3,
				Status: this.getView().getModel("i18n").getResourceBundle().getText("keyAGMO"),
				Count: oModel.getProperty("/orderMaintenanceQTDOrdem_AGMO")
			}];

			this.getView().getModel().setProperty("/statusChartObj", aData);

		},
		setModelPiePrioridade: function () {

			var oModel = this.getView().getModel();

			var aData = [{
				Index: 0,
				Prioridade: this.getView().getModel("i18n").getResourceBundle().getText("keyA"),
				Count: oModel.getProperty("/orderMaintenanceABCIndicatorA")
			}, {
				Index: 1,
				Prioridade: this.getView().getModel("i18n").getResourceBundle().getText("keyB"),
				Count: oModel.getProperty("/orderMaintenanceABCIndicatorB")
			}, {
				Index: 2,
				Prioridade: this.getView().getModel("i18n").getResourceBundle().getText("keyC"),
				Count: oModel.getProperty("/orderMaintenanceABCIndicatorC")
			}, {
				Index: 3,
				Prioridade: this.getView().getModel("i18n").getResourceBundle().getText("keySP"),
				Count: oModel.getProperty("/orderMaintenanceABCIndicatorSP")
			}];

			this.getView().getModel().setProperty("/prioridadeChartObj", aData);

		},

		onSearch: function (oEvent) {
			var input = this.getView().byId("CenterPlanningGroup"),
				objFilter = this.getObjFilters();

			if (objFilter.CenterPlanningGroup.length > 0) {
				if (input) {
					input.setValueState(sap.ui.core.ValueState.None);
				}
				var onButtonPress = oEvent !== undefined ? true : false;
				this.loadCards(onButtonPress);
			} else {
				if (input) {
					input.setValueState(sap.ui.core.ValueState.Error);
				}
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgPreCntPlan"));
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

			// var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters(); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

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

		orderMaintenanceWaitingWorkshop: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters();
			oDataFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, "AGOF"));

			var tile = this.getView().byId("workshopTile");
			var info = this.getView().byId("workshopInfo");

			var path = "/OrdemManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					jModel.setProperty("/orderMaintenanceAGOF", odata);
					tile.setBusy(false);
					info.setVisible(true);
				}
			});
		},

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

			var info = this.getView().byId("materialInfo");

			var path = "/OrdemManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					jModel.setProperty("/orderMaintenanceWaitingAllMaterials", odata);

					info.setVisible(true);
				}
			});
		},

		//////INICIO/////// Card Gráfico Pizza: Visão por risco da carteira - AGMT /////////////

		buildPromiseOrderMaintenanceChartRiskAGMT: function (statusRisco, textoRisco, centro, arrayFilterUserStatusObj) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getCockpitModel(),
					oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro);

				if (arrayFilterUserStatusObj && arrayFilterUserStatusObj.length > 0) {
					oDataFilters = oDataFilters.concat(arrayFilterUserStatusObj);
				}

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
				oDataFilters = this.getFiltersReplacingCenterPlanningGroup(centro);

			if (arrayFilterUserStatusObj && arrayFilterUserStatusObj.length > 0) {
				oDataFilters = arrayFilterUserStatusObj.concat(oDataFilters);
			}

			var path = "/OrdemManutencaoSet/$count";
			oModel.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					this.getView().getModel().setProperty("/orderMaintenanceChartRiskCount", odata);
				}.bind(this),
				error: function (e) {
					this.getView().getModel().setProperty("/orderMaintenanceChartRiskCount", 0);
				}.bind(this)
			});
		},
		//////FIM/////// Card Gráfico Pizza: Visão por risco da carteira - AGMT /////////////

		// Início - Gabriel Silva - C0621885 - 18/07/2025 - Correção de Bug 1756822 --
		readODataAndProcess: function (params) {
			var path = params.path;
			var filters = params.filters;
			var selectFields = params.selectFields;
			var fieldsToProcess = params.fieldsToProcess;
			var callback = params.callback;
			var errorMessage = params.errorMessage || "errorMsgOrderData";
			var busyControlId = params.busyControlId;

			var oModel = this.getCockpitModel();
			var view = this.getView();

			if (busyControlId) {
				view.byId(busyControlId).setBusy(true);
			}

			oModel.read(path, {
				filters: filters,
				urlParameters: {
					"$select": selectFields.join(",")
				},
				success: function (odata) {
					this.processODataSuccess(odata, fieldsToProcess, function (totals) {
						if (typeof callback === "function") {
							callback.call(this, totals);
						}
					}.bind(this));
				}.bind(this),
				error: function () {
					MessageToast.show(this.oBundle.getText(errorMessage));
					if (busyControlId) {
						view.byId(busyControlId).setBusy(false);
					}
				}.bind(this)
			});
		},

		processODataSuccess: function (odata, fields, callback) {
			var totals = fields.reduce(function (acc, field) {
				acc[field] = odata.results.reduce(function (sum, item) {
					return sum + (item[field] || 0);
				}, 0);
				return acc;
			}, {});

			if (typeof callback === "function") {
				callback(totals);
			}
		},

		//Início - Gabriel Aquino - C0621885 - 12/03/2024 - Adicionando card OM-Visão por risco da carteira
		onPressButtonOrderOrderMaintenanceCardChart: function () {
			var oModel = this._getModelFilter();
			var filters = this._montarFiltrosCombinados(oModel);
			var fields = this._getCamposParaConsulta();

			this.readODataAndProcess({
				path: "/DashProgramadorOrdemSet",
				filters: filters,
				selectFields: fields,
				fieldsToProcess: fields,
				busyControlId: "orderMaintenanceCardChart",
				callback: this._processarResultadosOrdemManutencao.bind(this)
			});
		},

		_montarFiltrosCombinados: function (oModel) {
			var filters;
			var userStatus = oModel.getProperty("/UserStatusChart");
			var centro = oModel.getProperty("/CenterPlanningGroupComboBoxselectedKey");

			var arrayFilterObj = (userStatus && userStatus.length > 0) ? this.createArrayObjFilters(this.getKeyFromObjFilters(userStatus),
				"TxtStatusUsuario", true) : [];

			if (centro === "TODOS") {
				filters = this.getFilters(true, true);
			} else {
				filters = this.getFiltersReplacingCenterPlanningGroup(centro, true, true, false);
			}

			if (arrayFilterObj.length > 0) {
				filters = filters.concat(arrayFilterObj);
			}

			filters.push(new Filter("Language", FilterOperator.EQ, this.getLanguageServices()));
			return filters;
		},

		_getCamposParaConsulta: function () {
			return [
				"QTDOrdem", "QTDOrdemRiscoBaixo", "QTDOrdemRiscoMedio", "QTDOrdemRiscoAlto",
				"QTDOrdemRiscoMuitoAlto", "QTDOrdemRiscoEmergencial", "QTDOrdemRiscoGRN",
				"QTDOrdemRiscoSemClassif", "QTDAgprSemVPTS", "QTDAgrpSemVPTS",
				"QTDAgmoSemVPTS", "QTDAgefSemVPTS"
			];
		},

		_processarResultadosOrdemManutencao: function (totals) {
			var model = this.getView().getModel();

			this.setChartData(
				totals.QTDOrdem,
				totals.QTDOrdemRiscoBaixo || null,
				totals.QTDOrdemRiscoMedio || null,
				totals.QTDOrdemRiscoAlto || null,
				totals.QTDOrdemRiscoMuitoAlto || null,
				totals.QTDOrdemRiscoEmergencial || null,
				totals.QTDOrdemRiscoGRN || null,
				totals.QTDOrdemRiscoSemClassif || null
			);

			var somaVPTS = this._somarCamposVPTS(totals);
			model.setProperty("/orderMaintenanceChartRiskCount", totals.QTDOrdem);
			model.setProperty("/orderMaintenanceChartRiskSemVPTS", somaVPTS);

			var card = this.getView().byId("orderMaintenanceCardChart");
			if (card) {
				card.setBusy(false);
			}
		},

		_somarCamposVPTS: function (totals) {
			var campos = [
				"QTDAgprSemVPTS",
				"QTDAgrpSemVPTS",
				"QTDAgmoSemVPTS",
				"QTDAgefSemVPTS"
			];

			var soma = 0;
			for (var i = 0; i < campos.length; i++) {
				var campo = campos[i];
				if (totals[campo]) {
					soma += totals[campo];
				}
			}
			return soma;
		},

		// Fim - Gabriel Silva - C0621885 - 18/07/2025 - Correção de Bug 
		//Fim - - Gabriel Aquino - C0621885 - 12/03/2024 - Adicionando card OM-Visão por risco da carteira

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
					oDataFilters = this.getFilters();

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
					oDataFilters = this.getFilters();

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
						if (odata.results[0]) {
							resolved(odata.results[0].SLAORDER);
						} else {
							resolved(null);
						}
					}.bind(this),
					error: function () {

						resolved(null);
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
						this.getView().getModel().setProperty("/orderMaintenanceCountCardExpireDate", 0);
						this.getView().getModel().setProperty("/orderDateObj", []);
						this.getView().byId("orderMaintenanceCardExpireDate").setBusy(false);
						this.getView().byId("filterBar").setBusy(false);
						this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setText((this.getView().getModel("i18n").getResourceBundle()
							.getText("setTxtNoSLA")));
						this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setType("Warning");
						this.getView().byId("orderMaintenanceCardExpireDateMessageStrip").setVisible(true);
					}
				}.bind(this));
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
					this.getView().byId("filterBar").setBusy(false);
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
							title: this.getView().getModel("i18n").getResourceBundle().getText("ttlError"),
							quantity: 0,
							color: "Error",
							percentage: 0,
							sla: 0
						});
					}
				});
			}.bind(this));
		},

		// Início - Gabriel Silva - C0621885 - 18/07/2025 - Correção de Bug 1756822
		onPressButtonOrderProgressBar: function () {
			const oModel = this._getModelFilter();
			let userStatus = oModel.getProperty("/UserStatus");
			let arrayFilterObj;

			if (userStatus && userStatus.length > 0) {
				userStatus = this.getKeyFromObjFilters(userStatus);
				arrayFilterObj = this.createArrayObjFilters(userStatus, "TxtStatusUsuario", true);
			}

			const centro = oModel.getProperty("/CenterPlanningGroupDateComboBoxselectedKey");
			let filters = centro === 'TODOS' ? this.getFilters(true, true) : this.getFiltersReplacingCenterPlanningGroup(centro, true, true,
				false);

			if (arrayFilterObj && arrayFilterObj.length > 0) {
				filters = filters.concat(arrayFilterObj);
			}

			filters.push(new Filter("Language", FilterOperator.EQ, this.getLanguageServices()));

			const fields = [
				"QTDOrdem", "QTDOrdemSemData", "QTDOrdemVencida",
				"QTDOrdemAteSLA", "QTDOrdemAposSLA", "SLAOrdem"
			];

			this.readODataAndProcess({
				path: "/DashProgramadorOrdemSet",
				filters: filters,
				selectFields: fields,
				fieldsToProcess: fields,
				busyControlId: "orderMaintenanceCardExpireDate",
				callback: function (totals) {
					const model = this.getView().getModel();
					this.setProgressBarDueDate(
						totals.QTDOrdem,
						totals.QTDOrdemSemData,
						totals.QTDOrdemVencida,
						totals.QTDOrdemAteSLA,
						totals.QTDOrdemAposSLA,
						totals.SLAOrdem
					);
					model.setProperty("/orderMaintenanceCountCardExpireDate", totals.QTDOrdem);
					this.getView().byId("orderMaintenanceCardExpireDate").setBusy(false);
				}.bind(this)
			});
		},

		// Fim - Gabriel Silva - C0621885 - 18/07/2025 - Correção de Bug 1756822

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
				if (centro === "TODOS") {
					arrayFilterObj = this.getFilters(true, true);
				} else {
					arrayFilterObj = this.getFiltersReplacingCenterPlanningGroup(centro, true);
				}

			}

			if (UserStatusList && UserStatusList.length > 0) {
				UserStatusList = this.getKeyFromObjFilters(UserStatusList);

				var arrayFilterObjUserStatus = this.createArrayObjFilters(UserStatusList, "TxtStatusUsuario", true);

				arrayFilterObj = arrayFilterObj.concat(arrayFilterObjUserStatus);
			}

			var comboBox = this.getView().byId("listOrderMaintenanceCardExpireDateRegisters");

			var oSorter = new Sorter({
				path: "DataVencimento",
				descending: false
			});

			var serviceLanguage = this.getLanguageServices();
			arrayFilterObj.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));

			comboBox.bindAggregation("items", {
				path: "oModelCockpitOM_BWHANA>/DashOrdemListaSet",
				//path: "oModelCockpitOM_BWHANA>/OrdemManutencaoSet",
				template: this.getView().byId("columnListItemOrderMaintenance"),
				templateShareable: true,
				filters: arrayFilterObj,
				sorter: oSorter,
				length: 20
			});

		},

		//Início - Gabriel Aquino - C0621885 - 12/03/2024 - Adicionando card Top20-OM
		orderMaintenanceExpireDateRegistersTop20: function () {
			var filterModel = this._getModelFilter(),
				UserStatusList = filterModel.getProperty("/UserStatusList"),
				comboBoxList = this.getView().byId("CenterPlanningGroupVisaoDataVencimentoListTop20"),
				centro = comboBoxList.getSelectedKey(),
				arrayFilterObj = [];

			if (centro && centro.length > 0) {
				if (centro == 'TODOS') {
					arrayFilterObj = this.getFilters(true, true);
				} else {
					arrayFilterObj = this.getFiltersReplacingCenterPlanningGroup(centro, true, true, false);
				}
			}

			if (UserStatusList && UserStatusList.length > 0) {
				UserStatusList = this.getKeyFromObjFilters(UserStatusList);

				var arrayFilterObjUserStatus = this.createArrayObjFilters(UserStatusList, "TxtStatusUsuario", true);

				arrayFilterObj = arrayFilterObj.concat(arrayFilterObjUserStatus);
			}

			var comboBox = this.getView().byId("listOrderMaintenanceCardExpireDateRegisters");
			var oSorter = new Sorter({
				path: "DataVencimento",
				descending: false
			});

			var serviceLanguage = this.getLanguageServices();
			arrayFilterObj.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));

			comboBox.bindAggregation("items", {
				path: "oModelCockpitOM_BWHANA>/DashOrdemListaSet",
				template: this.getView().byId("columnListItemOrderMaintenance"),
				templateShareable: true,
				filters: arrayFilterObj,
				sorter: oSorter,
				length: 20
			});
		},
		//Fim - Gabriel Aquino - C0621885 - 12/03/2024 - Adicionando card Top20-OM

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

			var oDataFilters = this.getFilters(); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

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

			var oDataFilters = this.getFilters(); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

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

			var oDataFilters = this.getFilters(); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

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

			var oDataFilters = this.getFilters(); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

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

		orderMaintenanceAfterExpired: function () {
			var jModel = this.getView().getModel();

			var tile = this.getView().byId("orderExpiredTile");
			var info = this.getView().byId("orderExpiredInfo");

			var oDataFilters = this.getFilters(); //Parametro "true" para não enviar os filtros de StatusUSuario ABER e LIB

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
		navigationFromBarMicroChart: function (oControlEvent) {

			var contextRowNumber = oControlEvent.getParameter("bar"),
				selectedIndex = contextRowNumber.getProperty("label");

			switch (selectedIndex) {
			case this.getView().getModel("i18n").getResourceBundle().getText("indicadorA"):
				this.navigationTile('orderABCIndicatorATile', true);
				break;
			case this.getView().getModel("i18n").getResourceBundle().getText("indicadorB"):
				this.navigationTile('orderABCIndicatorBTile', true);
				break;
			case this.getView().getModel("i18n").getResourceBundle().getText("indicadorC"):
				this.navigationTile('orderABCIndicatorCTile', true);
				break;
			case this.getView().getModel("i18n").getResourceBundle().getText("indicadorSP"):
				this.navigationTile('orderABCIndicatorSPTile', true);
				break;
			}
		},
		navigationFromPiePrioridade: function (oEvent) {

			var contextRowNumber = oEvent.getSource().vizSelection()[0].data._context_row_number,
				objChart = this.getView().getModel().getProperty("/prioridadeChartObj"),
				selectedIndex = objChart[contextRowNumber].Index;

			switch (selectedIndex) {
			case 0:
				this.navigationTile('orderABCIndicatorATile');
				break;
			case 1:
				this.navigationTile('orderABCIndicatorBTile');
				break;
			case 2:
				this.navigationTile('orderABCIndicatorCTile');
				break;
			case 3:
				this.navigationTile('orderABCIndicatorSPTile');
				break;
			}
		},
		navigationFromPieStatus: function (oEvent) {

			var contextRowNumber = oEvent.getSource().vizSelection()[0].data._context_row_number,
				objChart = this.getView().getModel().getProperty("/statusChartObj"),
				selectedIndex = objChart[contextRowNumber].Index;

			switch (selectedIndex) {
			case 0:
				this.navigationTile('orderQTDOrdem_AGPRTile');
				break;
			case 1:
				this.navigationTile('orderQTDOrdem_AGRPTile');
				break;
			case 2:
				this.navigationTile('orderQTDOrdem_AGEFTile');
				break;
			case 3:
				this.navigationTile('orderQTDOrdem_AGMOTile');
				break;
			}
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

			var oDataFilters;

			if (comboBoxSelectedKey === "TODOS") {
				oDataFilters = this.getFilters();
			} else {
				oDataFilters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey);
			}

			var oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey), // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox
				hash = "",
				objParams;

			var i18nModel = this.getView().getModel("i18n").getResourceBundle();

			filters.push(new Filter("CodOrdem", FilterOperator.EQ, objSelected.CodOrdem));

			objParams = {
				"cardTitle": i18nModel.getText("cardTitleOrdManVisDatVenc"),
				"filters": filters,
				"formFiltersDashboard": [{
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblCodOrd"),
					"key": [objSelected.CodOrdem]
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

			if (comboBoxSelectedKey != "TODOS") {

				objKeys.find(function (item) { // Troca todos os Centros de planejamento selecionados no topo da tela, pelo selecionado no combobox de dentro do card
					if (item.label === i18nModel.getText("lblCP")) {
						item.key = comboBoxSelectedKey;
					}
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

		//Início - Gabriel Aquino - C0621885 - 12/03/2024 - Adicionando card OM-Visão por risco da carteira
		navigationFromChart: function (oEvent) {
			var oModelI18n = this.getView().getModel("i18n").getResourceBundle();
			this.getView().setBusy(true);
			//var selectedStatus = oEvent.getSource().vizSelection()[0].data.Status,
			var contextRowNumber = oEvent.getSource().vizSelection()[0].data._context_row_number,
				objChart = this.getView().getModel().getProperty("/orderChartObj"),
				selectedStatus = objChart[contextRowNumber].IdStatus,
				oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				objKeys = this.getObjWithKeys(true, false),
				hash = "",
				objParams = {},
				filterModel = this._getModelFilter(),
				UserStatusList = filterModel.getProperty("/UserStatusChart"), // Pega os tokens selecionados no filtro de Status de Usuário do card
				comboBoxSelectedKey = filterModel.getProperty("/CenterPlanningGroupComboBoxselectedKey"), // Recupera  a Key do comboBox de centro de planejamento do card

				filters;
			var _ = undefined;
			if (comboBoxSelectedKey == 'TODOS') {
				filters = this.getFilters(_, _);
			} else {
				filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey, _, true, false); // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox
			}
			switch (selectedStatus) {
				//case "Baixo":
			case 1:
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 1));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Baixo"));
				objParams = {
					"cardTitle": oModelI18n.getText("cardTitleOrdManVisRiscCart"),
					"filters": filters,
					"formFiltersDashboard": [{
						"label": oModelI18n.getText("lblRisco"),

						"key": [oModelI18n.getText("keyBaixo")]
					}]
				};
				break;

			case 2:

				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 2));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Médio"));
				objParams = {
					"cardTitle": oModelI18n.getText("cardTitleOrdManVisRiscCart"),
					"filters": filters,
					"formFiltersDashboard": [{
						"label": oModelI18n.getText("lblRisco"),

						"key": [oModelI18n.getText("keyMedio")]
					}]
				};
				break;
				//case "Alto":
			case 3:
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 3));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Alto"));
				objParams = {
					"cardTitle": oModelI18n.getText("cardTitleOrdManVisRiscCart"),
					"filters": filters,
					"formFiltersDashboard": [{
						"label": oModelI18n.getText("lblRisco"),
						//"key": ["Alto"]
						"key": [oModelI18n.getText("keyAlto")]
					}]
				};
				break;
				//case "Muito Alto":
			case 4:
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 4));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Muito Alto"));
				objParams = {
					"cardTitle": oModelI18n.getText("cardTitleOrdManVisRiscCart"),
					"filters": filters,
					"formFiltersDashboard": [{
						"label": oModelI18n.getText("lblRisco"),
						//"key": ["Muito Alto"]
						"key": [oModelI18n.getText("keyMuitoAlto")]
					}]
				};
				break;
				//case "Emergencial":
			case 5:
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 5));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "Emergencial"));
				objParams = {
					"cardTitle": oModelI18n.getText("cardTitleOrdManVisRiscCart"),
					"filters": filters,
					"formFiltersDashboard": [{
						"label": oModelI18n.getText("lblRisco"),
						//"key": ["Emergencial"]
						"key": [oModelI18n.getText("keyEmergencial")]
					}]
				};
				break;
				//case "GRN":
			case 6:
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, 6));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));
				objParams = {
					"cardTitle": oModelI18n.getText("cardTitleOrdManVisRiscCart"),
					"filters": filters,
					"formFiltersDashboard": [{
						"label": oModelI18n.getText("lblRisco"),
						"key": [oModelI18n.getText("keyGNR")]
					}]
				};
				break;
				//case "S/classificação":
			case 7:
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, null));

				objParams = {
					"cardTitle": oModelI18n.getText("cardTitleOrdManVisRiscCart"),
					"filters": filters,
					"formFiltersDashboard": [{
						"label": oModelI18n.getText("lblRisco"),
						//"key": ["Sem classificação"]
						"key": [oModelI18n.getText("keySemClass")]
					}]
				};
				break;
			}

			if (UserStatusList && UserStatusList.length > 0) {
				UserStatusList = this.getKeyFromObjFilters(UserStatusList);
				objParams.filters = filters.concat(this.createArrayObjFilters(UserStatusList, "TxtStatusUsuario", true));

				objParams.formFiltersDashboard.push({
					"label": oModelI18n.getText("lblStatusUser"),
					"key": UserStatusList
				});
			}
			if (comboBoxSelectedKey != 'TODOS') {
				objKeys.find(function (item) { // Troca todos os Centros de planejamento selecionados no topo da tela, pelo selecionado no combobox de dentro do card
					if (item.label === oModelI18n.getText("lblCntPlan")) {
						item.key = comboBoxSelectedKey;
					}
				});

			}

			objParams.formFiltersDashboard.push({
				"label": oModelI18n.getText("lblStatusSist"),
				//"key": ["ABER", "LIB"]
				"key": [oModelI18n.getText("keyABER"),
					oModelI18n.getText("keyLIB")
				]
			});

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "OrderList");
		},
		//Fim - Gabriel Aquino - C0621885 - 12/03/2024 - Adicionando card OM-Visão por risco da carteira

		//Navigation Order
		navigationFromProgressBarDueDate: function (oEvent) {
			var oModelI18n = this.getView().getModel("i18n").getResourceBundle();
			this.getView().setBusy(true);
			var selectedStatus = oEvent.getSource().getBindingContextPath(),
				oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				oModelFilter = this._getModelFilter(),
				oModel = this.getView().getModel(),
				objLine = oModel.getProperty(selectedStatus), // Recupera o objeto da linha selecionada
				objKeys = this.getObjWithKeys(true, false), // Recupera as chaves dos filtros do cabeçalho
				hash = "",
				objParams = {},
				comboBox = this.getView().byId("CenterPlanningGroupVisaoDataVencimentoList"), // Recupera o comboBox de centro do Card

				comboBoxSelectedKey = comboBox.getSelectedKey(), // Recupera o centro selecionado do comboBox
				userStatus = oModelFilter.getProperty("/UserStatus"), // Recupera os status de usuário selecionados no card
				//filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey); // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox
				filters;
			var _ = undefined;
			if (comboBoxSelectedKey == 'TODOS') {
				filters = this.getFilters(false, true);
			} else {
				filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey, _, true, false); // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox
			}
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
				"cardTitle": oModelI18n.getText("cardTtlOMvis"),
				"filters": filters,
				"formFiltersDashboard": [{
					"label": oModelI18n.getText("lblDataVenc"),
					"key": objLine.title
				}]
			};

			if (userStatus && userStatus.length > 0) {
				userStatus = this.getKeyFromObjFilters(userStatus);

				objParams.filters = filters.concat(this.createArrayObjFilters(userStatus, "TxtStatusUsuario", true));

				objParams.formFiltersDashboard.push({
					"label": oModelI18n.getText("lblStatusUser"),
					"key": userStatus
				});
			}

			if (comboBoxSelectedKey != 'TODOS') {

				objKeys.find(function (item) { // Troca todos os Centros de planejamento selecionados no topo da tela, pelo selecionado no combobox de dentro do card
					if (item.label === oModelI18n.getText("lblCntPlan")) {
						item.key = comboBoxSelectedKey;
					}
				});
			}

			objParams.formFiltersDashboard.push({
				"label": oModelI18n.getText("lblStatusSist"),
				//"key": ["ABER", "LIB"]
				"key": [oModelI18n.getText("keyABER"),
					oModelI18n.getText("keyLIB")
				]
			});

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "OrderList");
		},

		//Início - Gabriel Aquino - C0621885 - 12/03/2024 - Card Top20-OM
		navigationFromOrderList: function (oEvent) {
			var oModelI18n = this.getView().getModel("i18n").getResourceBundle();
			this.getView().setBusy(true);

			var oModel = this.getCockpitModel(),
				objKeys = this.getObjWithKeys(true, false), // Recupera as chaves dos filtros do cabeçalho 
				selectedItem = oEvent.getSource().getSelectedContextPaths()[0], // Pega o caminho do objeto selecionado
				objSelected = oModel.getProperty(selectedItem), // Pega o objeto inteiro direto na model
				filterModel = this._getModelFilter(),
				UserStatusList = filterModel.getProperty("/UserStatusList"), // Pega os tokens selecionados no filtro de Status de Usuário do card
				comboBoxList = this.getView().byId("CenterPlanningGroupVisaoDataVencimentoListTop20"), // Recupera o comboBox de centro de planejamento do card
				comboBoxSelectedKey = comboBoxList.getSelectedKey(), // Seleciona a Key do centro selecionado
				oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				filters, // = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey), // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox

				objParams;
			var _ = undefined;
			if (comboBoxSelectedKey == 'TODOS') {
				filters = this.getFilters(_, _);
			} else {
				filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey, true, true, false); // Monta o filtro do cabeçalho substituindo o filtro de centro de planejamento para o centro selecionado no comboBox
			}
			filters.push(new Filter("CodOrdem", FilterOperator.EQ, objSelected.CodOrdem));

			objParams = {
				"cardTitle": oModelI18n.getText("cardTtlOMvis"),
				"filters": filters,
				"formFiltersDashboard": [{
					"label": oModelI18n.getText("lblCodOrd"),
					"key": [objSelected.CodOrdem]
				}]
			};

			if (UserStatusList && UserStatusList.length > 0) {
				UserStatusList = this.getKeyFromObjFilters(UserStatusList);

				objParams.filters = filters.concat(this.createArrayObjFilters(UserStatusList, "TxtStatusUsuario", true));

				objParams.formFiltersDashboard.push({
					"label": oModelI18n.getText("lblStatusUser"),
					"key": UserStatusList
				});
			}

			if (comboBoxSelectedKey != 'TODOS') {
				objKeys.find(function (item) { // Troca todos os Centros de planejamento selecionados no topo da tela, pelo selecionado no combobox de dentro do card
					if (item.label === oModelI18n.getText("lblCntPlan")) {
						item.key = comboBoxSelectedKey;
					}
				});
			}

			objParams.formFiltersDashboard.push({
				"label": oModelI18n.getText("lblStatusSist"),
				//"key": ["ABER", "LIB"]
				"key": [oModelI18n.getText("keyABER"),
					oModelI18n.getText("keyLIB")
				]
			});

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "OrderList");
		},
		//Fim - Gabriel Aquino - C0621885 - 12/03/2024 - Card Top20-OM

		navigationFromProgressBarWithoutMaterial: function (oEvent) {
			this.getView().setBusy(true);
			var selectedStatus = oEvent.getSource().getBindingContextPath(),
				oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				oModelFilter = this._getModelFilter(),
				oModel = this.getView().getModel(),
				objLine = oModel.getProperty(selectedStatus), // Recupera o objeto da linha selecionada
				objKeys = this.getObjWithKeys(), // Recupera as chaves dos filtros do cabeçalho
				filters = this.getFilters(),
				objParams = {};

			filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
				"keyAGMT")));
			filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
				"keyLIB")));
			filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
				"keyABER")));
			filters.push(new Filter("QtdeRequisitada", FilterOperator.EQ, 0));
			filters = this.filtroRiscoCMA(filters, objLine.IdStatus);
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();

			objParams = {
				"cardTitle": i18nModel.getText("cardTitleOrdManVisDatVenc"),
				"filters": filters,
				"formFiltersDashboard": [{
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblRisco"),
					"key": [objLine.title]
				}, {
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
					"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGMT")]
				}, {
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
					"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
						this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
					]
				}, {
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblEM"),
					"key": [this.getView().getModel("i18n").getResourceBundle().getText("keySemMaterial")]
				}]
			};

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "OrderList");
		},

		//start--refat
		handleDeliveryTile: function (statusKey) {
			var filters = this.getFilters(false, true);
			var setAndFilters = [];

			var appLang = sap.ui.getCore().getConfiguration().getLanguage();
			var bwLang = appLang.startsWith("pt") ? "P" : "E";
			var locale = sap.ui.getCore().getConfiguration().getLocale().toString();

			var statusSistema1 = (bwLang === "P") ? "ABER" : "REL";
			var statusSistema2 = (bwLang === "P") ? "LIB" : "CRTD";
			var statusSistemaExcluido = (bwLang === "P") ? "LBRJ" : "RELR";

			var statusUsuarioMap = {
				AGPR: {
					pt: "AGPR",
					en: "WASC"
				},
				AGRP: {
					pt: "AGRP",
					en: "WRES"
				},
				AGEF: {
					pt: "AGEF",
					en: "WAET"
				},
				AGMO: {
					pt: "AGMO",
					en: "WALB"
				}
			};
			var statusUsuario = statusUsuarioMap[statusKey][bwLang === "P" ? "pt" : "en"];

			var formatDateForBW = function (date) {
				var pad = n => n < 10 ? '0' + n : n;
				return date.getFullYear().toString() + pad(date.getMonth() + 1) + pad(date.getDate());
			};

			var getISOMonday = function (date) {
				var day = date.getDay();
				var diff = (day === 0 ? -6 : 1) - day;
				var monday = new Date(date);
				monday.setDate(monday.getDate() + diff);
				return monday;
			};

			var getISOSunday = function (monday) {
				var sunday = new Date(monday);
				sunday.setDate(monday.getDate() + 6);
				return sunday;
			};

			var getISOWeekNumber = function (date) {
				var target = new Date(date.valueOf());
				var dayNr = (date.getDay() + 6) % 7;
				target.setDate(target.getDate() - dayNr + 3);
				var firstThursday = new Date(target.getFullYear(), 0, 4);
				dayNr = (firstThursday.getDay() + 6) % 7;
				firstThursday.setDate(firstThursday.getDate() - dayNr + 3);
				var weekNo = 1 + Math.round(((target - firstThursday) / 86400000 - 3) / 7);
				return weekNo;
			};

			var currentDate = new Date();
			var targetDate = new Date(currentDate);
			targetDate.setDate(currentDate.getDate() + 7);

			var isoMonday = getISOMonday(targetDate);
			var isoSunday = getISOSunday(isoMonday);
			var formattedMonday = formatDateForBW(isoMonday);
			var formattedSunday = formatDateForBW(isoSunday);
			var weekNumber = getISOWeekNumber(isoMonday);

			setAndFilters.push(new Filter("DataVencimento", FilterOperator.LE, formattedSunday));
			setAndFilters.push(new Filter("DataVencimento", FilterOperator.GE, formattedMonday));
			setAndFilters.push(new Filter({
				filters: [
					new Filter("TxtStatusSistema", FilterOperator.Contains, statusSistema1),
					new Filter("TxtStatusSistema", FilterOperator.Contains, statusSistema2)
				],
				and: false
			}));
			setAndFilters.push(new Filter("TxtStatusSistema", FilterOperator.NotContains, statusSistemaExcluido));
			setAndFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, statusUsuario));
			setAndFilters.push(new Filter("Language", FilterOperator.EQ, bwLang));

			filters.push(new Filter({
				filters: setAndFilters,
				and: true
			}));

			var i18n = this.getView().getModel("i18n").getResourceBundle();

			var objParams = {
				cardTitle: this.getView().getModel("i18n").getResourceBundle().getText("ordersMaintenance") + " - " +
					i18n.getText("visaoPorSemana"),
				filters: filters,
				formFiltersDashboard: [{
					label: i18n.getText("lblSemana") + " " + weekNumber + " " + i18n.getText("labelSPlus1"),
					key: [isoMonday.toLocaleDateString(locale) + " " + i18n.getText("txtA") + " " + isoSunday.toLocaleDateString(locale)]
				}, {
					label: i18n.getText("lblUserStatus"),
					key: [statusUsuario]
				}, {
					label: i18n.getText("lblStatSist"),
					key: [statusSistema1, statusSistema2]
				}]
			};

			return objParams;
		},
		//end--refat

		navigationTile: function (tile, atcr) {
			this.getView().setBusy(true);

			var oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				objKeys = this.getObjWithKeys(),
				objParams = {},
				filters = [];

			var i18nModel = this.getView().getModel("i18n").getResourceBundle();

			switch (tile) {
			case "orderGRN_ATCRTile":
				filters = this.getFilters();

				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyATCR")));
				filters.push(new Filter("RiscoCMA", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyGRN")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyABER")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyLIB")));
				objParams = {

					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("keyATCR"), //"Ordens de manutenção - ABER AGAR",
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyATCR")]
					}, {
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]
					}, {
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblRiscoCMA"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyGRN")]
					}]
				};
				break;

				//Início - Gabriel Aquino - C0621885 - 02/02/2024 - Card - Ordem de Manutenção - AGPR
			case "orderQTDOrdem_AGPRTile":
				filters = this.getFilters();

				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGPR")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyABER")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyLIB")));

				objParams = {

					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("keyAGPR"), //Ordens de manutenção - AGRP.
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGPR")]
					}, {
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]
					}]
				};
				break;
				//Fim - Gabriel Aquino - C0621885 - 02/02/2024 - Card - Ordem de Manutenção - AGPR

				//Início - Gabriel Aquino - C0621885 - 02/02/2024 - Card - Ordem de Manutenção - AGPR
			case "orderQTDOrdem_AGRPTile":
				filters = this.getFilters();

				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGRP")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyABER")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyLIB")));

				objParams = {

					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("keyAGRP"), //Ordens de manutenção - AGRP.
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGRP")]
					}, {
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]
					}]
				};
				break;
				//AGEF
			case "orderQTDOrdem_AGEFTile":
				filters = this.getFilters();

				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGEF")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyABER")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyLIB")));

				objParams = {

					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("keyAGEF"), //Ordens de manutenção - AGEF.
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGEF")]
					}, {
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]
					}]
				};
				break;
				//AGMO
			case "orderQTDOrdem_AGMOTile":
				filters = this.getFilters();

				filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGMO")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyABER")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyLIB")));

				objParams = {

					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("keyAGMO"), //Ordens de manutenção - AGMO.
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblUserStatus"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyAGMO")]
					}, {
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]
					}]
				};
				break;
				//Fim - Gabriel Aquino - C0621885 - 02/02/2024 - Card - Ordem de Manutenção - AGPR

				//Início - Gabriel Aquino - C0621885 - 19/02/2024 - Card - Indicadores por prioridade do Ativo (A, B e C)
				//Indicador A
			case "orderABCIndicatorATile":
				filters = this.getFilters();

				if (atcr == true) {
					filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
						"keyATCR")));
					filters.push(new Filter("RiscoCMA", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
						"keyGRN")));
				}

				filters.push(new Filter("ABCIndicator", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyA")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyABER")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyLIB")));

				objParams = {

					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("indicadorA"), //Ordens de manutenção - A
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("indicadorDePrioridade"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyA")]
					}, {
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]
					}]
				};
				break;
				//Indicador B
			case "orderABCIndicatorBTile":
				filters = this.getFilters();

				if (atcr == true) {
					filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
						"keyATCR")));
					filters.push(new Filter("RiscoCMA", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
						"keyGRN")));
				}

				filters.push(new Filter("ABCIndicator", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyB")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyABER")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyLIB")));

				objParams = {

					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("indicadorB"), //Ordens de manutenção - B
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("indicadorDePrioridade"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyB")]
					}, {
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]
					}]
				};
				break;
				//Indicador C
			case "orderABCIndicatorCTile":
				filters = this.getFilters();

				if (atcr == true) {
					filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
						"keyATCR")));
					filters.push(new Filter("RiscoCMA", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
						"keyGRN")));
				}

				filters.push(new Filter("ABCIndicator", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyC")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyABER")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyLIB")));

				objParams = {

					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("indicadorC"), //Ordens de manutenção - C
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("indicadorDePrioridade"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyC")]
					}, {
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]
					}]
				};
				break;
				//Indicador R - Restante
			case "orderABCIndicatorSPTile":
				filters = this.getFilters();

				if (atcr == true) {
					filters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
						"keyATCR")));
					filters.push(new Filter("RiscoCMA", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
						"keyGRN")));
				}

				var setAndFilters = [];
				setAndFilters.push(new Filter("ABCIndicator", FilterOperator.NE, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyA")));
				setAndFilters.push(new Filter("ABCIndicator", FilterOperator.NE, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyB")));
				setAndFilters.push(new Filter("ABCIndicator", FilterOperator.NE, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyC")));

				var andFilter = new Filter({
					filters: setAndFilters,
					and: true
				});

				filters.push(andFilter);

				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyABER")));
				filters.push(new Filter("TxtStatusSistema", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyLIB")));

				objParams = {

					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("indicadorSP"), //Ordens de manutenção - R
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("indicadorDePrioridade"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keySP")]
					}, {
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]
					}]
				};
				break;
				//Inicio -  Ricardo Ferreira - C0622403 - 21/03/2024 - Adicionando card Agmt Materiais
			case "ordemAGMT_MatDispTile":
				filters = this.getFilters();

				var setAndFilters = [];
				setAndFilters.push(new Filter("Percentual", FilterOperator.GE, 1));
				setAndFilters.push(new Filter("Percentual", FilterOperator.LT, 100));
				setAndFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGMT")));

				var andFilter = new Filter({
					filters: setAndFilters,
					and: true
				});
				filters.push(andFilter);

				objParams = {

					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("ordemAGMT_MatDispTile"), //Ordens de manutenção - R
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblEM"),
						"key": ["100%"]
					}, {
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
			case "orderAGMT_SemMatTile":
				filters = this.getFilters();

				var setAndFilters = [];
				setAndFilters.push(new Filter("QtdeRequisitada", FilterOperator.EQ, 0));
				setAndFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
					"keyAGMT")));

				var andFilter = new Filter({
					filters: setAndFilters,
					and: true
				});

				filters.push(andFilter);

				objParams = {

					"cardTitle": i18nModel.getText("ordersMaintenance") + " - " + i18nModel.getText("orderAGMT_SemMatTile"), //Ordens de manutenção - R
					"filters": filters,
					"formFiltersDashboard": [{
						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblEM"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("orderAGMT_SemMatTile")]
					}, {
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
				//Fim -  Ricardo Ferreira - C0622403 - 21/03/2024 - Adicionando card Agmt Materiais
				//Fim - Gabriel Aquino - C0621885 - 19/02/2024 - Card - Indicadores por prioridade do Ativo (A, B e C)

				// Início - Gabriel Silva (C0621885) - 11/07/2025 - Adequando navegação para datas nos idiomas PT e EN.
				//start--refat
			case "deliveryS1AGPRTile":
				objParams = this.handleDeliveryTile("AGPR");
				break;

			case "deliveryS1AGRPTile":
				objParams = this.handleDeliveryTile("AGRP");
				break;

			case "deliveryS1AGEFTile":
				objParams = this.handleDeliveryTile("AGEF");
				break;

			case "deliveryS1AGMOTile":
				objParams = this.handleDeliveryTile("AGMO");
				break;
				//end--reft
				// Fim - Gabriel Silva (C0621885) - 11/07/2025 - Adequando navegação para datas nos idiomas PT e EN.

			}

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "OrderList");
		},

		navigationTileDiligenciamento: function (tile) {
			this.getView().setBusy(true);

			var objKeys = this.getObjWithKeys(),

				objParams = {};

			var i18nModel = this.getView().getModel("i18n").getResourceBundle();

			var filters = this.getFilters();

			switch (tile) {
			case "deliveryS1Tile":
				filters.push(new Filter("DiasEntregaArmazem", FilterOperator.LE, 7));
				filters.push(new Filter("ItemRejeitado", FilterOperator.EQ, 0));

				objParams = {
					"cardTitle": i18nModel.getText("warehouseDelivery") + " - " + i18nModel.getText("deliveryS1"),

					"list": "2", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [{

						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]

					}]
				};
				break;
			case "deliveryS2Tile":
				filters.push(new Filter("DiasEntregaArmazem", FilterOperator.LE, 15));
				filters.push(new Filter("ItemRejeitado", FilterOperator.EQ, 0));

				objParams = {
					"cardTitle": i18nModel.getText("warehouseDelivery") + " - " + i18nModel.getText("deliveryS2"),
					"list": "2", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [{

						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]

					}]
				};
				break;
			case "stockS1Tile":
				filters.push(new Filter("S1S2DiasEstInsuficiente", FilterOperator.LE, 7));

				objParams = {
					"cardTitle": i18nModel.getText("insufficientStock") + " - " + i18nModel.getText("deliveryS2"),
					"list": "1", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [{

						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]

					}]
				};
				break;
			case "stockS2Tile":
				filters.push(new Filter("S1S2DiasEstInsuficiente", FilterOperator.LE, 15));

				objParams = {
					"cardTitle": i18nModel.getText("insufficientStock") + " - " + i18nModel.getText("deliveryS2"),
					"list": "1", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [{

						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]

					}]
				};
				break;
			case "orderExpiredTile":
				filters.push(new Filter("ChegadaMatAposVencKey", FilterOperator.EQ, 1));
				filters.push(new Filter("ItemRejeitado", FilterOperator.EQ, 0));

				objParams = {
					"cardTitle": i18nModel.getText("orderMaintenanceAfterExpired") + " - " + i18nModel.getText("total"),
					"list": "2", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [{

						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]

					}]
				};
				break;
			case "deliveryS1GRNTile":
				filters.push(new Filter("DiasEntregaArmazem", FilterOperator.LE, 7));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));
				filters.push(new Filter("ItemRejeitado", FilterOperator.EQ, 0));

				objParams = {

					"cardTitle": i18nModel.getText("warehouseDelivery") + " - " + i18nModel.getText("deliveryGRNS1"), //"Entregas do armazém - Materiais (S + 1)",
					"list": "2", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [{

						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]

					}]
				};
				break;
			case "deliveryS2GRNTile":
				filters.push(new Filter("DiasEntregaArmazem", FilterOperator.LE, 15));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));
				filters.push(new Filter("ItemRejeitado", FilterOperator.EQ, 0));

				objParams = {
					"cardTitle": i18nModel.getText("warehouseDelivery") + " - " + i18nModel.getText("deliveryGRNS2"), //"Entregas do armazém - Materiais (S + 2)",
					"list": "2", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [{

						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]

					}]
				};
				break;
			case "stockS1GRNTile":
				filters.push(new Filter("S1S2DiasEstInsuficiente", FilterOperator.LE, 7));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));

				objParams = {
					"cardTitle": i18nModel.getText("insufficientStock") + " - " + i18nModel.getText("deliveryGRNS2"), //"Estoque insuficiente ou zerado - GRN (S + 1)",
					"list": "1", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [{

						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]

					}]
				};
				break;
			case "stockS2GRNTile":
				filters.push(new Filter("S1S2DiasEstInsuficiente", FilterOperator.LE, 15));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));

				objParams = {
					"cardTitle": i18nModel.getText("insufficientStock") + " - " + i18nModel.getText("deliveryGRNS2"), //"Estoque insuficiente ou zerado - GRN (S + 2)",
					"list": "1", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [{

						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]

					}]
				};
				break;
			case "orderExpiredGRNTile":
				filters.push(new Filter("ChegadaMatAposVencKey", FilterOperator.EQ, 1));
				filters.push(new Filter("ItemRejeitado", FilterOperator.EQ, 0));
				filters.push(new Filter("RiscoCMA", FilterOperator.EQ, "GRN"));

				objParams = {
					"cardTitle": i18nModel.getText("orderMaintenanceAfterExpired") + " - " + i18nModel.getText("orderMaintenanceGRN"), //"Chegada prevista após data vencimento - GRN",
					"list": "2", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
					"filters": filters,
					"formFiltersDashboard": [{

						"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
						"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
							this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
						]

					}]
				};
				break;
			}

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "DiligenceList");
		},

		crossAppNavigation: function (objParams, sObject) {

			var date = new Date();
			var dateHour = "" + date.getDate() + date.getMonth() + date.getUTCFullYear() + date.getHours() + date.getMinutes() + date.getMilliseconds();
			var storageName = "FilterStorage" + dateHour;
			//Get Storage object to use
			var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);
			//Set data into Storage
			oStorage.put(storageName, JSON.stringify(objParams));

			var modelFilter = this.getObjFilters(); //Recupera os filtros que foram preenchidos na tela 
			var storageNameViewFilters = "ViewFilter" + dateHour;
			oStorage.put(storageNameViewFilters, JSON.stringify(modelFilter)); // Cadastra no storage(área de salvamento local do navegador) os filtros que vão ser recuperados na lista de ordem.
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
				UserStatusList: UserStatusList,

			};
			var storageUserStatus = "UserStatus" + dateHour;
			oStorage.put(storageUserStatus, JSON.stringify(oData));
			sap.ushell.Container.getServiceAsync("CrossApplicationNavigation").then(function (oCrossAppNavigator) {
				oCrossAppNavigator.hrefForExternalAsync({
					target: {
						semanticObject: sObject,
						action: "Display"
					},
					params: {
						"filterName": storageName,
						"origin": "SchedulingDashboard",
						"viewFilter": storageNameViewFilters,
						"UserStatusFilter": storageUserStatus,
					}
				}).then(function (sHref) {
					oCrossAppNavigator.toExternal({
						target: {
							shellHash: sHref
						}
					});
				});
			});
		},
		// Início - Gabriel Silva - C0621885 - 18/07/2025 - Correção de Bug 1756822
		loadCounts: function () {
			var oModel = this.getCockpitModel();
			var jModel = this.getView().getModel();

			var oDataFilters = this.getFilters(true, false);
			var serviceLanguage = this.getLanguageServices();
			oDataFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));

			var orderPath = "/DashProgramadorOrdemSet";
			var context = this;

			oModel.read(orderPath, {
				filters: oDataFilters,
				urlParameters: '$select=QTDOrdem,SLAOrdem,QTDOrdemSemData,QTDOrdemVencida,QTDOrdemAteSLA,QTDOrdemAposSLA,QTDOrdemRiscoGRN,QTDOrdemATCR_RiscoGRN, QTDTipoOrdemYSS, QTDTipoOrdemYPM, QTDTipoOrdemYCM, QTDTipoOrdemYCO, QTDTipoOrdemYEM, QTDTipoOrdemYCA, QTDTipoOrdemYIM, QTDTipoOrdemYOP, QTDTipoOrdemYRR, QTDTipoOrdemYPW, QTDOrdem_AGPR, QTDOrdem_AGRP, QTDOrdem_AGEF, QTDOrdem_AGMO, ABCIndicatorA, ABCIndicatorB, ABCIndicatorC, ABCIndicatorRestante, ABCIndicatorAATCR, ABCIndicatorBATCR, ABCIndicatorCATCR, ABCIndicatorRestanteATCR, QTDAgprSemVPTS,QTDOrdemAGMT_MatDisp,QTDOrdemAGMT_SemMat,QTDItensAgprS1, QTDItensAgrpS1, QTDItensAgefS1, QTDItensAgmoS1',
				success: function (odata, response) {
					// AJUSTE: Inicializa acumuladores
					var total = {
						QTDOrdem: 0,
						QTDOrdemSemData: 0,
						QTDOrdemRiscoGRN: 0,
						QTDOrdemATCR_RiscoGRN: 0,
						QTDOrdem_AGPR: 0,
						QTDOrdem_AGRP: 0,
						QTDOrdem_AGEF: 0,
						QTDOrdem_AGMO: 0,
						ABCIndicatorA: 0,
						ABCIndicatorB: 0,
						ABCIndicatorC: 0,
						ABCIndicatorRestante: 0,
						ABCIndicatorAATCR: 0,
						ABCIndicatorBATCR: 0,
						ABCIndicatorCATCR: 0,
						ABCIndicatorRestanteATCR: 0,
						QTDAgprSemVPTS: 0,
						QTDAgrpSemVPTS: 0,
						QTDAgmoSemVPTS: 0,
						QTDAgefSemVPTS: 0,
						QTDOrdemAGMT_MatDisp: 0,
						QTDOrdemAGMT_SemMat: 0
					};

					// AJUSTE: Soma os valores de todas as linhas retornadas
					odata.results.forEach(function (item) {
						for (var key in total) {
							total[key] += item[key] || 0;
						}
					});

					// AJUSTE: Atualiza o modelo com os totais somados
					jModel.setProperty("/orderMaintenanceCount", total.QTDOrdem);
					jModel.setProperty("/orderMaintenanceSemData", total.QTDOrdemSemData);
					jModel.setProperty("/orderMaintenanceRiscoGRN", total.QTDOrdemRiscoGRN);
					jModel.setProperty("/orderMaintenanceATCR_RiscoGRN", total.QTDOrdemATCR_RiscoGRN);
					jModel.setProperty("/orderMaintenanceQTDOrdem_AGPR", total.QTDOrdem_AGPR);
					jModel.setProperty("/orderMaintenanceQTDOrdem_AGRP", total.QTDOrdem_AGRP);
					jModel.setProperty("/orderMaintenanceQTDOrdem_AGEF", total.QTDOrdem_AGEF);
					jModel.setProperty("/orderMaintenanceQTDOrdem_AGMO", total.QTDOrdem_AGMO);
					jModel.setProperty("/orderMaintenanceABCIndicatorA", total.ABCIndicatorA);
					jModel.setProperty("/orderMaintenanceABCIndicatorB", total.ABCIndicatorB);
					jModel.setProperty("/orderMaintenanceABCIndicatorC", total.ABCIndicatorC);
					jModel.setProperty("/orderMaintenanceABCIndicatorSP", total.ABCIndicatorRestante);
					jModel.setProperty("/orderMaintenanceABCIndicatorAATCR", total.ABCIndicatorAATCR);
					jModel.setProperty("/orderMaintenanceABCIndicatorBATCR", total.ABCIndicatorBATCR);
					jModel.setProperty("/orderMaintenanceABCIndicatorCATCR", total.ABCIndicatorCATCR);
					jModel.setProperty("/orderMaintenanceABCIndicatorSPATCR", total.ABCIndicatorRestanteATCR);
					jModel.setProperty("/orderMaintenanceChartSemVTPSCount", total.QTDAgprSemVPTS + total.QTDAgrpSemVPTS + total.QTDAgmoSemVPTS +
						total.QTDAgefSemVPTS);
					jModel.setProperty("/orderMaintenanceAGMT_MatDisp", total.QTDOrdemAGMT_MatDisp);
					jModel.setProperty("/orderMaintenanceAGMT_SemMat", total.QTDOrdemAGMT_SemMat);

					context.setProgressBarTipoOrdem(
						odata.results.reduce((sum, r) => sum + (r.QTDTipoOrdemYSS || 0), 0),
						odata.results.reduce((sum, r) => sum + (r.QTDTipoOrdemYPM || 0), 0),
						odata.results.reduce((sum, r) => sum + (r.QTDTipoOrdemYCM || 0), 0),
						odata.results.reduce((sum, r) => sum + (r.QTDTipoOrdemYCO || 0), 0),
						odata.results.reduce((sum, r) => sum + (r.QTDTipoOrdemYEM || 0), 0),
						odata.results.reduce((sum, r) => sum + (r.QTDTipoOrdemYCA || 0), 0),
						odata.results.reduce((sum, r) => sum + (r.QTDTipoOrdemYIM || 0), 0),
						odata.results.reduce((sum, r) => sum + (r.QTDTipoOrdemYOP || 0), 0),
						odata.results.reduce((sum, r) => sum + (r.QTDTipoOrdemYRR || 0), 0),
						odata.results.reduce((sum, r) => sum + (r.QTDTipoOrdemYPW || 0), 0),
						total.QTDOrdem
					);

					context.setModelPiePrioridade();
					context.setModelPieStatus();
					context.getView().byId("orderMaintenanceCardAtcr").setBusy(false);
					context.getView().byId("orderMaintenanceCardPieStatus").setBusy(false);
					context.getView().byId("orderMaintenanceCardPiePrioridade").setBusy(false);
					context.getView().byId("orderMaintenanceCardDeliveryS1").setBusy(false);
					context.onPressButtonOrderProgressBar();
				}.bind(this),
				// Fim - Gabriel Silva - C0621885 - 18/07/2025 - Correção de Bug 1756822
				error: function (e) {
					context.setProgressBarDueDate(0, 0, 0, 0, 0, 0);

					jModel.setProperty("/orderMaintenanceCount", 0);
					jModel.setProperty("/orderMaintenanceSemData", 0);
					jModel.setProperty("/orderMaintenanceRiscoGRN", 0);
					jModel.setProperty("/orderMaintenanceATCR_RiscoGRN", 0);
					//Início - Gabriel Aquino - C0621885 - 02/02/2024 - Card - Ordem de Manutenção - AGPR AGRP
					jModel.setProperty("/orderMaintenanceQTDOrdem_AGPR", 0);
					jModel.setProperty("/orderMaintenanceQTDOrdem_AGRP", 0);
					//Início - Gabriel Aquino - C0621885 - 04/03/2024 - AGEF e AGMO
					jModel.setProperty("/orderMaintenanceQTDOrdem_AGEF", 0);
					jModel.setProperty("/orderMaintenanceQTDOrdem_AGMO", 0);
					//Fim - Gabriel Aquino - C0621885 - 04/03/2024 - AGEF e AGMO
					//Fim - Gabriel Aquino - C0621885 - 02/02/2024 - Card - Ordem de Manutenção - AGPR AGRP

					//Início - Gabriel Aquino - C0621885 - 19/02/2024 - Card - Indicadores por prioridade do Ativo (A, B e C)
					jModel.setProperty("/orderMaintenanceABCIndicatorA", 0);
					jModel.setProperty("/orderMaintenanceABCIndicatorB", 0);
					jModel.setProperty("/orderMaintenanceABCIndicatorC", 0);
					jModel.setProperty("/orderMaintenanceABCIndicatorSP", 0);
					//Fim - Gabriel Aquino - C0621885 - 19/02/2024 - Card - Indicadores por prioridade do Ativo (A, B e C)

					jModel.setProperty("/orderMaintenanceABCIndicatorAATCR", 0);
					jModel.setProperty("/orderMaintenanceABCIndicatorBATCR", 0);
					jModel.setProperty("/orderMaintenanceABCIndicatorCATCR", 0);
					jModel.setProperty("/orderMaintenanceABCIndicatorSPATCR", 0);

					jModel.setProperty("/orderMaintenanceAGMT_MatDisp", 0);
					jModel.setProperty("/orderMaintenanceAGMT_SemMat", 0);

					this.getView().byId("orderQTDOrdem_AGPR").setBusy(false);
					this.getView().byId("orderQTDOrdem_AGRP").setBusy(false);
					//Início - Gabriel Aquino - C0621885 - 04/03/2024 - AGEF e AGMO
					this.getView().byId("orderQTDOrdem_AGEF").setBusy(false);
					this.getView().byId("orderQTDOrdem_AGMO").setBusy(false);
					//Fim - Gabriel Aquino - C0621885 - 04/03/2024 - AGEF e AGMO

					//Início - Gabriel Aquino - C0621885 - 19/02/2024 - Card - Indicadores por prioridade do Ativo (A, B e C)
					this.getView().byId("ABCIndicator_A").setBusy(false);
					this.getView().byId("ABCIndicator_B").setBusy(false);
					this.getView().byId("ABCIndicator_C").setBusy(false);
					this.getView().byId("ABCIndicator_SP").setBusy(false);
					//Fim - Gabriel Aquino - C0621885 - 19/02/2024 - Card - Indicadores por prioridade do Ativo (A, B e C)

					this.getView().byId("orderAGMT_MatDisp").setBusy(false);
					this.getView().byId("orderAGMT_SemMat").setBusy(false);

					context.setProgressBarTipoOrdem(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
					context.onPressButtonOrderProgressBar();

					MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("errorMsgOrderData")); //"Não foi possível obter dados de Ordens	
				}
			});
			context.getView().byId("filterBar").setBusy(false);
		},

		//
		setChartData: function (QTDOrdem, QTDOrdemRiscoBaixo, QTDOrdemRiscoMedio, QTDOrdemRiscoAlto, QTDOrdemRiscoMuitoAlto,
			QTDOrdemRiscoEmergencial,
			QTDOrdemRiscoGRN,
			QTDOrdemRiscoSemClassif) {
			var obj = [{
				Status: this.getView().getModel("i18n").getResourceBundle().getText("statusBaixo"),
				Quantity: parseInt(QTDOrdemRiscoBaixo, 0),
				IdStatus: 1
			}, {
				Status: this.getView().getModel("i18n").getResourceBundle().getText("statusMedio"),
				Quantity: parseInt(QTDOrdemRiscoMedio, 0),
				IdStatus: 2
			}, {
				Status: this.getView().getModel("i18n").getResourceBundle().getText("statusAlto"),
				Quantity: parseInt(QTDOrdemRiscoAlto, 0),
				IdStatus: 3
			}, {
				Status: this.getView().getModel("i18n").getResourceBundle().getText("statusMAlto"),
				Quantity: parseInt(QTDOrdemRiscoMuitoAlto, 0),
				IdStatus: 4
			}, {
				Status: this.getView().getModel("i18n").getResourceBundle().getText("statusEmerg"),
				Quantity: parseInt(QTDOrdemRiscoEmergencial, 0),
				IdStatus: 5
			}, {
				Status: "ATCR",
				Quantity: parseInt(QTDOrdemRiscoGRN, 0),
				IdStatus: 6
			}, {
				Status: this.getView().getModel("i18n").getResourceBundle().getText("statusSclassificacao"),
				Quantity: parseInt(QTDOrdemRiscoSemClassif, 0),
				IdStatus: 7
			}];

			this.getView().getModel().setProperty("/orderChartObj", obj);

		},
		//

		setProgressBarDueDate: function (QTDOrdem, QTDOrdemSemData, QTDOrdemVencida, QTDOrdemAteSLA, QTDOrdemAposSLA, SLAOrdem) {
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
			var orderObj = [];
			orderObj.push(this.progressBarPercentSlaOrdemObj(this.getView().getModel("i18n").getResourceBundle().getText("ttlSD"),
				QTDOrdemSemData, "None", percentSemData.toFixed(2), SLAOrdem));
			orderObj.push(this.progressBarPercentSlaOrdemObj(this.getView().getModel("i18n").getResourceBundle().getText("ttlVenc"),
				QTDOrdemVencida, "Error", percentVencida.toFixed(2), SLAOrdem));
			orderObj.push(this.progressBarPercentSlaOrdemObj(this.getView().getModel("i18n").getResourceBundle().getText(
					this.getView().getModel("i18n").getResourceBundle().getText("ttlAte") + " " + SLAOrdem + " " + this.getView().getModel("i18n").getResourceBundle()
					.getText("ttlDias")),
				QTDOrdemAteSLA, "Warning", percentAteSLA.toFixed(2), SLAOrdem));
			orderObj.push(this.progressBarPercentSlaOrdemObj(
				this.getView().getModel("i18n").getResourceBundle().getText("ttlApos") + " " + SLAOrdem + " " + this.getView().getModel("i18n").getResourceBundle()
				.getText("ttlDias"),
				QTDOrdemAposSLA, "Success", percentAposSLA.toFixed(2), SLAOrdem));

			this.getView().getModel().setProperty("/orderMaintenanceCountCardExpireDate", QTDOrdem);
			this.getView().getModel().setProperty("/orderDateObj", orderObj);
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

			var percentGRN = 0;
			if (QTDOrdemLIB_AGMT_SemMatRiscoGRN === 0) {
				percentGRN = 0;
			} else {
				percentGRN = (QTDOrdemLIB_AGMT_SemMatRiscoGRN / QTDOrdemLIB_AGMT_SemMat * 100).toFixed(2);
			}

			var arrayObject = [];
			arrayObject.push(this.progressBarPercentObj("ttlGRN", QTDOrdemLIB_AGMT_SemMatRiscoGRN, "None", percentGRN, 6));
			arrayObject.push(this.progressBarPercentObj("ttlEmerg", QTDOrdemLIB_AGMT_SemMatRiscoEmergencial, "None", percentEmergencial, 5));

			arrayObject.push(this.progressBarPercentObj("ttlMA", QTDOrdemLIB_AGMT_SemMatRiscoMuitoAlto, "Error", percentMuitoAlto, 4));
			arrayObject.push(this.progressBarPercentObj("ttlAlto", QTDOrdemLIB_AGMT_SemMatRiscoAlto, "Information", percentAlto, 3));
			arrayObject.push(this.progressBarPercentObj("ttlMedio", QTDOrdemLIB_AGMT_SemMatRiscoMedio, "Warning", percentMedio, 2));
			arrayObject.push(this.progressBarPercentObj("ttlBaixo", QTDOrdemLIB_AGMT_SemMatRiscoBaixo, "Success", percentBaixo, 1));

			this.getView().getModel().setProperty("/orderMaintenanceCardWithoutMaterialProgressBarCount", QTDOrdemLIB_AGMT_SemMat);

			this.getView().getModel().setProperty("/orderMaterialObj", arrayObject);

		},
		setProgressBarTipoOrdem: function (QTDTipoOrdemYSS, QTDTipoOrdemYPM, QTDTipoOrdemYCM, QTDTipoOrdemYCO, QTDTipoOrdemYEM,
			QTDTipoOrdemYCA, QTDTipoOrdemYIM, QTDTipoOrdemYOP, QTDTipoOrdemYRR, QTDTipoOrdemYPW, QTDOrdem) {

			var percentTipoOrdemYSS = 0;
			if (QTDTipoOrdemYSS === 0) {
				percentTipoOrdemYSS = 0;
			} else {
				percentTipoOrdemYSS = (QTDTipoOrdemYSS / QTDOrdem * 100).toFixed(2);
			}

			var percentTipoOrdemYPM = 0;
			if (QTDTipoOrdemYPM === 0) {
				percentTipoOrdemYPM = 0;
			} else {
				percentTipoOrdemYPM = (QTDTipoOrdemYPM / QTDOrdem * 100).toFixed(2);
			}

			var percentTipoOrdemYCM = 0;
			if (QTDTipoOrdemYCM === 0) {
				percentTipoOrdemYCM = 0;
			} else {
				percentTipoOrdemYCM = (QTDTipoOrdemYCM / QTDOrdem * 100).toFixed(2);
			}

			var percentTipoOrdemYCO = 0;
			if (QTDTipoOrdemYCO === 0) {
				percentTipoOrdemYCO = 0;
			} else {
				percentTipoOrdemYCO = (QTDTipoOrdemYCO / QTDOrdem * 100).toFixed(2);
			}

			var percentTipoOrdemYEM = 0;
			if (QTDTipoOrdemYEM === 0) {
				percentTipoOrdemYEM = 0;
			} else {
				percentTipoOrdemYEM = (QTDTipoOrdemYEM / QTDOrdem * 100).toFixed(2);
			}

			var percentTipoOrdemYCA = 0;
			if (QTDTipoOrdemYCA === 0) {
				percentTipoOrdemYCA = 0;
			} else {
				percentTipoOrdemYCA = (QTDTipoOrdemYCA / QTDOrdem * 100).toFixed(2);
			}
			var percentTipoOrdemYIM = 0;
			if (QTDTipoOrdemYIM === 0) {
				percentTipoOrdemYIM = 0;
			} else {
				percentTipoOrdemYIM = (QTDTipoOrdemYIM / QTDOrdem * 100).toFixed(2);
			}
			var percentTipoOrdemYOP = 0;
			if (QTDTipoOrdemYOP === 0) {
				percentTipoOrdemYOP = 0;
			} else {
				percentTipoOrdemYOP = (QTDTipoOrdemYOP / QTDOrdem * 100).toFixed(2);
			}
			var percentTipoOrdemYRR = 0;
			if (QTDTipoOrdemYRR === 0) {
				percentTipoOrdemYRR = 0;
			} else {
				percentTipoOrdemYRR = (QTDTipoOrdemYRR / QTDOrdem * 100).toFixed(2);
			}
			var percentTipoOrdemYPW = 0;
			if (QTDTipoOrdemYPW === 0) {
				percentTipoOrdemYPW = 0;
			} else {
				percentTipoOrdemYPW = (QTDTipoOrdemYPW / QTDOrdem * 100).toFixed(2);
			}

			var arrayObject = [];
			arrayObject.push(this.progressBarPercentTipoOrdemObj("ttlTipoOrdemYPM", QTDTipoOrdemYPM, "None", percentTipoOrdemYPM, 5, "None"));
			arrayObject.push(this.progressBarPercentTipoOrdemObj("ttlTipoOrdemYCM", QTDTipoOrdemYCM, "Warning", percentTipoOrdemYCM, 4, "None"));
			arrayObject.push(this.progressBarPercentTipoOrdemObj("ttlTipoOrdemYCO", QTDTipoOrdemYCO, "Information", percentTipoOrdemYCO, 3,
				"None"));
			arrayObject.push(this.progressBarPercentTipoOrdemObj("ttlTipoOrdemYSS", QTDTipoOrdemYSS, "Error", percentTipoOrdemYSS, 1, "None"));
			arrayObject.push(this.progressBarPercentTipoOrdemObj("ttlTipoOrdemYCA", QTDTipoOrdemYCA, "None", percentTipoOrdemYCA, 10, "None"));
			arrayObject.push(this.progressBarPercentTipoOrdemObj("ttlTipoOrdemYEM", QTDTipoOrdemYEM, "Success", percentTipoOrdemYEM, 2,
				"Indication01"));
			arrayObject.push(this.progressBarPercentTipoOrdemObj("ttlTipoOrdemYIM", QTDTipoOrdemYIM, "Warning", percentTipoOrdemYIM, 9, "None"));
			arrayObject.push(this.progressBarPercentTipoOrdemObj("ttlTipoOrdemYRR", QTDTipoOrdemYRR, "Success", percentTipoOrdemYRR, 7, "None"));
			arrayObject.push(this.progressBarPercentTipoOrdemObj("ttlTipoOrdemYOP", QTDTipoOrdemYOP, "Information", percentTipoOrdemYOP, 8,
				"None"));
			arrayObject.push(this.progressBarPercentTipoOrdemObj("ttlTipoOrdemYPW", QTDTipoOrdemYPW, "Error", percentTipoOrdemYPW, 6, "None"));

			this.getView().getModel().setProperty("/orderMaintenanceCardTipoOrdemProgressBarCount", QTDOrdem);
			this.getView().getModel().setProperty("/orderTipoOrderObj", arrayObject);
			this.getView().byId("orderMaintenanceCardTipoOrdem").setBusy(false);
			this.getView().byId("orderMaterialProgressIndicatorTipoOrdem").getItems()[5].addStyleClass("CustomListItemBG");

		},
		checkReturnNavigation: function () {
			var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);
			var filtersBeforeNavigation = oStorage.get("filtersBeforeNavigation");

			var oModelFilter = this.getView().getModel("filterDashboard");

			if (filtersBeforeNavigation) {
				var objFilters = JSON.parse(decodeURI(filtersBeforeNavigation));
				oStorage.remove("filtersBeforeNavigation");
				oModelFilter.setData({
					TipoOrdem: []
				});
				oModelFilter.setData(objFilters);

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
		},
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

		//Início - Gabriel Aquino - C0621885 - 12/03/2024 - Adicionando card OM-Visão por risco da carteira
		onPressWithOutVPTSCount: function (oEvent) {
			this.getView().setBusy(true);

			var objKeys = this.getObjWithKeys(),
				objParams = {};
			var filters;
			var comboBox = this.getView().byId("CenterPlanningGroupOrderMaintenanceCardChart"),
				comboBoxSelectedKey = comboBox.getSelectedKey();
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			var filterModel = this._getModelFilter(),
				userStatus = filterModel.getProperty("/UserStatusChart"),
				UserStatusList = filterModel.getProperty("/UserStatusChart");
			if (comboBoxSelectedKey === "TODOS") {
				filters = this.getFilters(false, true);
			} else {
				filters = this.getFiltersReplacingCenterPlanningGroup(comboBoxSelectedKey);
			}
			objParams = {
				"cardTitle": i18nModel.getText("cardTitleOrdManVisDatVenc"),
				"filters": filters,
				"formFiltersDashboard": [{
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblSemVPTS"),
					"key": [this.getView().getModel("i18n").getResourceBundle().getText("keySemVPTS")]
				}]
			};

			if (userStatus && userStatus.length > 0) {
				userStatus = this.getKeyFromObjFilters(userStatus);

				objParams.filters = filters.concat(this.createArrayObjFilters(userStatus, "TxtStatusUsuario", true));
				userStatus.push(this.getView().getModel("i18n").getResourceBundle().getText("keySemVPTS"))

				objParams.formFiltersDashboard.push({
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatusUser"),
					"key": userStatus
				});
			}

			var aTemp = [];
			aTemp.push(new Filter("TxtStatusUsuario", FilterOperator.NotContains, "VPTS"));

			var andFilter = new Filter({
				filters: aTemp,
				and: true
			});
			objParams.filters = objParams.filters.concat(andFilter);

			//objParams.filters.push(new Filter("TxtStatusUsuario", FilterOperator.NotContains, "VPTS"));

			objParams.formFiltersDashboard.push({
				"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
				"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
					this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
				]
			});

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);
			this.crossAppNavigation(objParams, "OrderList");
		},
		//Fim - Gabriel Aquino - C0621885 - 12/03/2024 - Adicionando card OM-Visão por risco da carteira

		//Início - Gabriel Aquino - C0621885 - 12/03/2024 - Adicionando card OM-Visão por risco da carteira
		onPressRiskTotalOMCount: function (oEvent) {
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
		//Fim - Gabriel Aquino - C0621885 - 12/03/2024 - Adicionando card OM-Visão por risco da carteira

		navigationFromProgressBarTipoOrdem: function (oEvent) {
			this.getView().setBusy(true);
			var selectedStatus = oEvent.getSource().getBindingContextPath(),
				oCrossAppNavigator = sap.ushell.Container.getServiceAsync("CrossApplicationNavigation"),
				oModelFilter = this._getModelFilter(),
				oModel = this.getView().getModel(),
				objLine = oModel.getProperty(selectedStatus), // Recupera o objeto da linha selecionada
				objKeys = this.getObjWithKeys(), // Recupera as chaves dos filtros do cabeçalho
				hash = "",
				objParams = {},
				userStatus = oModelFilter.getProperty("/UserStatus"); // Recupera os status de usuário selecionados no card
			var filters;

			var i18nModel = this.getView().getModel("i18n").getResourceBundle();

			filters = this.getFilters();

			filters.push(new Filter("TipoOrdem", FilterOperator.EQ, objLine.title));

			objParams = {
				"cardTitle": i18nModel.getText("cardTitleOrdManVisTipoOrdem"),
				"filters": filters,
				"formFiltersDashboard": [{
					"label": this.getView().getModel("i18n").getResourceBundle().getText("lblTipoOrdem"),
					"key": objLine.title
				}]
			};

			objParams.formFiltersDashboard.push({
				"label": this.getView().getModel("i18n").getResourceBundle().getText("lblStatSist"),
				"key": [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"),
					this.getView().getModel("i18n").getResourceBundle().getText("keyLIB")
				]
			});

			objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);

			this.crossAppNavigation(objParams, "OrderList");
		},

		setChartModel: function () {
			var obj = [];
			obj.push(this.chartModelInitialObj("statusBaixo"));
			obj.push(this.chartModelInitialObj("statusMedio"));
			obj.push(this.chartModelInitialObj("statusAlto"));
			obj.push(this.chartModelInitialObj("statusMAlta"));
			obj.push(this.chartModelInitialObj("statusEmerg"));

			this.getView().getModel().setProperty("/orderChartObj", obj);
		},

		chartModelInitialObj: function (sTitle) {
			return {
				Status: this.getView().getModel("i18n").getResourceBundle().getText(sTitle),
				Quantity: 0
			};
		},

		setTipoOrderObj: function () {
			var obj = [];
			obj.push(this.progressBarInitialObj("ttlTipoOrdemYCA", "None"));
			obj.push(this.progressBarInitialObj("ttlTipoOrdemYIM", "Warning"));
			obj.push(this.progressBarInitialObj("ttlTipoOrdemYOP", "Information"));
			obj.push(this.progressBarInitialObj("ttlTipoOrdemYRR", "Success"));
			obj.push(this.progressBarInitialObj("ttlTipoOrdemYPW", "Error"));
			obj.push(this.progressBarInitialObj("ttlTipoOrdemYPM", "None"));
			obj.push(this.progressBarInitialObj("ttlTipoOrdemYCM", "Warning"));
			obj.push(this.progressBarInitialObj("ttlTipoOrdemYCO", "Information"));
			obj.push(this.progressBarInitialObj("ttlTipoOrdemYEM", "Success"));
			obj.push(this.progressBarInitialObj("ttlTipoOrdemYSS", "Error"));

			this.getView().getModel().setProperty("/orderTipoOrderObj", obj);
		},

		setOrderMaterialObj: function () {
			var obj = [];
			obj.push(this.progressBarInitialObj("ttlEmerg", "None"));
			obj.push(this.progressBarInitialObj("ttlMA", "Error"));
			obj.push(this.progressBarInitialObj("ttlAlto", "Warning"));
			obj.push(this.progressBarInitialObj("ttlMedio", "Information"));
			obj.push(this.progressBarInitialObj("ttlBaixo", "Success"));

			this.getView().getModel().setProperty("/orderMaterialObj", obj);
		},

		setOrderDateObj: function () {
			var obj = [];
			obj.push(this.progressBarInitialObj("ttlSD", "None"));
			obj.push(this.progressBarInitialObj("ttlVenc", "Error"));
			obj.push(this.progressBarInitialObj("ttlAte", "Warning"));
			obj.push(this.progressBarInitialObj("ttlApos", "Success"));

			this.getView().getModel().setProperty("/orderDateObj", obj);
		},

		progressBarInitialObj: function (sTitle, sColor) {
			return {
				title: this.getView().getModel("i18n").getResourceBundle().getText(sTitle),
				quantity: 0,
				color: sColor,
				percentage: 0
			};
		},
		progressBarPercentTipoOrdemObj: function (sTitle, quantity, sColor, percentage, idStatus, sHightlight, sClass) {
			return {
				title: this.getView().getModel("i18n").getResourceBundle().getText(sTitle),
				quantity: parseInt(quantity, 0),
				color: sColor,
				percentage: percentage,
				IdStatus: idStatus,
				customHightlight: sHightlight
			};
		},
		progressBarPercentIDStatusObj: function (sTitle, quantity, sColor, percentage, idStatus) {
			return {
				title: this.getView().getModel("i18n").getResourceBundle().getText(sTitle),
				quantity: parseInt(quantity, 0),
				color: sColor,
				percentage: percentage,
				IdStatus: idStatus
			};
		},
		progressBarPercentSlaOrdemObj: function (sTitle, quantity, sColor, percentage, slaOrdem) {
			return {
				title: sTitle,
				quantity: parseInt(quantity, 0),
				color: sColor,
				percentage: percentage,
				sla: slaOrdem
			};
		},
		onLoadS1Card: function () {

			var oModelCockpit = this.getCockpitModel();
			var oModel = this._getModelFilter(),
				jModel = this.getView().getModel();

			var oDataFilters = this.getFilters(true, false, true);

			var select =
				"QTDOrdem, QTDItensAgprS1, QTDItensAgrpS1, QTDItensAgefS1, QTDItensAgmoS1";
			var context = this;

			context.getView().byId("orderMaintenanceCardDeliveryS1").setBusy(true);

			var serviceLanguage = this.getLanguageServices();
			oDataFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));

			oModelCockpit.read("/DashProgramadorOrdemSet", {
				filters: oDataFilters,
				urlParameters: {
					"$select": select
				},
				success: function (odata, response) {
					var map = odata.results[0];
					if (map) {
						jModel.setProperty("/orderMaintenanceCountS1", map.QTDOrdem);
						jModel.setProperty("/orderMaintenanceS1DeliveryAGPR", map.QTDItensAgprS1);
						jModel.setProperty("/orderMaintenanceS1DeliveryAGRP", map.QTDItensAgrpS1);
						jModel.setProperty("/orderMaintenanceS1DeliveryAGEF", map.QTDItensAgefS1);
						jModel.setProperty("/orderMaintenanceS1DeliveryAGMO", map.QTDItensAgmoS1);

					} else {
						jModel.setProperty("/orderMaintenanceCountS1", 0);
						jModel.setProperty("/orderMaintenanceS1DeliveryAGPR", 0);
						jModel.setProperty("/orderMaintenanceS1DeliveryAGRP", 0);
						jModel.setProperty("/orderMaintenanceS1DeliveryAGEF", 0);
						jModel.setProperty("/orderMaintenanceS1DeliveryAGMO", 0);

					}
					context.getView().byId("orderMaintenanceCardDeliveryS1").setBusy(false);
				},
				error: function (response) {
					MessageToast.show(context.oBundle.getText("errorMsgOrderData")); //"Não foi possível obter dados de Ordens
					jModel.setProperty("/orderMaintenanceS1DeliveryAGPR", 0);
					jModel.setProperty("/orderMaintenanceS1DeliveryAGRP", 0);
					jModel.setProperty("/orderMaintenanceS1DeliveryAGEF", 0);
					jModel.setProperty("/orderMaintenanceS1DeliveryAGMO", 0);
					jModel.setProperty("/orderMaintenanceCountS1", 0);
				}
			});
		},
		openDialogProg: function () { // Botão Programação

			// create dialog lazily
			if (!this.pDialog) {
				this.pDialog = this.loadFragment({
					name: "Scheduling.OM-Cockpit-SchedulingDashboard.view.fragments_filter.DialogProg"
				});
			}

			this.pDialog.then(function (dialogProg) {
				dialogProg.open();
			});

			var oComboBox = this.getView().byId("idComboBox");
			if (oComboBox) {
				oComboBox.setValueState(sap.ui.core.ValueState.Success);
			}
			var oFileUploader = this.getView().byId("fileUploader");
			if (oFileUploader) {
				oFileUploader.setValueState(sap.ui.core.ValueState.Success);
			}
		},

		closeDialogProg: function (oEvent) { // Botão Close - Fecha pop-up.
			this.pDialog.then(function (dialogProg) {
				dialogProg.close();
			});
			this.clearPopupProg();
		},

		clearPopupProg: function () {
			var that = this;

			// Objeto do Dialog
			var oDialog = that.getView().byId("dialogProg");

			// -----------------------------------
			// ABA: Programação
			// -----------------------------------
			that.getView().byId("idComboBox").setSelectedKey(null);
			that.getView().byId("downloadLink").setVisible(false);
			that.getView().byId("fileUploader").clear();
			that.getView().byId("idSearchField").setValue("");

			// Limpar mensagens e resultados da tabela da aba Programação
			var oTable = that.getView().byId("idTable"); // Tabela da aba Programação
			if (oTable) {
				var oTableModel = oTable.getModel();
				if (oTableModel) {
					oTableModel.setProperty("/messages", []);
					oTableModel.setProperty("/results", []);
					oTableModel.refresh(true);
				}
			}

			// -----------------------------------
			// ABA: Finalizar Programação
			// -----------------------------------
			that.getView().byId("inputCentroTrabalho").setValue("");
			that.getView().byId("inputPlanta").setValue("");
			that.getView().byId("inputCentroTrabalho").setValueState(sap.ui.core.ValueState.None);
			that.getView().byId("inputPlanta").setValueState(sap.ui.core.ValueState.None);

			// Limpar dados da tabela vinculada a programacaoModel (da Finalizar Programação)
			var oProgModel = that.getView().getModel("programacaoModel");
			if (oProgModel) {
				oProgModel.setProperty("/results", []);
				oProgModel.setProperty("/rowCount", 10);
				oProgModel.refresh(true);
			}

			// -----------------------------------
			// ABA: Visualizar Semana Atual
			// -----------------------------------
			that.getView().byId("inputCentroTrabalhoVSA").setValue("");
			that.getView().byId("inputPlantaVSA").setValue("");
			that.getView().byId("inputCentroTrabalhoVSA").setValueState(sap.ui.core.ValueState.None);
			that.getView().byId("inputPlantaVSA").setValueState(sap.ui.core.ValueState.None);

			// Resetar filtro da Visualizar Semana Atual
			var oFilterModelVSA = that.getView().getModel("filterModelVSA");
			if (oFilterModelVSA) {
				oFilterModelVSA.setData({
					Filters: {
						Arbpl: "",
						Werks: "",
						Week: ""
					}
				});
			}

			// Limpar tabela vinculada a programacaoModelVSA (da Visualizar Semana Atual)
			var oModelVSA = that.getView().getModel("programacaoModelVSA");
			if (oModelVSA) {
				oModelVSA.setProperty("/results", []);
				oModelVSA.refresh(true);
			}

			// Resetar campo "Número Semana"
			that.generateWeekOptions();

			// Rerenderizar o Dialog para refletir as mudanças
			oDialog.rerender();
		},

		onSelectionChange: function (oEvent) {

			var selectedType = this.getView().byId('idComboBox').getSelectedKey();
			var sPath;

			switch (selectedType) {
			case '1':
				sPath = sap.ui.require.toUrl("Scheduling/OM-Cockpit-SchedulingDashboard/templates/template-ajuste-capacidade-ct.xlsx");
				break;
			case '2':
				sPath = sap.ui.require.toUrl("Scheduling/OM-Cockpit-SchedulingDashboard/templates/template-prog-operacao.xlsx");
				break;
			case '3':
				sPath = sap.ui.require.toUrl("Scheduling/OM-Cockpit-SchedulingDashboard/templates/template-ajuste-revisao.xlsx");
				break;
			}

			var oLink = this.getView().byId('downloadLink');

			oLink.setHref(sPath);
			oLink.setVisible(true);

		},

		validateFields: function (row, rowcount, type) {
			// Bind the data to the Table
			var oModel = new sap.ui.model.json.JSONModel("messages");
			if (!this.messages) {
				this.messages = [];
			};
			var message;
			switch (type) {
			case '1':
				break;
			case '2':
				if (!row[0].match(/^\d{12}$/)) {
					var text = "Linha " + rowcount + ": " + "Número da Ordem deve ser numérico de 12 posições";
					message = {
						"Type": "E",
						"Number": "000",
						"Message": text
					};
					this.messages.push(message);
				}
				if (!row[5].match(/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/([0-9]{4})$/)) {
					var text = "Linha " + rowcount + ": " + "Data Inicio deve ser informada no formato dd/mm/aaaa";
					message = {
						"Type": "E",
						"Number": "000",
						"Message": text
					};
					this.messages.push(message);
				}
				if (!row[6].match(/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/([0-9]{4})$/)) {
					var text = "Linha " + rowcount + ": " + "Data Fim deve ser informada no formato dd/mm/aaaa";
					message = {
						"Type": "E",
						"Number": "000",
						"Message": text
					};

					this.messages.push(message);
				}
				if (!row[7].match(/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/)) {
					var text = "Linha " + rowcount + ": " + "Hora Inicio deve ser informada no formato hh:mm:ss";
					message = {
						"Type": "E",
						"Number": "000",
						"Message": text
					};
					this.messages.push(message);
				}
				if (!row[8].match(/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/)) {
					var text = "Linha " + rowcount + ": " + "Hora Fim deve ser informada no formato hh:mm:ss";
					message = {
						"Type": "E",
						"Number": "000",
						"Message": text
					};
					this.messages.push(message);
				}
				break;
			case '3':
				if (!row[0].match(/^\d{12}$/)) {
					var text = "Linha " + rowcount + ": " + "Número da Ordem deve ser numérico de 12 posições";
					message = {
						"Type": "E",
						"Number": "000",
						"Message": text
					};
					this.messages.push(message);
				}
				break;
			}
		},

		_convertFileToBase64: function (oFile) {
			var oReader = new FileReader();
			var context = this;
			oReader.onload = function (oEvent) {
				var sBase64 = oEvent.target.result.split(",")[1];
				var oDialog = context.pDialog;
				var oComboBox = context.getView().byId("idComboBox");
				var sSelectedKey = oComboBox.getSelectedKey();
				var oModelECC = context.getView().getModel("oModelCockpitOM"); // Model do ECC
				// Mapeamento de sSelectedKey para os valores dinâmicos
				var mapping = {
					"1": {
						"csvData": "CapacidadeCentroTrabalhoTOCapacidadeCent",
						"Messages": "CapacidadeCentroTrabalhoTOMessages",
						"endpoint": "/Ajuste_Capacidade_CTSet",
						"noOfCols": 9,
						"HeaderTemplate": ["Centro", "CentTrb", "ValidoDesde", "DefTurno", "HoraInicio", "HoraFim", "DurIntervalo", "GrauUtilizacao",
							"NmCapIndiv"
						]
					},
					"2": {
						"csvData": "Programar_OperacaoTOOrdem",
						"Messages": "Programar_OperacaoTOMessages",
						"endpoint": "/Programar_OperacaoSet",
						"noOfCols": 9,
						"HeaderTemplate": ["Ordem", "Operacao", "CentTrb", "Capacidade", "Duracao", "DataInicio", "DataFim", "HoraInicio", "HoraFim"]
					},
					"3": {
						"csvData": "revisaoToOrdem",
						"Messages": "revisaoToMessages",
						"endpoint": "/Ajuste_revisaoSet",
						"noOfCols": 2,
						"HeaderTemplate": ["Ordem", "Revisao"]
					}

				};

				var dynamicValues = mapping[sSelectedKey];

				var oEntry = {
					"Arquivo": sBase64,
					[dynamicValues.Messages]: []
				};

				oDialog.then(function (dialogProg) {
					dialogProg.setBusy(true);
				});

				oModelECC.create(dynamicValues.endpoint, oEntry, {
					"method": "POST",
					success: function (oData, response) { // callback function for success

						// Bind the data to the Table
						var oModel = new sap.ui.model.json.JSONModel("messages");
						oModel.setData(oData[dynamicValues.Messages].results);
						oModel.setProperty("/messages", oData[dynamicValues.Messages].results);
						var oTable = context.byId("idTable");
						if (oTable) {
							oTable.setModel(oModel);
						}
						oDialog.then(function (dialogProg) {
							dialogProg.setBusy(false);
						});
						MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("processingCompleted"));

					}.bind(this),
					error: function (oError) { // callback function for error
						if ((JSON.parse(oError.responseText).error.message.value) === "") {

						} else {
							oDialog.then(function (dialogProg) {
								dialogProg.setBusy(false);
							});
							MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("processingError"));
						}

					}.bind(this)
				});
			};
			oReader.readAsDataURL(oFile);
		},
		onImportar: function () {

			var oComboBox = this.getView().byId("idComboBox");
			var sSelectedKey = oComboBox.getSelectedKey();
			var context = this;

			context.getView().byId("idSearchField").setValue("");

			// Limpeza tabela de mensagens
			var oModel = new sap.ui.model.json.JSONModel("messages");
			oModel.setProperty("/messages", []);
			var oTable = this.byId("idTable");
			if (oTable) {
				oTable.setModel(oModel);
			}

			if (!this._validateComboBox(oComboBox, sSelectedKey)) {
				return;
			}

			var oFileUploader = this.getView().byId("fileUploader");
			var oFile = this._getFileFromUploader(oFileUploader);

			if (!oFile) {
				//Nenhum arquivo informado
				oFileUploader.setValueState(sap.ui.core.ValueState.Error);
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("informFileExec"));
				return;
			} else {
				oFileUploader.setValueState(sap.ui.core.ValueState.Success);
			}

			this._convertFileToBase64(oFile);
		},
		_validateComboBox: function (oComboBox, sSelectedKey) {
			if (sSelectedKey === "") {
				oComboBox.setValueState(sap.ui.core.ValueState.Error);
				return false;
			} else {
				oComboBox.setValueState(sap.ui.core.ValueState.Success);
			}

			if (!sSelectedKey) {
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("selectTypeOb"));
				return false;
			}

			return true;
		},
		_getFileFromUploader: function (oFileUploader) {
			var oFileInput = document.getElementById(oFileUploader.getId() + "-fu");
			return oFileInput ? oFileInput.files[0] : null;
		},
		setMessages: function () {
			var oModel = new sap.ui.model.json.JSONModel("messages");
			oModel.setProperty("/messages", this.messages);
			var oTable = this.byId("idTable");
			if (oTable) {
				oTable.setModel(oModel);
				this.messages = [];
				return
			}
		},

		onFilter: function (oEvent) {
			var oTable = this.byId("idTable");
			var oBinding = oTable.getBinding("items");
			var sQuery = oEvent.getParameter("query");
			var aFilters = [];

			if (sQuery && sQuery.length > 0) {
				var oFilter = new sap.ui.model.Filter("Message", sap.ui.model.FilterOperator.Contains, sQuery);
				aFilters.push(oFilter);
			}

			// Aplicando o filtro com o tipo de filtro especificado
			oBinding.filter(aFilters, sap.ui.model.FilterType.Application);
		},

		// Início - Gabriel Aquino - C06218865 - US1724012 - 20/06/2025
		/*validateInputs: function () {
			var oView = this.getView();

			// IDs dos inputs
			var aInputIds = ["inputCentroTrabalho", "inputPlanta", "inputNumeroSemana"];
			var bValid = true;

			// Validação dos inputs
			aInputIds.forEach(function (sId) {
				var oInput = oView.byId(sId);

				if (oInput.getValue().trim() === "") {
					oInput.setValueState(sap.ui.core.ValueState.Error);
					MessageToast.show(oView.getModel("i18n").getResourceBundle().getText("obgFields"));
					bValid = false;
					return false;
				} else {
					oInput.setValueState(sap.ui.core.ValueState.Success);
				}

				// Verificação adicional para 'inputNumeroSemana'
				if (sId === "inputNumeroSemana" && oInput.getValue().length !== 6) {
					oInput.setValueState(sap.ui.core.ValueState.Error);
					MessageToast.show(oView.getModel("i18n").getResourceBundle().getText("sixPositions"));
					bValid = false;
					return false;
				}

			});

			// Se todos os inputs forem válidos, carregar a tabela
			if (bValid) {
				this.consultarProgramacao();
			}

			return bValid;
		},*/

		validateInputs: function () {
			var oView = this.getView();

			// IDs dos inputs de texto
			var aInputIds = ["inputCentroTrabalho", "inputPlanta"];
			var bValid = true;

			// Validação dos inputs de texto
			aInputIds.forEach(function (sId) {
				var oInput = oView.byId(sId);

				if (!oInput.getValue().trim()) {
					oInput.setValueState(sap.ui.core.ValueState.Error);
					MessageToast.show(oView.getModel("i18n").getResourceBundle().getText("obgFields"));
					bValid = false;
				} else {
					oInput.setValueState(sap.ui.core.ValueState.Success);
				}
			});

			// Campo Número Semana dropdown list 
			// Validação do campo "Número Semana" (Select)
			var oSelectSemana = oView.byId("selectNumeroSemana");
			var selectedWeek = oSelectSemana.getSelectedKey();

			if (!selectedWeek) {
				oSelectSemana.setValueState(sap.ui.core.ValueState.Error);
				MessageToast.show(oView.getModel("i18n").getResourceBundle().getText("obgFields"));
				bValid = false;
			} else {
				//oSelectSemana.setValueState(sap.ui.core.ValueState.Success);
				oSelectSemana.setValueState(sap.ui.core.ValueState.None);
			}

			if (bValid) {
				this.consultarProgramacao();
			}

			return bValid;
		},
		// Fim - Gabriel Aquino - C06218865 - US1724012 - 20/06/2025

		onPesquisar: function () {
			this.validateInputs();
		},

		// Início - Gabriel Aquino - C06218865 - US1724012 - 20/06/2025
		// Aba Visualizar Semana Atual
		onPesquisarVSA: function () {
			const oView = this.getView();
			const oModelVSA = oView.getModel("filterModelVSA");
			const arbpl = oModelVSA.getProperty("/Filters/Arbpl");
			const werks = oModelVSA.getProperty("/Filters/Werks");
			const semana = oView.getModel("semanaModelVSA").getProperty("/selectedWeekVSA");
			const context = this;
			const oDialogVSA = context.pDialog;

			// Validação dos inputs de texto
			const aInputIdsVSA = ["inputCentroTrabalhoVSA", "inputPlantaVSA"];
			let bValid = true;

			aInputIdsVSA.forEach(function (sId) {
				const oInputVSA = oView.byId(sId);
				if (!oInputVSA.getValue().trim()) {
					oInputVSA.setValueState(sap.ui.core.ValueState.Error);
					MessageToast.show(oView.getModel("i18n").getResourceBundle().getText("obgFields"));
					bValid = false;
				} else {
					oInputVSA.setValueState(sap.ui.core.ValueState.Success);
				}
			});

			if (!bValid) {
				return false;
			}

			oDialogVSA.then(function (dialogProgVSA) {
				dialogProgVSA.setBusy(true);
			});

			//Aqui está a chamada para a função reutilizável
			this._processarProgramacao(arbpl, werks, semana, "programacaoModelVSA")
				.then(function () {
					oDialogVSA.then(function (dialogProgVSA) {
						dialogProgVSA.setBusy(false);
					});
				})
				.catch(function (oError) {
					oDialogVSA.then(function (dialogProgVSA) {
						dialogProgVSA.setBusy(false);
					});
					MessageToast.show(oError.message);
				});

			return true;
		},

		_processarProgramacao: function (arbpl, werks, week, modelName) {
			var context = this;
			var oModelECC = this.getView().getModel("oModelCockpitOM");

			return new Promise(function (resolve, reject) {
				oModelECC.read("/FiltroBaseLine", {
					filters: [
						new sap.ui.model.Filter("Arbpl", sap.ui.model.FilterOperator.Contains, arbpl),
						new sap.ui.model.Filter("Werks", sap.ui.model.FilterOperator.EQ, werks),
						new sap.ui.model.Filter("Week", sap.ui.model.FilterOperator.EQ, week)
					],
					success: function (oData) {
						// processamento de subtotais e totais (igual ao consultarProgramacao)
						var oJSONModel = new sap.ui.model.json.JSONModel(oData);
						oJSONModel.setProperty("/rowCount", oData.results.length);
						context.getView().setModel(oJSONModel, modelName);
						resolve();
					},
					error: function (oError) {
						MessageToast.show(oError.message);
						reject(oError);
					}
				});
			});
		},
		// Fim - Gabriel Aquino - C06218865 - US1724012 - 20/06/2025

		consultarProgramacao: function () {
			var oModelECC = this.getView().getModel("oModelCockpitOM"); // Model do ECC
			var oView = this.getView();
			var context = this;
			var oDialog = context.pDialog;
			var arbpl = oView.byId("inputCentroTrabalho").getValue();
			var werks = oView.byId("inputPlanta").getValue();
			// Início - Gabriel Aquino - C06218865 - US1724012 - 20/06/2025
			//var week = oView.byId("inputNumeroSemana").getValue();
			var week = oView.byId("selectNumeroSemana").getSelectedKey();
			// Fim - Gabriel Aquino - C06218865 - US1724012 - 20/06/2025

			var filters = [
				new sap.ui.model.Filter("Arbpl", sap.ui.model.FilterOperator.Contains, arbpl),
				new sap.ui.model.Filter("Werks", sap.ui.model.FilterOperator.EQ, werks),
				new sap.ui.model.Filter("Week", sap.ui.model.FilterOperator.EQ, week)
			];

			var saveButtonConsultaProg = oView.byId("saveButton");
			saveButtonConsultaProg.setEnabled(false);

			oDialog.then(function (dialogProg) {
				dialogProg.setBusy(true);
			});

			oModelECC.read("/FiltroBaseLine", {
				filters: filters,
				success: function (oData) {
					oDialog.then(function (dialogProg) {
						dialogProg.setBusy(false);
					});

					// Se tabela retorna vazia, chama _checkBaseLineSaveSet.
					if (!oData.results || oData.results.length > 0) {
						context._checkBaseLineSaveSet(arbpl, werks, week);
					}

					var oJSONModel = new sap.ui.model.json.JSONModel();
					var aData = oData.results;
					var aSubtotals = [];
					var oCurrentSubtotal = null;
					var oCurrentTotal = {
						Arbei: 0,
						isTotal: true
					};

					for (var i = 0; i < aData.length; i++) {
						var oCurrentItem = aData[i];

						// Start - INC03693395 - Op.assistida - Adriano Raposo Cavalcanti- 11/06/2025
						if (oCurrentItem.Fsavd && oCurrentItem.Fsavd.trim() !== "" && oCurrentItem.Fsavd !== "0000-00-00") {
							const parts = oCurrentItem.Fsavd.split("-");
							if (parts.length === 3) {
								oCurrentItem.Fsavd = new Date(
									Number(parts[0]),
									Number(parts[1]) - 1, // JavaScript o mês começa do zero (Janeiro = 0, Dezembro = 11), por isso subtrai 1
									Number(parts[2])
								);
							} else {
								oCurrentItem.Fsavd = ""; // ou "" se preferir
							}
						} else {
							oCurrentItem.Fsavd = ""; // ou "" se preferir
						}

						if (oCurrentItem.Fsedd && oCurrentItem.Fsedd.trim() !== "" && oCurrentItem.Fsedd !== "0000-00-00") {
							const parts = oCurrentItem.Fsedd.split("-");
							if (parts.length === 3) {
								oCurrentItem.Fsedd = new Date(
									Number(parts[0]),
									Number(parts[1]) - 1,
									Number(parts[2])
								);
							} else {
								oCurrentItem.Fsedd = "";
							}
						} else {
							oCurrentItem.Fsedd = "";
						}

						// End - INC03693395 - Op.assistida - Adriano Raposo Cavalcanti- 11/06/2025

						if (!oCurrentSubtotal || oCurrentSubtotal.Arbpl !== oCurrentItem.Arbpl) {
							if (oCurrentSubtotal) {
								aSubtotals.push(oCurrentSubtotal);
							}
							oCurrentSubtotal = {
								Arbpl: oCurrentItem.Arbpl,
								Arbei: 0,
								isSubtotal: true
							};

						}

						oCurrentSubtotal.Arbei += parseFloat(oCurrentItem.Arbei);
						aSubtotals.push(oCurrentItem);

						oCurrentTotal.Arbei += parseFloat(oCurrentItem.Arbei);
					}

					if (oCurrentSubtotal) {
						oCurrentSubtotal.Arbei = parseFloat(oCurrentSubtotal.Arbei).toFixed(1);
						aSubtotals.push(oCurrentSubtotal);
						oCurrentTotal.Arbei = parseFloat(oCurrentTotal.Arbei).toFixed(1);
						aSubtotals.push(oCurrentTotal);
					}

					oData.results = aSubtotals;
					var oModel = new JSONModel(oData);
					oModel.setProperty("/rowCount", oData.results.length);
					//this.getView().setModel(oModel);
					this.getView().setModel(oModel, "programacaoModel");
					//context.concatWeekTitle();
					//context._checkBaseLineSaveSet(arbpl, werks, week);
				}.bind(this),
				error: function (oError) {
					oDialog.then(function (dialogProg) {
						dialogProg.setBusy(false);
					});
					//MessageToast.show(oView.getModel("i18n").getResourceBundle().getText("msgTSError") + oError.message);
					MessageToast.show(oError.message);
				}
			});
		},

		_checkBaseLineSaveSet: function (arbpl, werks, week) {
			var oModelECCcheck = this.getView().getModel("oModelCockpitOM");
			var oView = this.getView();
			var context = this;

			oModelECCcheck.read("/BaseLineSaveSet", {
				filters: [
					new sap.ui.model.Filter("Arbpl", sap.ui.model.FilterOperator.Contains, arbpl),
					new sap.ui.model.Filter("Werks", sap.ui.model.FilterOperator.EQ, werks),
					new sap.ui.model.Filter("Week", sap.ui.model.FilterOperator.EQ, week)
				],

				success: function (oData) {
					var saveButtonCheck = oView.byId("saveButton");

					// Se tabela retorna vazia, habilita botão Salvar. 
					if (!oData.results || oData.results.length === 0) {
						saveButtonCheck.setEnabled(true);
					} else {
						saveButtonCheck.setEnabled(false);
					}
				},
				error: function (oError) {
					//MessageToast.show(oView.getModel("i18n").getResourceBundle().getText("msgTSError") + oError.message);
					MessageToast.show(oError.message);
				}
			});
		},

		onRowsUpdated: function (oEvent) {
			var currentRowContext;
			var oModel = this.getView().getModel("programacaoModel");
			if (oModel.oData.results) {
				if (oModel.oData.results.length > 0) {
					var length = oModel.oData.results.length - 1;
					var oTable = this.byId("alv");

					var rows = oTable.getRows().length;

					for (var j = 0; j < rows; j++) {
						oTable.getRows()[j].$().removeClass("subtotal");
						oTable.getRows()[j].$().removeClass("total");
					}

					for (var i = 0; i <= length; i++) {
						currentRowContext = oTable.getContextByIndex(i); //content
						var isSubtotal = oModel.getProperty("isSubtotal", currentRowContext);
						var isTotal = oModel.getProperty("isTotal", currentRowContext);
						// Set Row color conditionally
						if (isSubtotal == true) {
							oTable.getRows()[i].$().addClass("subtotal");
						}
					}
					oTable.getRows()[length].$().addClass("total");
				}
			}
		},

		/*// Atualizar o título Prog. Semana
		concatWeekTitle: function () {
			// Obter o valor do input
			var inputValue = this.byId("inputNumeroSemana").getValue();

			if (inputValue.length === 6) {
				var nSemana = inputValue.slice(-2);
				var oModel = this.getView().getModel();
				//var oTitle = this.byId("title").getText();
				//var newTitle = oTitle.replace(/\d{2}$/, '') + nSemana;
				//this.byId("title").setText(newTitle);

				oModel.setProperty("/nSemana", nSemana);
			}
		},*/
		onWeekChange: function (oEvent) {
			const selectedWeek = oEvent.getSource().getSelectedKey();
			if (selectedWeek && selectedWeek.length === 6) {
				const nSemana = selectedWeek.slice(-2);
				const semanaModel = this.getView().getModel("semanaModel");
				semanaModel.setProperty("/nSemana", nSemana);
			}
		},

		getActualWeekNumber: function () {
			const currentDate = (typeof date === 'object') ? date : new Date();
			const januaryFirst = new Date(currentDate.getFullYear(), 0, 1);
			const daysToNextMonday = 0; //(januaryFirst.getDay() === 1) ? 0 : (7 - januaryFirst.getDay()) % 7; CHANGE FOR INC03338259 - Jonathan Jose de Moura (C0655998) - 29.01.2025
			const nextMonday = new Date(currentDate.getFullYear(), 0, januaryFirst.getDate() + daysToNextMonday);
			//return (currentDate < nextMonday) ? 52 : (currentDate > nextMonday ? Math.ceil((currentDate - nextMonday) / (24 * 3600 * 1000) / 7) : 1); 
			//DELETION FOR INC03338259 - Jonathan Jose de Moura (C0655998) - 04.02.2025
			//BEGIN ADDITION FOR INC03338259 - Jonathan Jose de Moura (C0655998) - 04.02.2025 
			const days1 = januaryFirst.getDay(); //1 = Monday. 
			const daysUntilMonday = (days1 - 1);
			return (currentDate < nextMonday) ? 52 : (currentDate > nextMonday ? Math.ceil((((currentDate - nextMonday) / (24 * 3600 * 1000)) +
				daysUntilMonday) / 7) : 1);
			//END ADDITION FOR INC03338259 - Jonathan Jose de Moura (C0655998) - 04.02.2025
		},

		// Início - Gabriel Aquino - C06218865 - US1724012 - 20/06/2025
		// Aba Visualizar Semana Atual
		getSemanaAtualVSA: function () {
			const oHoje = new Date();

			// Ajusta para quinta-feira da semana atual (ISO 8601)
			const oQuinta = new Date(oHoje.getTime());
			oQuinta.setDate(oHoje.getDate() + 3 - ((oHoje.getDay() + 6) % 7));
			// Primeiro dia do ano
			const oPrimeiroDiaAno = new Date(oQuinta.getFullYear(), 0, 4);
			// Número da semana ISO
			const iNumeroSemana = 1 + Math.round(((oQuinta.getTime() - oPrimeiroDiaAno.getTime()) / 86400000 - 3 + ((oPrimeiroDiaAno.getDay() +
				6) % 7)) / 7);
			// Retorna no formato "YYYYWW"
			return oQuinta.getFullYear().toString() + iNumeroSemana.toString().padStart(2, "0");
		},
		// Fim - Gabriel Aquino - C06218865 - US1724012 - 20/06/2025

		// Início - Gabriel Aquino - C06218865 - US1724012 - 20/06/2025
		/*checkWeekNumber: function () {
			const actualweekNumber = this.getActualWeekNumber();
			const nextweekNumber = actualweekNumber === 52 ? 1 : actualweekNumber + 1;
			const currentYear = new Date().getFullYear();
			const nextWeekYear = actualweekNumber === 52 ? currentYear + 1 : currentYear;
			//return nextWeekYear.toString() + nextweekNumber.toString().padStart(2, '0');
			const weekNumberStr = nextWeekYear.toString() + nextweekNumber.toString().padStart(2, '0');

			// Atualiza o valor no inputNumeroSemana
			this.byId("inputNumeroSemana").setValue(weekNumberStr);

			// Concatena os dois últimos dígitos ao título
			const nSemana = weekNumberStr.slice(-2);
			const oModel = this.getView().getModel();
			oModel.setProperty("/nSemana", nSemana);

			return weekNumberStr;
		},*/
		
		// START - Correção de Bug 1765287 - Gabriel Silva - C0621885 - 28/07/2025
		getISOWeek: function (date) {
			const tempDate = new Date(date.getTime());
			tempDate.setHours(0, 0, 0, 0);

			// Quinta-feira da semana atual (âncora para determinar o número da semana ISO)
			tempDate.setDate(tempDate.getDate() + 3 - ((tempDate.getDay() + 6) % 7));

			const week1 = new Date(tempDate.getFullYear(), 0, 4);
			const weekNumber = 1 + Math.round(((tempDate.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);

			return {
				year: tempDate.getFullYear(),
				week: weekNumber
			};
		},
		
		// Campo Número Semana dropdown list
		generateWeekOptions: function () {
			const weekOptions = [];
			const seenWeeks = new Set();

			const today = new Date();
			const currentWeek = this.getISOWeek(today).year.toString() + this.getISOWeek(today).week.toString().padStart(2, '0');

			// Avança até encontrar a próxima semana ISO
			let date = new Date(today);
			do {
				date.setDate(date.getDate() + 1);
				const nextWeek = this.getISOWeek(date).year.toString() + this.getISOWeek(date).week.toString().padStart(2, '0');
				if (nextWeek !== currentWeek) break;
			} while (true);

			// Agora começa a contar 104 semanas ISO únicas
			while (weekOptions.length < 104) {
				const isoWeekInfo = this.getISOWeek(date);
				const weekStr = isoWeekInfo.year.toString() + isoWeekInfo.week.toString().padStart(2, '0');

				if (!seenWeeks.has(weekStr)) {
					weekOptions.push({
						key: weekStr,
						text: weekStr
					});
					seenWeeks.add(weekStr);
				}

				date.setDate(date.getDate() + 1);
			}

			const semanaModel = this.getView().getModel("semanaModel");
			semanaModel.setSizeLimit(200); // Garante que todas as 104 semanas sejam exibidas

			const defaultWeek = weekOptions[0].key;
			const nSemana = defaultWeek.slice(-2);

			semanaModel.setProperty("/weekOptions", weekOptions);
			semanaModel.setProperty("/selectedWeek", defaultWeek);
			semanaModel.setProperty("/nSemana", nSemana);
		},

		/*generateWeekOptions: function () {
			const currentDate = new Date();
			const currentWeek = this.getActualWeekNumber();
			const currentYear = currentDate.getFullYear();

			const weekOptions = [];
			let week = currentWeek + 1;
			let year = currentYear;

			for (let i = 0; i < 104; i++) {
				if (week > 52) {
					week = 1;
					year++;
				}
				const weekStr = year.toString() + week.toString().padStart(2, '0');
				weekOptions.push({
					key: weekStr,
					text: weekStr
				});
				week++;
			}

			const defaultWeek = weekOptions[0].key;
			const nSemana = defaultWeek.slice(-2);

			const semanaModel = this.getView().getModel("semanaModel");
			semanaModel.setProperty("/weekOptions", weekOptions);
			semanaModel.setProperty("/selectedWeek", defaultWeek);
			semanaModel.setProperty("/nSemana", nSemana);
		},*/
		// END - Correção de Bug 1765287 - Gabriel Silva - C0621885 - 28/07/2025
		// Fim - Gabriel Aquino - C06218865 - US1724012 - 20/06/2025

		saveBaseline: function () {
			var oView = this.getView();
			var context = this;
			var oDialog = context.pDialog;
			var oModelECC = oView.getModel("oModelCockpitOM"); // Model do ECC
			var oTableModel = oView.getModel("programacaoModel"); // Modelo definido na tabela
			var oData = oTableModel.getProperty("/results");
			var week = oView.byId("selectNumeroSemana").getSelectedKey();
			var saveButton = oView.byId("saveButton");

			var resultsTable = {
				//Parâmetro de entrada do serviço
				"BaseLineTOBaseLine": oData.map(function (item) {
					return {
						//Campos chaves do serviço
						"Werks": item.Werks,
						"Arbpl": item.Arbpl,
						"Week": item.Week,
						"Aufnr": item.Aufnr,
						"Vornr": item.Vornr,
						"Ltxa1": item.Ltxa1,
						"Asttx": item.Asttx,
						"Sttxt": item.Sttxt,
						"Isdd": item.Isdd,
						"Iedd": item.Iedd,
						"Fsavd": item.Fsavd,
						"Fsavz": item.Fsavz,
						"Fsedd": item.Fsedd,
						"Ismnw": item.Ismnw,
						"Fsedz": item.Fsedz,
						"Anzzl": item.Anzzl,
						"Arbei": item.Arbei,
						"Priok": item.Priok,
						"Tplnr": item.Tplnr,
						"Equnr": item.Equnr,
						"Eqktx": item.Eqktx,
						"Abckz": item.Abckz,
						"Anlzu": item.Anlzu,
						"Ingrp": item.Ingrp,
						"Auart": item.Auart,
						"VsttxtS": item.VsttxtS,
						"VsttxtU": item.VsttxtU,
						"Devcode": item.Devcode,
						"Devcodesc": item.Devcodesc,
						"Devtype": item.Devtype,
						"Ernam": item.Ernam,
						"Erdat": item.Erdat,
						"Aenam": item.Aenam,
						"Aedat": item.Aedat,
						"Text": item.Text
					};
				}),
				"BaseLineTOMessages": []
			};
			//Pop-up de Confirmação
			MessageBox.confirm(oView.getModel("i18n").getResourceBundle().getText("msgConfirmSB"), {
				actions: [MessageBox.Action.YES, MessageBox.Action.NO],
				emphasizedAction: MessageBox.Action.NO,
				onClose: function (sAction) {
					if (sAction === MessageBox.Action.YES) { //Se SIM, segue o processo.

						oDialog.then(function (dialogProg) {
							dialogProg.setBusy(true);
						});

						oModelECC.create("/BaseLineSet", resultsTable, {
							"method": "POST",
							success: function (response) {
								oDialog.then(function (dialogProg) {
									dialogProg.setBusy(false);
								});

								if (response.BaseLineTOMessages.results) {
									if (response.BaseLineTOMessages.results.length > 0) {
										MessageToast.show(oView.getModel("i18n").getResourceBundle().getText("msg1BaselineRefSemana") + " " + week + " " +
											response.BaseLineTOMessages.results[0].Message);
									}
								} else {
									MessageToast.show(oView.getModel("i18n").getResourceBundle().getText("msg1BaselineRefSemana") + " " + week + " " +
										oView.getModel("i18n").getResourceBundle().getText("msg2FoiSalvo"));
									saveButton.setEnabled(false); // Após salvo com sucesso, desabilita botão Salvar.
								}

							},
							error: function (oError) {
								oDialog.then(function (dialogProg) {
									dialogProg.setBusy(false);
								});
								//MessageToast.show(oView.getModel("i18n").getResourceBundle().getText("msgTSError") + oError.message);
								MessageToast.show(oError.message);
							}
						});
					}
				},
				dependentOn: this.getView()
			});
		}

	});
});