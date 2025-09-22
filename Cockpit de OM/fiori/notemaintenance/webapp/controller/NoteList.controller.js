sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"./Base",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",
	"sap/m/MessageToast",
	"./Formatter",
	"sap/m/MessageBox",
	"sap/ui/export/library",
	"sap/ui/export/Spreadsheet",
	"sap/m/Text",
	"sap/m/ButtonType",
	"sap/m/Button",
	"sap/m/Dialog",
	"sap/m/DialogType"
], function (JSONModel, Base, Filter, FilterOperator, Sorter, MessageToast, Formatter, MessageBox,
	library, Spreadsheet, Text, ButtonType, Button, Dialog, DialogType) {
	"use strict";
	var EdmType = library.EdmType;

	return Base.extend("NoteMaintenance.OM-Cockpit-NoteMaintenance.controller.NoteList", {
		formatter: Formatter,

		onInit: function () {
			this.oView = this.getView();
			this.oRouter = this.getOwnerComponent().getRouter();

			this.oView.setBusy(true);
			this.oRouter.getRoute("RouteListNoteMaintenance").attachPatternMatched(this._onNoteMaintenanceMatchedDashboard, this);
			this.oRouter.getRoute("RouteDetailNoteMaintenance").attachPatternMatched(this._onNoteMaintenanceDetailMatched, this);
			this.oRouter.getRoute("RouteDetailNoteMaintenanceFillOrderDetail").attachPatternMatched(this._onNoteMaintenanceDetailMatched, this);

			this.initTipoNotaModel();
		},

		onBeforeRendering: function () {
			this.fetchingVariantsDefault();
		},

		onAfterRendering: function () {
			this.setDefaultSystemStatus();
		},

		_onNoteMaintenanceMatchedDashboard: function (oEvent, oParams = undefined) {
			var params = "";
			var origem = "default";

			let count = 0;
			for (let key in params) {
				count++;
			};

			if (count === 0) {
				params = this.getOwnerComponent().getComponentData().startupParameters;
			} else {
				params = oParams;
			}

			if (params.hasOwnProperty("filterName")) { // Propriedade com origem dos Dashboards
				origem = "dashboard";
			} else if (params.hasOwnProperty("Ordem_Manutencao") && !params.hasOwnProperty("secondTime")) { // Propriedade com origem do Catalogo (Vaees)
				origem = "vaees";
				params.secondTime = true;
			}

			var myStorage = window.sessionStorage;
			myStorage.setItem('ORIGEM', JSON.stringify(params));

			if (this.getView().byId("formFiltros").getVisible() !== true) {
				if (origem === "dashboard") {
					this.getView().byId("formFiltros").setVisible(true);
					this.getView().byId("filterBar").setVisible(false);
					this.getView().byId("variantManagement").setVisible(false);
					this.getView().byId("flexBoxButtonSearch").setVisible(true);

					//Get Storage object to use
					var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);
					//Get data from Storage
					var arrayFilter = JSON.parse(oStorage.get(params.filterName[0]));

					this.getView().getModel("filterNote").setData(arrayFilter);

					this.searchDashboard(arrayFilter.filters);
					//Inicio - Raphael Barros (C0615451) - 04.12.2020 - Navegação de retorno das aplicações

					var navigationParams = {};
					navigationParams.filterName = params.viewFilter[0];
					navigationParams.filter = oStorage.get(params.viewFilter[0]);
					//Inicio Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios nos cards
					navigationParams.filterUserStatus = oStorage.get(params.UserStatusFilter[0]);
					//Fim Ricardo Ferreira (C0622403) - 30.06.2022 - Navegação de retorno das aplicações com status dos usuarios nos cards

					var oModelNavigation = new JSONModel(navigationParams);
					sap.ui.getCore().setModel(oModelNavigation, "NavigationParameters");
					oStorage.remove(params.viewFilter[0]);
					// Fim - Raphael Barros (C0615451) - 04.12.2020 - Navegação de retorno das aplicações
					//Remove data from Storage
					oStorage.remove(params.filterName[0]);
					// Início - Ricardo Ferreira (C0622403) - 16/07/2022 - Navegação de retorno das aplicações com status dos usuarios no card
					oStorage.remove(params.UserStatusFilter[0]);
					// Fim - Ricardo Ferreira (C0622403) - 16/07/2022 - Navegação de retorno das aplicações com status dos usuarios no card

					this.getOwnerComponent().getComponentData().startupParameters = {};

					this.getView().setBusy(false);
				} else if (origem === "vaees") {
					var oNextUIState = "";

					this.getOwnerComponent().getHelper().then(function (oHelper) {
						oNextUIState = oHelper.getNextUIState(3);
						this.oRouter.navTo("RouteFillOrderDetailVaees", {
							paramsVaees: JSON.stringify(params),
							layout: oNextUIState.layout
						});
					}.bind(this));
				} else if (origem === "default") {
					this.getView().setBusy(false);
					this.getView().byId("formFiltros").setVisible(false);
					this.getView().byId("filterBar").setVisible(true);
					this.getView().byId("variantManagement").setVisible(true);
					this.getView().byId("flexBoxButtonSearch").setVisible(false);
				}
			}
		},

		_onNoteMaintenanceDetailMatched: function (oEvent) {
			var myStorage = window.sessionStorage;
			var origem = myStorage.getItem('ORIGEM');

			if (origem) {
				this._onNoteMaintenanceMatchedDashboard({}, JSON.parse(origem));
			} else {
				this.getView().setBusy(false);
				this.getView().byId("formFiltros").setVisible(false);
				this.getView().byId("filterBar").setVisible(true);
				this.getView().byId("variantManagement").setVisible(true);
				this.getView().byId("flexBoxButtonSearch").setVisible(false);
			}
		},

		searchDashboard: function (aFiltersDashboard) {
			var table = this.getView().byId("noteMaintenanceTable");

			//Inicio - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços
			var serviceLanguage = this.getLanguageServices();
			aFiltersDashboard.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			//Fim - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços

			table.bindItems({
				path: "oModelCockpitOM_BWHANA>/NotaManutencaoSetT",
				template: this.getView().byId("columnListItemNoteMaintenance"),
				templateShareable: true,
				filters: aFiltersDashboard
			});

			this.countList(aFiltersDashboard);
		},

		onPressNovaConsulta: function () {
			this.getView().byId("filterBar").setVisible(true);
			this.getView().byId("variantManagement").setVisible(true);
			this.getView().byId("flexBoxButtonSearch").setVisible(false);

			this.setDefaultSystemStatus();
		},

		setDefaultSystemStatus: function () {
			var oModel = this._getModelFilter(),
				token1 = {
					//text: "MSPN - Mensagem pendente",
					// Início - Gabriel Aquino - (C0621885) - 03/12/2020 - Adequação de textos i18n.
					text: this.getView().getModel("i18n").getResourceBundle().getText("txtMSPN"),
					// Fim - Gabriel Aquino - (C0621885) - 03/12/2020 - Adequação de textos i18n.
					//Inicio - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
					key: this.getView().getModel("i18n").getResourceBundle().getText("statusMSPN"), //"I0068",
					//Fim - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
					//Inicio - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços
					//subKey: "MSPN",
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("statusMSPN"),
					//Fim - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços
					editable: false
				},
				token2 = {
					//text: "MSPR - Mensagem em processamento",
					// Início - Gabriel Aquino - (C0621885) - 03/12/2020 - Adequação de textos i18n.
					text: this.getView().getModel("i18n").getResourceBundle().getText("txtMSPR"),
					// Fim - Gabriel Aquino - (C0621885) - 03/12/2020 - Adequação de textos i18n.
					//Inicio - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
					key: this.getView().getModel("i18n").getResourceBundle().getText("statusMSPR"), //I0070",
					//Fim - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
					//Inicio - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços
					//subKey: "MSPR",
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("statusMSPR"),
					//Fim - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços
					editable: false
				},
				// Início - Gabriel Aquino - (C0621885) - 03/12/2020 - Inclusão do valor MSDI no campo Status de Sistema.
				token3 = {
					text: this.getView().getModel("i18n").getResourceBundle().getText("txtMSDI"),
					//Inicio - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
					key: this.getView().getModel("i18n").getResourceBundle().getText("statusMSDI"), //"I0072",
					//Fim - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
					//Inicio - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços
					//subKey: "MSDI",
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("statusMSDI"),
					//Fim - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços
					editable: false
				};
			// Fim - Gabriel Aquino - (C0621885) - 03/12/2020 - Inclusão do valor MSDI no campo Status de Sistema.

			// Início - Gabriel Aquino - (C0621885) - 03/12/2020 - Inclusão do valor MSDI (token3) no campo Status de Sistema.	
			oModel.setProperty("/SystemStatus", [token1, token2, token3]);
			// Fim - Gabriel Aquino - (C0621885) - 03/12/2020 - Inclusão do valor MSDI (token3) no campo Status de Sistema.
		},

		// _onNoteMaintenanceMatchedByDashboard: function () {
		// 	this.getView().setBusy(true);

		// 	this.getView().byId("formFiltros").setVisible(true);
		// 	this.getView().byId("filterBar").setVisible(false);
		// 	this.getView().byId("variantManagement").setVisible(false);
		// 	this.getView().byId("flexBoxButtonSearch").setVisible(false);

		// 	// var objFiltro = oEvent.getParameter("arguments").filtro || this.filtro || "0";

		// 	// objFiltro = JSON.parse(objFiltro);

		// 	// this.getView().getModel("filterNote").setData(objFiltro);

		// 	// this.pushListItems(objFiltro);
		// },

		// pushListItems: function (objFiltro) {
		// 	var oModel = this.getView().getModel("oModelCockpitOM");

		// },

		onUpdateListFinished: function (oControlEvent) {

			if (oControlEvent.getParameters().actual > 0) {
				this.getView().byId("idExportButton").setVisible(true);
				this.getView().byId("idSortSettingsButton").setVisible(true);
			}
		},
		onUpdateListStarted: function (oControlEvent) {

			var jModel = this.getView().getModel("filterNote");
			jModel.setProperty("/countListNote", "");
			this.getView().byId("idExportButton").setVisible(false);
			this.getView().byId("idSortSettingsButton").setVisible(false);

		},

		countList: function (aFilters) {
			var jModel = this.getView().getModel("filterNote");
			var oModel = this.getView().getModel("oModelCockpitOM_BWHANA");
			// Inicio - Ricardo Magno - (C0622403) - 26/10/2021 - Export da Lista para excel.
			oModel.read("/NotaManutencaoSetT/$count", {
				filters: aFilters,
				success: function (oData, response) {
					jModel.setProperty("/countListNote", "(" + oData + ")");
					this.countListOrder = parseInt(oData, 10);
					// Fim - 23/03/2022 - Marcell Abreu - C0615452 - Backlog Item 562891
					//	this.getView().byId("idExportButton").setVisible(true);
					//	this.getView().byId("idSortSettingsButton").setVisible(true);
					// Fim - 23/03/2022 - Marcell Abreu - C0615452 - Backlog Item 562891
				}.bind(this),
				error: function (oData, response) {
					jModel.setProperty("/countListNote", "(0)");
				}.bind(this)
			});
			// Fim - Ricardo Magno - (C0622403) - 26/10/2021 - Export da Lista para excel.
		},

		onListItemPress: function (oEvent) {
			// Inicio - Raphael Barros - 22.12.2020 - Consumo de serviços apenas na abertura do detalhe
			var listItemPress = {};
			listItemPress.openDetail = true;
			var oModelListItemPress = new JSONModel(listItemPress);
			sap.ui.getCore().setModel(oModelListItemPress, "ListItemPress");
			// Fim - Raphael Barros - 22.12.2020 - Consumo de serviços apenas na abertura do detalhe
			var sPath = oEvent.getSource().getBindingContextPath(),
				//	note = sPath.toString().match(/'([^']+)'/)[1],
				oNextUIState;

			// Inicio - Marcell Abreu - 22/01/2020 - Adequação do padrão de navegação considerando o idioma
			var regExp = /\(([^)]+)\)/;
			var matches = regExp.exec(sPath);
			var note = matches[1];
			// Fim - Marcell Abreu - 22/01/2020 - Adequação do padrão de navegação considerando o idioma

			this.getOwnerComponent().getHelper().then(function (oHelper) {
				oNextUIState = oHelper.getNextUIState(1);
				this.oRouter.navTo("RouteDetailNoteMaintenance", {
					layout: oNextUIState.layout,
					noteMaintenance: note
				});
			}.bind(this));
		},

		onSearch: function () {

			// var oModelHANACloud = this.getView().getModel("oModelCockpitOM_SCPHANA");

			// 	oModelHANACloud.read("/ResponseTable", {
			// 		success: function (odata, response) {
			// 			console.log(odata);
			// 			console.log(JSON.stringify(odata));
			// 		}.bind(this),
			// 		error: function () {
			// 			console.log("odata");
			// 		}.bind(this)
			// 	});

			var input = this.getView().byId("CenterPlanningGroup"),
				objFilter = this.getObjFilters(),
				// Início - Gabriel Aquino (C0621885) - 24/10/2020 - Inclusão do campo "Status Sistema".
				inputSystemStatus = this.getView().byId("SystemStatus");
			// Fim - Gabriel Aquino (C0621885) - 24/10/2020 - Inclusão do campo "Status Sistema".
			var inputCenterWorkCenter = this.getView().byId("CenterWorkCenter");
			var inputWorkCenter = this.getView().byId("WorkCenter");

			// Início - Gabriel Aquino (C0621885) - 22/10/2020 - Tornar o campo "Status Sistema" e "Centro de Planejamento", obrigatório.
			if (objFilter.CenterPlanningGroup.length == 0) {
				input.setValueState(sap.ui.core.ValueState.Error);
				// Início - Gabriel Aquino (C0621885) - 26/10/2020 - Inclusão de alerta de preenchimento do campo Status Sistema.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgErrorCenterPlanningGroup"));
				// Fim - Gabriel Aquino (C0621885) - 26/10/2020 - Inclusão de alerta de preenchimento do campo Status Sistema.
			} else if (objFilter.SystemStatus.length == 0) {
				inputSystemStatus.setValueState(sap.ui.core.ValueState.Error);
				// Início - Gabriel Aquino (C0621885) - 26/10/2020 - Inclusão de alerta de preenchimento do campo Status Sistema.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgErrorSystemStatus"));
				// Fim - Gabriel Aquino (C0621885) - 26/10/2020 - Inclusão de alerta de preenchimento do campo Status Sistema.
			} else {

				input.setValueState(sap.ui.core.ValueState.None);
				inputSystemStatus.setValueState(sap.ui.core.ValueState.None);
				// Fim - Gabriel Aquino (C0621885) - 22/10/2020 - Tornar o campo "Status Sistema", obrigatório.
				inputCenterWorkCenter.setValueState(sap.ui.core.ValueState.None);
				inputWorkCenter.setValueState(sap.ui.core.ValueState.None);

				if (objFilter.CenterPlanningGroup.length > 0 || objFilter.NoteNumber.length > 0) {
					var table = this.getView().byId("noteMaintenanceTable"),
						listFilter = this.getFilters();

					if (input) {
						input.setValueState(sap.ui.core.ValueState.None);
					}

					this.getView().byId("formFiltros").setVisible(false);

					//Inicio - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços
					var serviceLanguage = this.getLanguageServices();
					listFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
					//Fim - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços

					table.bindItems({
						path: "oModelCockpitOM_BWHANA>/NotaManutencaoSetT",
						template: this.getView().byId("columnListItemNoteMaintenance"),
						templateShareable: true,
						filters: listFilter
					});

					// Início - Marcell Abreu (C0615452) - 02/07/2020

					// Início - Marcell Abreu (C0615452) - 02/07/2020
					//this.countList(this.getFilters()); //Atualizar o a quantidade de itens da lista
					this.countList(listFilter); //alteração parametro de filtro
					// Início - Marcell Abreu (C0615452) - 02/07/2020

					// Fim - Marcell Abreu (C0615452) - 02/07/2020
				} else {
					if (input) {
						input.setValueState(sap.ui.core.ValueState.Error);
					}

					// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow002"));
					// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				}
				// Início -  Gabriel Aquino (C0621885) - 22/10/2020 - Tornar o campo "Status Sistema", obrigatório	
			}
			// Fim -  Gabriel Aquino (C0621885) - 22/10/2020 - Tornar o campo "Status Sistema", obrigatório

			// this.getView().getModel("oModelCockpitOM").read("/", {
			// 	success: function (odata) {
			// 		alert("Sucesso!");
			// 	},
			// 	error: function (oData, response) {
			// 		if (oData.statusCode === 504) { //504 = TimeOut

			// 		}
			// 	}
			// });
			// Início - Marcell Abreu (C0615452) - 02/07/2020
			//this.countList(this.getFilters()); //Atualizar o a quantidade de itens da lista
			// Fim - Marcell Abreu (C0615452) - 02/07/2020

		},

		getFilters: function () {
			var objFilter = this.getObjFilters(),
				oFilter = [],
				arrayFilterObj = [];

			/*if (objFilter.NoteNumber.length > 0) {
				objFilter.NoteNumber = this.getKeyFromObjFilters(objFilter.NoteNumber);

				arrayFilterObj = this.createArrayObjFilters(objFilter.NoteNumber, "CodNota");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.LocationInstallation.length > 0) {
				objFilter.LocationInstallation = this.getKeyFromObjFilters(objFilter.LocationInstallation);

				arrayFilterObj = this.createArrayObjFilters(objFilter.LocationInstallation, "CodLocalInstalacao");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
		
			if (objFilter.WorkCenter.length > 0) {
				var orWorkCenterList = [],
					orCenterWorkCenterList = [],
					orRangerWorkList = [];

				objFilter.WorkCenter.forEach(function (workCenterElement) {
					var listFilter = [],
						andWorkList = [],
						workCenter = [workCenterElement.subKey[0]],
						center = [workCenterElement.subKey[1]];

					if (!this._isRanger(workCenterElement.text)) {
						listFilter.push(new Filter("CentroCentroTrabalho", FilterOperator.EQ, center));
						listFilter.push(new Filter("CentroTrabalho", FilterOperator.EQ, workCenter));

						andWorkList = new Filter({
							filters: listFilter,
							and: true
						});

						arrayFilterObj.push(andWorkList);
					} else {
						orRangerWorkList.push(workCenterElement.text);
					}
				}.bind(this));

				var workList = [new Filter({
					filters: arrayFilterObj,
					and: false
				})];
				
				var aux = new Filter({
					filters: workList,
					and: false	
				});
				
				if (orRangerWorkList.length > 0) {
					oFilter.push(this.createArrayObjFilters(orRangerWorkList, "CentroTrabalho"));
				}
				
				oFilter.push(aux);
				arrayFilterObj = [];
			}
			if (objFilter.Review.length > 0) {
				objFilter.Review = this.getKeyFromObjFilters(objFilter.Review);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Review, "Revisao");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.CenterPlanningGroup.length > 0) {
				var orCenterPlanningGroupList = [],
					orPlanningGroupList = [],
					andPlanningGroupList = [],
					createFilter = function (center) {
						orCenterPlanningGroupList.push(center);
					}.bind(this);

				objFilter.CenterPlanningGroup.forEach(function (center) {
					if (!this._isRanger(center.text)) {
						if (objFilter.PlanningGroup.length > 0) {
							var found = false;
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
					} else {
						orCenterPlanningGroupList.push(center.text);
					}
				}.bind(this));

				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orPlanningGroupList, "GrpPlanejamento"));

				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orCenterPlanningGroupList, "Centro")); //Este centro serve também para o filtro de Revisão (Review)

				oFilter.push(new Filter(arrayFilterObj, false));

				arrayFilterObj = [];
			}
			*/

			// Início - Marcell Abreu (C0615452) - 04/08/2020 - Ajuste parâmetros de pesquisa (Task 86288)

			//Centro de Planejamento
			if (objFilter.CenterPlanningGroup.length > 0) {
				var orCenterPlanningGroupList = [],
					orPlanningGroupList = [],
					andPlanningGroupList = [],

					orReviewList = [],
					andReviewList = [],
					andList = [],

					createFilter = function (center) {
						orCenterPlanningGroupList.push(center);
					};

				objFilter.CenterPlanningGroup.forEach(function (center) {
					if (!this._isRanger(center.text)) {
						var listFilter = [],
							found = false;
						//Grupo de Planejamento
						if (objFilter.PlanningGroup.length > 0) {

							objFilter.PlanningGroup.forEach(function (planningGroupElement) {
								if (!this._isRanger(planningGroupElement.text)) {
									if (planningGroupElement.subKey === center.key) {
										var listPlanningGroup = [planningGroupElement.key],
											listCenter = [center.key];

										listFilter.push(new Filter("GrpPlanejamento", FilterOperator.EQ, listPlanningGroup));

										found = true;
									}
								} else {
									orPlanningGroupList.push(planningGroupElement.text);
								}
							}.bind(this));
						}

						//Revisao
						if (objFilter.Review.length > 0) {

							objFilter.Review.forEach(function (ReviewElement) {
								if (!this._isRanger(ReviewElement.text)) {
									if (ReviewElement.subKey === center.key) {
										var listReview = [ReviewElement.key],
											listCenter = [center.key];

										listFilter.push(new Filter("Revisao", FilterOperator.EQ, listReview));
										found = true;
									}
								} else {
									orReviewList.push(ReviewElement.text);
								}
							}.bind(this));
						}

						if (found) {
							// Início - Ricardo Ferreira - (C0622403) - 30/11/2022 - Mudança de filtro para OR INC01225756
							var orList = [],
								aTemp = [];
							//listFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
							orList = new Filter({
								filters: listFilter,
								and: false
							});
							aTemp.push(orList);
							aTemp.push(new Filter("Centro", FilterOperator.EQ, center.key));
							andList = new Filter({
								filters: aTemp,
								and: true
							});
							arrayFilterObj.push(andList);
							// Fim - Ricardo Ferreira - (C0622403) - 30/11/2022 - Mudança de filtro para OR INC01225756
						} else {
							createFilter(center.key);
						}

						//Nenhum campo a combinar
					} else {
						orCenterPlanningGroupList.push(center.text);
					}
				}.bind(this));

				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orReviewList, "Revisao"));

				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orPlanningGroupList, "GrpPlanejamento"));
				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orCenterPlanningGroupList, "Centro")); //Este centro serve também para o filtro de Revisão (Review)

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
							// Início - Gabriel Aquino - C0621885 - 09/09/2022 - Tratamento de campo para buscar por maiúscula nas múltiplas entradas.
							if (!this._isRanger(WorkCenterElement.text.toUpperCase())) { // Verifica se foi utilizado algum padrão na busca
								// Fim - Gabriel Aquino - C0621885 - 09/09/2022 - Tratamento de campo para buscar por maiúscula nas múltiplas entradas.
								if (WorkCenterElement.subKey[1] === center.key) {
									listFilter.push(new Filter("CentroTrabalho", FilterOperator.EQ, listWorkCenter));
								}
							} else {
								// Início - Gabriel Aquino - C0621885 - 09/09/2022 - Tratamento de campo para buscar por maiúscula nas múltiplas entradas.
								orWorkCenterList.push(WorkCenterElement.text.toUpperCase());
								// Fim - Gabriel Aquino - C0621885 - 09/09/2022 - Tratamento de campo para buscar por maiúscula nas múltiplas entradas.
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
							// Início - Gabriel Aquino - C0621885 - 09/09/2022 - Tratamento de campo para buscar por maiúscula nas múltiplas entradas.
							if (!this._isRanger(LocationInstallationElement.text.toUpperCase())) { // Verifica se foi utilizado algum padrão na busca
								// Fim - Gabriel Aquino - C0621885 - 09/09/2022 - Tratamento de campo para buscar por maiúscula nas múltiplas entradas.
								if (LocationInstallationElement.subKey === center.key) {

									listFilter.push(new Filter("CodLocalInstalacao", FilterOperator.EQ, listLocationInstallation));

								}
							} else {
								// Início - Gabriel Aquino - C0621885 - 09/09/2022 - Tratamento de campo para buscar por maiúscula nas múltiplas entradas.
								orLocationInstallationList.push(LocationInstallationElement.text.toUpperCase());
								// Fim - Gabriel Aquino - C0621885 - 09/09/2022 - Tratamento de campo para buscar por maiúscula nas múltiplas entradas.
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
			//Fim - Marcell Abreu (C0615452) - 04/08/2020 - Ajuste parâmetros de pesquisa (Task 86288)

			if (objFilter.UserStatus.length > 0) {
				objFilter.UserStatus = this.getSubKeyFromObjFilters(objFilter.UserStatus);

				arrayFilterObj = this.createArrayObjFilters(objFilter.UserStatus, "TxtStatusUsuario", true);
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.SystemStatus.length > 0) {
				//Inicio - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
				objFilter.SystemStatus = this.getKeyFromObjFilters(objFilter.SystemStatus);
				//objFilter.SystemStatus = this.getSubKeyFromObjFilters(objFilter.SystemStatus);
				//Fim - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema

				arrayFilterObj = this.createArrayObjFilters(objFilter.SystemStatus, "TxtStatusSistema", true);
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.NoteNumber.length > 0) {
				objFilter.NoteNumber = this.getKeyFromObjFilters(objFilter.NoteNumber);

				arrayFilterObj = this.createArrayObjFilters(objFilter.NoteNumber, "CodNota");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}

			if (objFilter.NoteType.length > 0) {
				//	objFilter.NoteType = this.getKeyFromObjFilters(objFilter.NoteType); // Marcell Abreu (C0615452) - 31/07/2020 - Alteração formato do campo (Task 90582)

				arrayFilterObj = this.createArrayObjFilters(objFilter.NoteType, "TipoNota");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}

			// Início - Marcell Abreu (C0615452) - 23/07/2020 - Inclusão do campo Ativo Crítico (Task 90471)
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
			// Fim - Marcell Abreu (C0615452) - 23/07/2020 - Inclusão do campo Ativo Crítico (Task 90471)

			// Início - C0621885 - Gabriel Silva - 03/07/2025 - Inclusão do campo de Sem OM Assoc
			//Sem OM Assoc.
			/*var ordemSelecionada = this.getView().getModel("filterNote").getProperty("/OrdemNumero");

			if (ordemSelecionada === 'N') {
				oFilter.push(new Filter("OrdemNumero", FilterOperator.EQ, ""));
			}*/

			var ordemSelecionada = this.getView().getModel("filterNote").getProperty("/OrdemNumero");

			if (ordemSelecionada === "N") {
				// Apenas sem ordem associada
				oFilter.push(new Filter("OrdemNumero", FilterOperator.EQ, ""));
			} else if (ordemSelecionada === "S") {
				// Apenas com ordem associada
				oFilter.push(new Filter("OrdemNumero", FilterOperator.NE, ""));
			} else {
				// "Todos" selecionado: não aplica filtro sobre OrdemNumero
				// Nenhum filtro é adicionado aqui
			}
			// Fim - C0621885 - Gabriel Silva - 03/07/2025 - Inclusão do campo de Sem OM Assoc

			// Inicio - Raphael Barros (C0615451) - 16/10/2020 - Inclusão dos campos de Gerencia 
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
			// Fim - Raphael Barros (C0615451) - 07/10/2020 - Inclusão dos campos de Gerencia

			// Início - Gabriel Aquino - C0621885 - 01/14/2022 - Backlog 413939.
			if (objFilter.Equipamento.length > 0) { //Equipamento
				objFilter.Equipamento = this.getKeyFromObjFilters(objFilter.Equipamento);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Equipamento, "CodEquipamento", true);
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			// Fim - Gabriel Aquino - C0621885 - 01/14/2022 - Backlog 413939.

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
				if (!this._isRanger(item.text)) {
					return item.key;
				} else {
					return item.text;
				}
			}.bind(this));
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

		handleSortButtonPressed: function () {
			this.createViewSettingsDialog("SortDialog");
		},

		createViewSettingsDialog: function (sDialogFragmentName) {
			var dialogName = this._getFragmentName(sDialogFragmentName);

			if (!this[dialogName]) {
				this[dialogName] = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments." + sDialogFragmentName, this);
				this.getView().addDependent(this[dialogName]);
				jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this[dialogName]);
			}

			this[dialogName].open();
		},

		handleSortDialogConfirm: function (oEvent) {
			var mParams = oEvent.getParameters(),
				sPath = mParams.sortItem.getKey(),
				bDescending = mParams.sortDescending,
				aSorters = [],
				table = this.getView().byId("noteMaintenanceTable"),
				oBinding = table.getBinding("items");

			aSorters.push(new Sorter(sPath, bDescending));

			// apply the selected sort and group settings
			oBinding.sort(aSorters);
		},
		// Início - 17.11.2020 - Raphael Barros - Adequação das aplicações no padrão i18n
		initTipoNotaModel: function () {
			var oModel = this.getOwnerComponent().getModel("oModelCockpitOM_BWHANA");
			var context = this;
			var oFilter = [];
			var jModelTipoNota = new JSONModel();
			var serviceLanguage = this.getLanguageServices();
			oFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			//FiltroTipoNotaSet
			oModel.read("/FiltroTipoNotaSet", {
				filters: oFilter,
				success: function (oData, response) {
					if (oData) {
						var filters = {};
						filters.TipoNota = oData.results;
						jModelTipoNota.setData(filters);
						context.getView().setModel(jModelTipoNota, "FiltroTipoNotaModel");
					}
				},
				error: function (oData, response) {
					if (oData) {}
				}
			});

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

		onLoadExport: function () {
			var jModel = this.getView().getModel("filterNote");
			var oModel = this.getView().getModel("oModelCockpitOM_BWHANA");
			// Inicio - Ricardo Magno - (C0622403) - 21/10/2021 - Export da Lista para excel.
			var serviceLanguage = this.getLanguageServices();
			var aFilters = this.getFilters();
			aFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));

			var bFormFiltrosVisible = this.getView().byId("formFiltros").getVisible();
			if (bFormFiltrosVisible) {
				aFilters = jModel.getData().filters;
				this.onExportConfirmation(oModel, aFilters);
			} else {
				this.onExportConfirmation(oModel, aFilters);
			}
			// Fim - Ricardo Magno - (C0622403) - 21/10/2021 - Export da Lista para excel.

		},
		onExport: function (oData) {
			var aCols, oSettings, oSheet;
			var oView = this.getView();
			var i18n = oView.getModel("i18n").getResourceBundle();
			var aData = oData.results;
			//var vInputDateFormatter = this.formatter.inputDateFormatter.bind(this);
			// Inicio - Ricardo Magno - (C0622403) - 27/10/2021 - Correção para datas vazias.
			//aData.forEach(function (row) {
			// row["DiaRestante"] = vInputDateFormatter(row["DataConclusaoBase"]);
			// row["DataNota"] = vInputDateFormatter(row["DataInicioBase"]);
			//row["DataInicioDesejado"] = vInputDateFormatter(row["DataConclusaoDesejado"]);
			//row["DataConclusaoDesejado"] = vInputDateFormatter(row["DataInicioDesejado"]);
			//}.bind(this));
			// FIM - Ricardo Magno - (C0622403) - 27/10/2021 - Correção para datas vazias.
			aCols = this.createColumnConfig(i18n);
			oSettings = {
				workbook: {
					columns: aCols,
					hierarchyLevel: 'Level'
				},
				dataSource: aData,
				fileName: i18n.getText("exportFileName"),
				worker: false
			};
			oSheet = new Spreadsheet(oSettings);
			oSheet.build().finally(function () {
				oSheet.destroy();
			});
		},
		createColumnConfig: function (i18n) {
			var aCols = [];
			aCols.push({
				label: i18n.getText("txtNumNota"),
				property: 'CodNota',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText("txtDescricao"),
				property: 'DescNota',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText('txtTipoNota'),
				property: 'TipoNota',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText('txtCentro'),
				property: 'Centro',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText('txtCentroTrabalho'),
				property: 'CentroTrabalho',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText('txtGrpPlanejamento'),
				property: 'GrpPlanejamento',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText("txtCentroLocal"),
				property: 'CentroLocalizacao',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText('txtLocalInstalacao'),
				property: 'CodLocalInstalacao',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText('txtEquipamento'),
				property: 'CodEquipamento',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText('txtEquipamentoDesc'),
				property: 'DescEquipamento',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText('txtPrioridade'),
				property: 'Prioridade',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText('txtDataCriacao'),
				property: 'DataNota',
				type: EdmType.Date,
				format: i18n.getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});
			aCols.push({
				label: i18n.getText('txtInicioDesejado'),
				property: 'DataInicioDesejado',
				type: EdmType.Date,
				format: i18n.getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});
			aCols.push({
				label: i18n.getText('txtConclusaoDesejada'),
				property: 'DataConclusaoDesejado',
				type: EdmType.Date,
				format: i18n.getText("maskFormatDate"),
				inputFormat: "yyyymmdd",
				width: 25
			});
			aCols.push({
				label: i18n.getText('txtStatusSistema'),
				property: 'TxtStatusSistema',
				type: EdmType.Int32
			});
			aCols.push({
				label: i18n.getText('txtStatusUsuario'),
				property: 'TxtStatusUsuario',
				type: EdmType.Decimal
			});
			aCols.push({
				label: i18n.getText('txtNumOrdem'),
				property: 'OrdemNumero',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText('txtNotificador'),
				property: 'Notificador',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText('txtCentroCusto'),
				property: 'CentroCusto',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText('txtOrdemApropriacao'),
				property: 'OrdemApropriacao',
				type: EdmType.String
			});
			aCols.push({
				label: i18n.getText('txtElemtnoPEP'),
				property: 'ElementoPep',
				type: EdmType.String
			});
			// Inicio - Ricardo Magno - (C0622403) - 27/10/2021 - Correção para dias restantes negativos.
			aCols.push({
				label: i18n.getText('SLA'),
				property: 'DiaRestante',
				type: EdmType.Number
			});
			aCols.push({
				label: i18n.getText('txtDiasVenc'),
				property: 'DiasParaVencimento',
				type: EdmType.Number
			});
			aCols.push({
				label: i18n.getText('txtAtivoCritico'),
				property: 'AtivoCritico',
				type: EdmType.String
			});
			// FIM - Ricardo Magno - (C0622403) - 27/10/2021 - Correção para dias restantes negativos.
			return aCols;
		},
		// Inicio - Ricardo Magno - (C0622403) - 26/10/2021 - Export da Lista para excel.
		onExportConfirmation: function (oModel, aFilters) {
			var limitExport = 5000;
			var countList = this.countListOrder;
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			//var messageDialog = i18nModel.getText("txtDialogVolumeLista1") + " " + limitExport + " " + i18nModel.getText("txtDialogVolumeLista2");
			var messageDialog = i18nModel.getText("txtDialogVolumeLista");
			if (limitExport && limitExport < countList) {
				if (!this.oApproveReserveDialog) {
					this.oApproveReserveDialog = new Dialog({
						type: DialogType.Message,
						title: i18nModel.getText("buttonExport"),
						content: new Text({
							text: messageDialog
						}),
						beginButton: new Button({
							type: ButtonType.Emphasized,
							text: i18nModel.getText("buttonExportConfirmar"),
							press: function () {
								this.loadExportNote(oModel, aFilters);
								this.oApproveReserveDialog.close();
							}.bind(this)
						}),
						endButton: new Button({
							text: i18nModel.getText("buttonExportCancelar"),
							press: function () {
								this.oApproveReserveDialog.close();
							}.bind(this)
						})
					});
				}
				this.oApproveReserveDialog.open();
			} else if (countList) {
				this.loadExportNote(oModel, aFilters);
			} else {
				//MessageToast.show(i18nModel.getText("txtDialogError"));
				MessageToast.show(i18nModel.getText("txtCountListEmptyError"));
			}
		},
		loadExportNote: function (oModel, aFilters) {
				this.oView.setBusy(true);
				oModel.read("/NotaManutencaoSetT/", {
					filters: aFilters,
					success: function (oData, response) {
						this.onExport(oData);
						this.oView.setBusy(false);
					}.bind(this),
					error: function (oData, response) {
						MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErrorExport"));
						this.oView.setBusy(false);
					}.bind(this)
				});
			}
			// Fim - Ricardo Magno - (C0622403) - 26/10/2021 - Export da Lista para excel.

	});
});