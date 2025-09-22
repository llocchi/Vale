sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"./Base",
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",
	"sap/m/MessageToast",
	"./Formatter",
	"sap/m/Token",
	"sap/ui/comp/library",
	"sap/ui/core/EventBus",
	"sap/ui/export/library",
	"sap/ui/export/Spreadsheet",
	"sap/m/MessageBox",
	"sap/m/Text",
	"sap/m/ButtonType",
	"sap/m/Button",
	"sap/m/Dialog",
	"sap/m/DialogType"
], function (JSONModel, Base, Controller, Filter, FilterOperator, Sorter, MessageToast, Formatter, Token, library, EventBus,
	exportLibrary, Spreadsheet, MessageBox, Text, ButtonType, Button, Dialog, DialogType) {
	"use strict";
	// Início - Ricardo Magno - (C0622403) - 11/10/2021 ordermaintenance-4- Export da Lista.
	var EdmType = exportLibrary.EdmType;
	// Fim - Ricardo Magno - (C0622403) - 11/10/2021 - Export da Lista.
	return Base.extend("OrderMaintenance.OM-Cockpit-OrderMaintenance.controller.List", {
		formatter: Formatter,
		onInit: function () {
			this.oView = this.getView();
			this.oRouter = this.getOwnerComponent().getRouter();

			var bus = this.getOwnerComponent().getEventBus();
			bus.subscribe("ChannelOrderMaintenance", "onChangeOrder", this.refreshTable, this);
            
            this.oView.setBusy(true);
            this.oRouter.getRoute("RouteListOrderMaintenance").attachPatternMatched(this._onOrderMaintenanceMatchedDashboard, this);
            // Início - Gabriel Aquino - (C0621885) - 23/11/2020 - Adequação do idioma nas requisições dos serviços de filtro.
            this.initTipoOrdemModel();
            // Fim - Gabriel Aquino - (C0621885) - 23/11/2020 - Adequação do idioma nas requisições dos serviços de filtro.
            // Início - Ricardo Ferreira - (C0622403) - 18/11/2020 - Navegação entre aplicações.
            this.getOwnerComponent().getModel("filterOrder").setData({OrderType:[]});
            // Fim - Ricardo Ferreira - (C0622403) - 18/11/2020 - Navegação entre aplicações.
        },
        
        refreshTable: function (sChannelId, sEventId) {
			var table = this.getView().byId("orderMaintenanceTable"),
				listFilter = this.getFilters();
			this.getView().byId("formFiltros").setVisible(false);
			table.bindItems({
				path: "oModelCockpitOM_BWHANA>/OrdemManutencaoSetT",
				template: this.getView().byId("columnListItemOrderMaintenance"),
				templateShareable: true,
				filters: listFilter
			});
		},
		onBeforeRendering: function () {
			this.fetchingVariantsDefault();
		},
		onAfterRendering: function () {
			this.setDefaultSystemStatus();
			// Inicio - Raphael Barros (C0615451) - 02.12.2020 - Navegação de retorno das aplicações
			this.checkReturnNavigation();
			// Fim - Raphael Barros (C0615451) - 02.12.2020 - Navegação de retorno das aplicações
		},
		_onOrderMaintenanceMatchedDashboard: function (oEvent) {
			var params = this.getOwnerComponent().getComponentData().startupParameters;
			var bool = false;
			// if (i > 0) { // Caso encontre alguma xapp State, ele amazenará essa informação para o botão voltar.
			// 	i = i + 15;
			// 	this.urlState = url.substring(i);
			// 	if(params.origin[0]) {
			// 		this.origin = params.origin[0];
			// 	}
			// }

			for (var key in params) {
				if (params.hasOwnProperty(key) && key === "filterName") {
					bool = true;
				}
			}

			if (this.getView().byId("formFiltros").getVisible() !== true) {
				if (bool) {

					this.getView().byId("formFiltros").setVisible(true);
					this.getView().byId("filterBar").setVisible(false);
					this.getView().byId("variantManagement").setVisible(false);
					this.getView().byId("flexBoxButtonSearch").setVisible(true);
					//Get Storage object to use
					var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);
					//Get data from Storage
					var arrayFilter = JSON.parse(oStorage.get(params.filterName[0]));
					//Se o filterName não existir mais no storage, significa que a navegação teve origem
					//no dashboard, passou pela lista de ordem, e agora está retornando de outra aplicação
					//para a lista de ordem.
					if (!arrayFilter) {
						arrayFilter = JSON.parse(oStorage.get("filtersBeforeNavigation"));
						if (arrayFilter) {
							this.getView().getModel("filterOrder").setData(arrayFilter);
							this.plannerDashboard = true;
						}
					} else {
						this.getView().getModel("filterOrder").setData(arrayFilter);
					}

					this.getView().getModel("filterOrder").setData(arrayFilter);
					this.searchDashboard(arrayFilter.filters);
					// Inicio - Raphael Barros (C0615451) - 26.11.2020 - Navegação de retorno das aplicações

					var navigationParams = {};
					if (this.plannerDashboard) {
						navigationParams.filter = JSON.parse(decodeURI(oStorage.get("filtersFromPlannerDashboard")));
						oStorage.remove("filtersFromPlannerDashboard");
					} else {
						navigationParams.filterName = params.viewFilter[0];
						navigationParams.filter = oStorage.get(params.viewFilter[0]);
					}

					var oModelNavigation = new JSONModel(navigationParams);
					sap.ui.getCore().setModel(oModelNavigation, "NavigationParameters");
					oStorage.remove(params.viewFilter[0]);
					// Fim - Raphael Barros (C0615451) - 26.11.2020 - Navegação de retorno das aplicações
					//Remove data from Storage
					oStorage.remove(params.filterName[0]);
					this.getOwnerComponent().getComponentData().startupParameters = "";

					this.getView().setBusy(false);
				} else {
					this.getView().setBusy(false);
					this.getView().byId("formFiltros").setVisible(false);
					this.getView().byId("filterBar").setVisible(true);
					this.getView().byId("variantManagement").setVisible(true);
					this.getView().byId("flexBoxButtonSearch").setVisible(false);
				}
			}
		},
		searchDashboard: function (aFiltersDashboard) {
			var table = this.getView().byId("OrderMaintenanceTable");
			//Inicio - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços
			var serviceLanguage = this.getLanguageServices();
			aFiltersDashboard.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			//Fim - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços

			table.bindItems({
				path: "oModelCockpitOM_BWHANA>/OrdemManutencaoSetT",
				template: this.getView().byId("columnListItemOrderMaintenance"),
				templateShareable: true,
				filters: aFiltersDashboard
			});
			this.countList(aFiltersDashboard);
		},
		onPressVoltarDashboard: function () {
			var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation"),
				urlState = this.urlState,
				target = this.origin,
				hash = "";
			hash = (oCrossAppNavigator && oCrossAppNavigator.hrefForExternal({
				target: {
					semanticObject: target,
					action: "Display"
				},
				appStateKey: urlState
			})) || "";
			oCrossAppNavigator.toExternal({
				target: {
					shellHash: hash
				}
			});
		},
		onPressNovaConsulta: function () {
			this.getView().byId("filterBar").setVisible(true);
			this.getView().byId("variantManagement").setVisible(true);
			this.getView().byId("flexBoxButtonSearch").setVisible(false);
		},
		setDefaultSystemStatus: function () {
			var oModel = this._getModelFilter(),
				token1 = {
					// Início - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
					text: this.getView().getModel("i18n").getResourceBundle().getText("txtAberto"),
					// Fim - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
					//Inicio - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
					key: this.getView().getModel("i18n").getResourceBundle().getText("StatusAberto"),//"I0001",
					//Fim - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
					//subKey: "ABER",
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("StatusAberto"),
					editable: false
				},
				token2 = {
					// Início - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
					text: this.getView().getModel("i18n").getResourceBundle().getText("txtLiberado"),
					// Fim - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
					//Inicio - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
					key: this.getView().getModel("i18n").getResourceBundle().getText("StatusLiberado"),//"I0002",
					//Fim - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
					//subKey: "LIB",
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("StatusLiberado"),
					editable: false
				};
			oModel.setProperty("/SystemStatus", [token1, token2]);
		},
		onUpdateListFinished: function(oControlEvent){
		  
		  if (oControlEvent.getParameters().actual > 0 ){
				this.getView().byId("idExportButton").setVisible(true);
				this.getView().byId("idSortSettingsButton").setVisible(true);
			}
		},
		onUpdateListStarted: function(oControlEvent){
			
			var jModel = this.getView().getModel("filterOrder");
		  	jModel.setProperty("/countListOrder", "");
			this.getView().byId("idExportButton").setVisible(false);
			this.getView().byId("idSortSettingsButton").setVisible(false);

		},
		countList: function (aFilters) {
			var jModel = this.getView().getModel("filterOrder");
			var oModel = this.getView().getModel("oModelCockpitOM_BWHANA");

		// Inicio - 23/03/2022 - Marcell Abreu - C0615452 - Backlog Item 562891
		//	var serviceLanguage = this.getLanguageServices();
		//	aFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
		// Fim - 23/03/2022 - Marcell Abreu - C0615452 - Backlog Item 562891
		
			oModel.read("/OrdemManutencaoSetT/$count", {
				filters: aFilters,
				success: function (oData, response) {
					jModel.setProperty("/countListOrder", "(" + oData + ")");
					this.countListOrder = parseInt(oData,10);
				// Inicio - 23/03/2022 - Marcell Abreu - C0615452 - Backlog Item 562891	
				//	this.getView().byId("idExportButton").setVisible(true);
				//	this.getView().byId("idSortSettingsButton").setVisible(true);
				// Fim - 23/03/2022 - Marcell Abreu - C0615452 - Backlog Item 562891
				}.bind(this),
				error: function (oData, response) {
					jModel.setProperty("/countListOrder", "(0)");
				}.bind(this)
			});
		},
		onListItemPress: function (oEvent) {
			// Inicio - Raphael Barros - 22.12.2020 - Consumo de serviços apenas na abertura do detalhe
			var listItemPress = {};
			listItemPress.openDetail = true;
			var oModelListItemPress = new JSONModel(listItemPress);
			sap.ui.getCore().setModel(oModelListItemPress, "ListItemPress");
			// Fim - Raphael Barros - 22.12.2020 - Consumo de serviços apenas na abertura do detalhe
			var sPath = oEvent.getSource().getBindingContextPath(),
				//	order = sPath.toString().match(/'([^']+)'/)[1],
				oNextUIState;
			// Inicio - Marcell Abreu - 22/01/2020 - Adequação do padrão de navegação considerando o idioma
			var regExp = /\(([^)]+)\)/;
			var matches = regExp.exec(sPath);
			var order = matches[1];
			// Fim - Marcell Abreu - 22/01/2020 - Adequação do padrão de navegação considerando o idioma
			this.getOwnerComponent().getHelper().then(function (oHelper) {
				oNextUIState = oHelper.getNextUIState(1);
				this.oRouter.navTo("RouteDetailOrderMaintenance", {
					layout: oNextUIState.layout,
					orderMaintenance: order
				});
			}.bind(this));
		},
		
		onSearch: function () {
			
			this.getView().byId("idExportButton").setVisible(false);
			this.getView().byId("idSortSettingsButton").setVisible(false);
			
			var objFilter = this.getObjFilters(),
				input = this.getView().byId("CenterPlanningGroup"),
				// Início - Gabriel Aquino (C0621885) - 22/10/2020 - Inclusão do campo "Status Sistema".
				inputSystemStatus = this.getView().byId("SystemStatus");
			// Fim - Gabriel Aquino (C0621885) - 22/10/2020 - Inclusão do campo "Status Sistema".
			// Início - Ricardo Magno - (C0622403) - 11/10/2021 - Export da Lista campos obrigatorios.
			var inputCenterWorkCenter = this.getView().byId("CenterWorkCenter");
			var inputWorkCenter = this.getView().byId("WorkCenter");
			// Fim - Ricardo Magno - (C0622403) - 11/10/2021 - Export da Lista campos obrigatorios.

			// Início - Gabriel Aquino (C0621885) - 22/10/2020 - Tornar o campo "Status Sistema" e "Centro de Planejamento", obrigatório.
			if (objFilter.CenterPlanningGroup.length == 0) {
				input.setValueState(sap.ui.core.ValueState.Error);
				// Início - Gabriel Aquino (C0621885) - 26/10/2020 - Inclusão de alerta de preenchimento do campo Centro de Planejamento.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgCenterPlanningGroup"));
				// Fim - Gabriel Aquino (C0621885) - 26/10/2020 - Inclusão de alerta de preenchimento do campo Centro de Planejamento.
			} else if (objFilter.SystemStatus.length == 0) {
				inputSystemStatus.setValueState(sap.ui.core.ValueState.Error);
				// Início - Gabriel Aquino (C0621885) - 26/10/2020 - Inclusão de alerta de preenchimento do campo Status Sistema.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgSystemStatus"));
				// Fim - Gabriel Aquino (C0621885) - 26/10/2020 - Inclusão de alerta de preenchimento do campo Status Sistema.
			} else {

				input.setValueState(sap.ui.core.ValueState.None);
				inputSystemStatus.setValueState(sap.ui.core.ValueState.None);
				// Início - Ricardo Magno - (C0622403) - 11/10/2021 - Export da Lista.
				inputCenterWorkCenter.setValueState(sap.ui.core.ValueState.None);
				inputWorkCenter.setValueState(sap.ui.core.ValueState.None);
				// Fim - Ricardo Magno - (C0622403) - 11/10/2021 - Export da Lista.
				// Fim - Gabriel Aquino (C0621885) - 22/10/2020 - Tornar o campo "Status Sistema", obrigatório.

				if (objFilter.CenterPlanningGroup.length > 0 || objFilter.OrderNumber.length > 0) {
					var table = this.getView().byId("OrderMaintenanceTable"),
						listFilter = this.getFilters();

					var serviceLanguage = this.getLanguageServices();
					listFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));

					table.bindItems({
						path: "oModelCockpitOM_BWHANA>/OrdemManutencaoSetT",
						template: this.getView().byId("columnListItemOrderMaintenance"),
						templateShareable: true,
						// parameters: {
						// 	expand: "NotifyRef"
						// },
						filters: listFilter
					});

					this.getView().byId("formFiltros").setVisible(false);

					if (input) {
						input.setValueState(sap.ui.core.ValueState.None);
					}

	// Inicio - 23/03/2022 - Marcell Abreu - C0615452 - Backlog Item 562891
					// Início - Raphael Barros (C0615451) - 02/07/2020
		//			this.countList(this.getFilters());
					this.countList(listFilter);
					// Fim - Raphael Barros (C0615451) - 02/07/2020
	// Fim - 23/03/2022 - Marcell Abreu - C0615452 - Backlog Item 562891
				}
				//else {
				// 	if (input) {
				// 		input.setValueState(sap.ui.core.ValueState.Error);
				// 	}
				// 	MessageToast.show("Favor, preencher o campo Centro de Planejamento!");
				// }
				// Início -  Gabriel Aquino (C0621885) - 22/10/2020 - Tornar o campo "Status Sistema", obrigatório	
			}
			// Fim -  Gabriel Aquino (C0621885) - 22/10/2020 - Tornar o campo "Status Sistema", obrigatório

			// Início - Raphael Barros (C0615451) - 02/07/2020
			// Count será feito se o campo estiver preenchido
			//this.countList(this.getFilters());
			// Fim - Raphael Barros (C0615451) - 02/07/2020
		},
		getFilters: function () {
			var objFilter = this.getObjFilters(),
				oFilter = [],
				arrayFilterObj = [];
			/*if (objFilter.OrderNumber.length > 0) {
				objFilter.OrderNumber = this.getKeyFromObjFilters(objFilter.OrderNumber);
				arrayFilterObj = this.createArrayObjFilters(objFilter.OrderNumber, "CodOrdem");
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
			}*/

			// Início - Marcell Abreu (C0615452) - 29/09/2020 - Ajuste parâmetros de pesquisa (Task 86288)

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
										listFilter.push(new Filter("Centro", FilterOperator.EQ, listReview));
										found = true;
									}
								} else {
									orReviewList.push(ReviewElement.text);
								}
							}.bind(this));
						}
						if (found) {
							listFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
							andList = new Filter({
								filters: listFilter,
								and: true
							});
							arrayFilterObj.push(andList);
						} else {
							createFilter(center.key);
						}
						//Nenhum campo a combinar
					} else {
						orCenterPlanningGroupList.push(center.text);
					}
				}.bind(this));

				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orReviewList, "Revisão"));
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
			//Fim - Marcell Abreu (C0615452) - 29/09/2020 - Ajuste parâmetros de pesquisa (Task 86288)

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
				//Inicio - Ricardo Magno (C0622403) - 19/10/2021 - Remoção do status RELR
				oFilter.push(new Filter("TxtStatusSistema", FilterOperator.NotContains, this.getView().getModel("i18n").getResourceBundle().getText(
					"statusSistemaRELR")));
				//Fim - Ricardo Magno (C0622403) - 19/10/2021 - Remoção do status RELR
			}
			if (objFilter.OrderNumber.length > 0) {
				objFilter.OrderNumber = this.getKeyFromObjFilters(objFilter.OrderNumber);
				arrayFilterObj = this.createArrayObjFilters(objFilter.OrderNumber, "CodOrdem");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.OrderType.length > 0) {
				//objFilter.OrderType = this.getKeyFromObjFilters(objFilter.OrderType); // Marcell Abreu (C0615452) - 03/08/2020 - Alteração formato do campo (Task 90692)
				arrayFilterObj = this.createArrayObjFilters(objFilter.OrderType, "TipoOrdem");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			// Início - Marcell Abreu (C0615452) - 03/08/2020 - Inclusão do campo Ativo Crítico (Task 90684)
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
			// Fim - Marcell Abreu (C0615452) - 03/08/2020 - Inclusão do campo Ativo Crítico (Task 90684)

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

			// Início - Marcell Abreu - C0621885 - 14/03/2022 - Backlog 558101.
				//arrayFilterObj = this.createArrayObjFilters(objFilter.Equipamento, "Equipamento", true);
				  arrayFilterObj = this.createArrayObjFilters(objFilter.Equipamento, "CodEqpto", true);
			// Fim - Marcell Abreu - C0621885 - 14/03/2022 - Backlog 558101.
			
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
				this[dialogName] = sap.ui.xmlfragment("OrderMaintenance.OM-Cockpit-OrderMaintenance.view.fragments." + sDialogFragmentName, this);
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
				table = this.getView().byId("OrderMaintenanceTable"),
				oBinding = table.getBinding("items");
			aSorters.push(new Sorter(sPath, bDescending));
			// apply the selected sort and group settings
			oBinding.sort(aSorters);
		},
		// Início - Ricardo Magno - (C0622403) - 11/10/2021 - Export da Lista.
		onLoadExport: function () {
			var jModel = this.getView().getModel("filterOrder");
			var oModel = this.getView().getModel("oModelCockpitOM_BWHANA");
			// var input = this.getView().byId("CenterPlanningGroup"),
			// 	inputSystemStatus = this.getView().byId("SystemStatus"),
			// 	inputCenterWorkCenter = this.getView().byId("CenterWorkCenter"),
			// 	inputWorkCenter = this.getView().byId("WorkCenter");
			// var countList = this.countListOrder;
			var serviceLanguage = this.getLanguageServices();
			var aFilters = this.getFilters();
			aFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			// Inicio - Ricardo Magno - (C0622403) - 21/10/2021 - Export da Lista depois da navegação.
			var bFormFiltrosVisible = this.getView().byId("formFiltros").getVisible();
			// if(countList !== undefined && countList !== 0){
			if (bFormFiltrosVisible) {
				aFilters = jModel.getData().filters;
				this.onExportConfirmation(oModel, aFilters);
				//this.loadExportOrder(oModel, aFilters);
			} else{
				//this.loadExportOrder(oModel, aFilters);
				this.onExportConfirmation(oModel, aFilters);
			}
			// 	else {
			// 		// FIM - Ricardo Magno - (C0622403) - 21/10/2021 - Export da Lista depois da navegação.
			// 		if ((jModel.getData().SystemStatus === undefined || jModel.getData().CenterPlanningGroup === undefined || jModel.getData().CenterWorkCenter ===
			// 				undefined || jModel.getData().WorkCenter === undefined)) {
			// 			MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgExportRequired"));
			// 			if (jModel.getData().SystemStatus === undefined) {
			// 				inputSystemStatus.setValueState(sap.ui.core.ValueState.Error);
			// 			}
			// 			if (jModel.getData().CenterPlanningGroup === undefined) {
			// 				input.setValueState(sap.ui.core.ValueState.Error);
			// 			}
			// 			if (jModel.getData().CenterWorkCenter === undefined) {
			// 				inputCenterWorkCenter.setValueState(sap.ui.core.ValueState.Error);
			// 			}
			// 			if (jModel.getData().WorkCenter === undefined) {
			// 				inputWorkCenter.setValueState(sap.ui.core.ValueState.Error);
			// 			}
			// 		} else {
			// 			if (jModel.getData().SystemStatus.length < 1 || jModel.getData().CenterPlanningGroup.length < 1 || jModel.getData().CenterWorkCenter
			// 				.length < 1 || jModel.getData().WorkCenter.length < 1) {
			// 				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgExportRequired"));
			// 				if (jModel.getData().SystemStatus.length === 0) {
			// 					inputSystemStatus.setValueState(sap.ui.core.ValueState.Error);
			// 				}
			// 				if (jModel.getData().CenterPlanningGroup.length === 0) {
			// 					input.setValueState(sap.ui.core.ValueState.Error);
			// 				}
			// 				if (jModel.getData().CenterWorkCenter.length === 0) {
			// 					inputCenterWorkCenter.setValueState(sap.ui.core.ValueState.Error);
			// 				}
			// 				if (jModel.getData().WorkCenter.length === 0) {
			// 					inputWorkCenter.setValueState(sap.ui.core.ValueState.Error);
			// 				}
	
			// 			} else {
			// 				inputSystemStatus.setValueState(sap.ui.core.ValueState.None);
			// 				input.setValueState(sap.ui.core.ValueState.None);
			// 				inputCenterWorkCenter.setValueState(sap.ui.core.ValueState.None);
			// 				inputWorkCenter.setValueState(sap.ui.core.ValueState.None);
			// 				this.onExportConfirmation(oModel, aFilters);
			// 			}
			// 		}
			// 	// Inicio - Ricardo Magno - (C0622403) - 21/10/2021 - Export da Lista depois da navegação.
			// 	}
			// }else{
			// 	if(countList === 0){
			// 		MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("txtCountListEmptyError"));	
			// 	}else{
			// 		MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("txtCountListUndefinedError"));
			// 	}
				
			// }
			// FIM - Ricardo Magno - (C0622403) - 21/10/2021 - Export da Lista depois da navegação.
		},
		onExport: function (oData) {
			var aCols, oSettings, oSheet;

			var oView = this.getView();
			var i18n = oView.getModel("i18n").getResourceBundle();
			var aData = oData.results;
			var vRiskFormatterText = this.formatter.riskFormatterText.bind(this);
			aData.forEach(function (row) {
				row["RiscoCMA"] = vRiskFormatterText(row["RiscoCMA"]);
			}.bind(this));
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
					label: i18n.getText("txtNOrdem"),
					property: 'CodOrdem',
					type: EdmType.String
				});
				aCols.push({
					label: i18n.getText("txtDescr"),
					property: 'DescOrdem',
					type: EdmType.String
				});
				aCols.push({
					label: i18n.getText('txtCntLoc'),
					property: 'CentroLocalizacao',
					type: EdmType.String
				});
				aCols.push({
					label: i18n.getText('txtLocInstal'),
					property: 'CodLocalInstalacao',
					type: EdmType.String
				});
				aCols.push({
					label: i18n.getText('txtEquipmt'),
					property: 'CodEqpto',
					type: EdmType.String
				});
				aCols.push({
					label: i18n.getText('txtEquipmtDesc'),
					property: 'Equipamento',
					type: EdmType.String
				});
				aCols.push({
					label: i18n.getText('txtAtvCrit'),
					property: 'AtivoCritico',
					type: EdmType.String
				});
				aCols.push({
					label: i18n.getText("txtTipoOrd"),
					property: 'TipoOrdem',
					type: EdmType.String
				});
				aCols.push({
					label: i18n.getText('txtCentro'),
					property: 'Centro',
					type: EdmType.String
				});
				// aCols.push({
				// 	label: i18n.getText('txtCentTrab'),
				// 	property: 'CentroCentroTrabalho',
				// 	type: EdmType.String
				// });
                // Inicio - Ricardo Magno - (C0622403) - 27/01/2022 - Correção do centro de trabalho
				aCols.push({
					label: i18n.getText('txtCentTrab'),
					property: 'CentroTrabalho',
					type: EdmType.String
				});
                // Fim - Ricardo Magno - (C0622403) - 27/01/2022 - Correção do centro de trabalho
				aCols.push({
					label: i18n.getText('lblGrpPlanej'),
					property: 'GrpPlanejamento',
					type: EdmType.String
				});
				aCols.push({
					label: i18n.getText('txtRevis'),
					property: 'Revisao',
					type: EdmType.String
				});
                // Inicio - Ricardo Magno - (C0622403) - 27/10/2021 - Correção para dias restantes negativos.
				aCols.push({
					label: i18n.getText('txtDiasPV'),
					property: 'DiaRestante',
					type: EdmType.Number
				});
                // FIM - Ricardo Magno - (C0622403) - 27/10/2021 - Correção para dias restantes negativos.
				aCols.push({
					label: i18n.getText('txtPrioriza'),
					property: 'AvaliacaoCMA',
					type: EdmType.Decimal
				});
				aCols.push({
					label: i18n.getText('txtStatusUsu'),
					property: 'TxtStatusUsuario',
					type: EdmType.String
				});
				aCols.push({
					label: i18n.getText('txtStatusSist'),
					property: 'TxtStatusSistema',
					type: EdmType.String
				});
				aCols.push({
					label: i18n.getText('txtNnota'),
					property: 'CodNota',
					type: EdmType.String
				});
				aCols.push({
					label: i18n.getText('txtDataCri'),
					property: 'DataCriacao',
					type: EdmType.Date,
					format: i18n.getText("maskFormatDate"),
					inputFormat: i18n.getText("maskInputFormatDate"),
					width: 25
				});
				aCols.push({
					label: i18n.getText('txtDataV'),
					property: 'DataVencimento',
					type: EdmType.Date,
					format: i18n.getText("maskFormatDate"),
					inputFormat: i18n.getText("maskInputFormatDate"),
					width: 25
				});
				aCols.push({
					label: i18n.getText('txtRisc'),
					property: 'RiscoCMA',
					type: EdmType.String
				});
				aCols.push({
					label: i18n.getText('txtQtdeEntregue'),
					property: 'QtdeEntregue',
					type: EdmType.String
				});
				aCols.push({
					label: i18n.getText('txtQtdeRequisitada'),
					property: 'QtdeRequisitada',
					type: EdmType.String
				});

				return aCols;
			},
			// Fim - Ricardo Magno - (C0622403) - 11/10/2021 - Export da Lista.
			// Inicio - Ricardo Magno - (C0622403) - 21/10/2021 - Export da Lista depois da navegação.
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
								this.loadExportOrder(oModel, aFilters);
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
				this.loadExportOrder(oModel, aFilters);
			} else {
				//MessageToast.show(i18nModel.getText("txtDialogError"));
				MessageToast.show(i18nModel.getText("txtCountListEmptyError"));
			}
		},
		loadExportOrder: function(oModel, aFilters){
			this.oView.setBusy(true);
			oModel.read("/OrdemManutencaoSetT/", {
				//urlParameters: {"$top" : 5000},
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
		// Fim - Ricardo Magno - (C0622403) - 21/10/2021 - Export da Lista depois da navegação.
	});
});