sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller",
	"./Base",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/m/MessageToast",
	"sap/m/MessageBox",
	"./Formatter"
], function (JSONModel, Controller, Base, Filter, FilterOperator, MessageToast, MessageBox, Formatter) {
	"use strict";

	return Base.extend("NoteMaintenance.OM-Cockpit-NoteMaintenance.controller.OrderList", {
		formatter: Formatter,

		onInit: function () {
			this.oOwnerComponent = this.getOwnerComponent();

			this.oRouter = this.oOwnerComponent.getRouter();
			this.oModel = this.oOwnerComponent.getModel();

			this.oRouter.getRoute("RouteOrderList").attachPatternMatched(this._onOrderMatch, this);
		},

		_onOrderMatch: function (oEvent) {
			this._noteMaintenance = oEvent.getParameter("arguments").noteMaintenance || this._noteMaintenance || "0";
			
			// Início - Gabriel Aquino - C0621885 - 06/01/2022 - Backlog 413939.
			this.setDefaultValuesFields();
			// Fim - Gabriel Aquino - C0621885 - 06/01/2022 - Backlog 413939.
		},

		onBeforeRendering: function () {
			this.fetchingVariants();
		},
		//Inicio - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços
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
		//Fim - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços

		onSearch: function () {
			var objFilter = this.getObjFilters(),
				input = this.getView().byId("OrderCenterPlanningGroup"),
				// Início - Gabriel Aquino (C0621885) - 08/02/2021 - Obrigatoriedade do campo.
				inputSystemStatus = this.getView().byId("OrderSystemStatus");
				// Fim - Gabriel Aquino (C0621885) - 08/02/2021 - Obrigatoriedade do campo.

			// Início - Gabriel Aquino (C0621885) - 09/12/2021 - Tornar o campo "Status Sistema" e "Centro de Planejamento", obrigatório.
			if (objFilter.CenterPlanningGroup.length == 0) {
				input.setValueState(sap.ui.core.ValueState.Error);
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgErrorCenterPlanningGroup"));
			} 
			
			else if (objFilter.SystemStatus.length == 0) {
				inputSystemStatus.setValueState(sap.ui.core.ValueState.Error);
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgErrorSystemStatus"));
			} 
			
			else {
			
				input.setValueState(sap.ui.core.ValueState.None);
				inputSystemStatus.setValueState(sap.ui.core.ValueState.None);
			// Fim - Gabriel Aquino (C0621885) - 09/12/2021 - Tornar o campo "Status Sistema" e "Centro de Planejamento", obrigatório.

				if (objFilter.CenterPlanningGroup.length > 0 || objFilter.OrderNumber.length > 0) {
					var table = this.getView().byId("orderMaintenanceTable"),
						listFilter = this.getFilters();

					//Inicio - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços
					var serviceLanguage = this.getLanguageServices();
					listFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
					//Fim - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços

					table.bindItems({
						path: "oModelCockpitOM_BWHANA>/OrdemManutencaoSetT",
						// path: "oModelCockpitOM>/OrdemManutencaoSet",
						template: this.getView().byId("columnListItemOrderMaintenance"),
						templateShareable: true,
						filters: listFilter
					});

				 	if (input) {
				 		input.setValueState(sap.ui.core.ValueState.None);
				 	}
				 } else {
				 	if (input) {
				 		input.setValueState(sap.ui.core.ValueState.Error);
				 	}
					// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
					//MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow70"));
					// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				}
				// this.countList();
			// Início - Gabriel Aquino (C0621885) - 09/12/2021 - Tornar o campo "Status Sistema" e "Centro de Planejamento", obrigatório.	
			}
			// Fim - Gabriel Aquino (C0621885) - 09/12/2021 - Tornar o campo "Status Sistema" e "Centro de Planejamento", obrigatório.
		},

		getFilters: function () {
			var objFilter = this.getObjFilters(),
				oFilter = [],
				arrayFilterObj = [];

			if (objFilter.OrderNumber.length > 0) {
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
			if (objFilter.OrderType.length > 0) {
				//objFilter.OrderType = this.getKeyFromObjFilters(objFilter.OrderType); // Marcell Abreu (C0615452) - 03/08/2020 - Alteração formato do campo (Task 90692)

				arrayFilterObj = this.createArrayObjFilters(objFilter.OrderType, "TipoOrdem");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}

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

		onOrderSelected: function (order) {
			this._handleMessageBoxOpen(
				// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				this.getView().getModel("i18n").getResourceBundle().getText("msgBoxOpen70") + this._noteMaintenance + " " +
				this.getView().getModel("i18n").getResourceBundle().getText("msgBoxOpen71") + order + "?", "confirm", order);
			// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
		},

		_handleMessageBoxOpen: function (sMessage, sMessageBoxType, order) {
			MessageBox[sMessageBoxType](sMessage, {
				actions: [MessageBox.Action.YES, MessageBox.Action.NO],
				onClose: function (oAction) {
					if (oAction === MessageBox.Action.YES) {
						this.getView().setBusy(true);
						this.associateOrder(order);
					}
				}.bind(this)
			});
		},

		associateOrder: function (order) {
			var oModelECC = this.getView().getModel("oModelCockpitOM");

			if (order) {
				oModelECC.callFunction("/VincularOrdem", {
					"method": "POST",
					urlParameters: {
						"CodNota": this._noteMaintenance,
						"CodOrdem": order
					},
					success: function (oData, response) { // callback function for success
						this.getView().setBusy(false);

						// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow71"));
						// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.

						this.handleClose();
					}.bind(this),
					error: function (oError) { // callback function for error
                        this.getView().setBusy(false);
                        // Inicio - Ricardo Ferreira (C0622403) - 09/07/2021 - Adequação de texto i18n.
                        MessageBox.error(JSON.parse(oError.responseText).error.message.value);
                        //MessageBox.error("Ocorreu um erro! Tente novamente mais tarde.");
                        // Fim - Ricardo Ferreira (C0622403) - 09/07/2021 - Adequação de texto i18n.
                    }.bind(this)
				});
			} else {
				this.getView().setBusy(false);
				// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxError71"));
				// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
			}
		},

		onOrderLinkPress: function (oEvent) {
			var order = oEvent.getSource().getText(),
				oNextUIState;

			this.getOwnerComponent().getHelper().then(function (oHelper) {
				oNextUIState = oHelper.getNextUIState(2);
				this.oRouter.navTo("RouteOrderDetail", {
					layout: oNextUIState.layout,
					orderMaintenance: order,
					noteMaintenance: this._noteMaintenance
				});
			}.bind(this));
		},

		handleSortButtonPressed: function () {
			this.createViewSettingsDialog("SortOrderDialog");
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
				table = this.getView().byId("orderMaintenanceTable"),
				oBinding = table.getBinding("items");

			aSorters.push(new Sorter(sPath, bDescending));

			// apply the selected sort and group settings
			oBinding.sort(aSorters);
		},

		handleFullScreen: function () {
			var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/endColumn/fullScreen");
			this.oRouter.navTo("RouteOrderList", {
				layout: sNextLayout,
				noteMaintenance: this._noteMaintenance
			});
		},

		handleExitFullScreen: function () {
			var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/endColumn/exitFullScreen");
			this.oRouter.navTo("RouteOrderList", {
				layout: sNextLayout,
				noteMaintenance: this._noteMaintenance
			});
		},

		handleClose: function () {
			var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/endColumn/closeColumn");
			this.oRouter.navTo("RouteDetailNoteMaintenance", {
				layout: sNextLayout,
				noteMaintenance: this._noteMaintenance
			});
		},

		// Início - Gabriel Aquino (C0621885) - 08/02/2021 - Inclusão de valores default no campo.
		onAfterRendering: function () {
			this.setDefaultSystemStatus();
		},

		setDefaultSystemStatus: function () {
			var oModel = this._getModelFilter(),
				token1 = {
					text: this.getView().getModel("i18n").getResourceBundle().getText("txtAberto"),
					//Inicio - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
					key: this.getView().getModel("i18n").getResourceBundle().getText("StatusAberto"),//"I0001",
					//Fim - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
					//subKey: "ABER",
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("StatusAberto"),
					editable: false
				},
				token2 = {
					text: this.getView().getModel("i18n").getResourceBundle().getText("txtLiberado"),
					//Inicio - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
					key: this.getView().getModel("i18n").getResourceBundle().getText("StatusLiberado"),//"I0002",
					//Fim - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
					//subKey: "LIB",
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("StatusLiberado"),
					editable: false
				};

			oModel.setProperty("/SystemStatus", [token1, token2]);
		},
		// Fim - Gabriel Aquino (C0621885) - 08/02/2021 - Inclusão de valores default no campo.	
		// Início - Gabriel Aquino - C0621885 - 06/01/2022 - Backlog 413939.
		//Iserir nos campos da Lista de Ordens os mesmos valores do detalhe da Nota.
		setDefaultValuesFields: function () {
			var oModel = this.getView().getModel("filterOrder"),
				token4 = { //Centro de Planejamento
					text: this.getView().getModel("NoteMaintenanceDetail").getProperty("/Centro"),
					key: this.getOwnerComponent().getModel("NoteMaintenanceDetail").getProperty("/Centro"),
					editable: false
				},
				token5 = { //Centro de Localização
					text: this.getView().getModel("NoteMaintenanceDetail").getProperty("/CentroLocalizacao"),
					key: this.getOwnerComponent().getModel("NoteMaintenanceDetail").getProperty("/CentroLocalizacao"),
					editable: false
				},
				token6 = { //Local de Instalação
					text: this.getView().getModel("NoteMaintenanceDetail").getProperty("/CodLocalInstalacao"),
					key: this.getOwnerComponent().getModel("NoteMaintenanceDetail").getProperty("/CodLocalInstalacao"),
					subKey: this.getOwnerComponent().getModel("NoteMaintenanceDetail").getProperty("/CentroLocalizacao"),
					editable: false
				},
				token7 = { //Equipamento
					text: this.getView().getModel("NoteMaintenanceDetail").getProperty("/CodEquipamento"),
					key: this.getOwnerComponent().getModel("NoteMaintenanceDetail").getProperty("/CodEquipamento"),
					//subkey: this.getOwnerComponente().getModel("NoteMaintenanceDetail").getProperty(""),
					editable: false
				};

			if (this.getView().getModel("NoteMaintenanceDetail").getProperty("/CodEquipamento") !== "") {
				oModel.setProperty("/Equipment", [token7]);
			}
			
			oModel.setProperty("/CenterPlanningGroup", [token4]);
			oModel.setProperty("/LocationCenter", [token5]);
			oModel.setProperty("/LocationInstallation", [token6]);
			//oModel.setProperty("/Equipment", [token7]);
		}
		// Fim - Gabriel Aquino - C0621885 - 06/01/2022 - Backlog 413939
	});
});