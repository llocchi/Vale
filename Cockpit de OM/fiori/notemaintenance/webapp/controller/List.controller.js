sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"./Base",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",
	"sap/m/MessageToast",
	"./Formatter"
], function (JSONModel, Base, Filter, FilterOperator, Sorter, MessageToast, Formatter) {
	"use strict";

	return Base.extend("NoteMaintenance.OM-Cockpit-NoteMaintenance.controller.List", {
		formatter: Formatter,

		onInit: function () {
			this.oView = this.getView();
			this.oRouter = this.getOwnerComponent().getRouter();

			this.oView.setBusy(true);
			this.oRouter.getRoute("RouteListNoteMaintenance").attachPatternMatched(this._onNoteMaintenanceMatchedDashboard, this);
		},

		// onPressTesteConexaoVaees: function (oEvent) {
		// 	var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
		// 	var hash = (oCrossAppNavigator && oCrossAppNavigator.hrefForExternal({
		// 		target: {
		// 			semanticObject: "valescpcatalog",
		// 			action: "Display"
		// 		},
		// 		params: {
		// 			'/bs/plant1': "1058"
		// 		}
		// 	})) || ""; 

		// 	hash = hash.replace(/%252F/g, "/");

		// 	oCrossAppNavigator.toExternal({
		// 		target: {
		// 			shellHash: hash
		// 		}
		// 	});
		// },

		onBeforeRendering: function () {
			this.fetchingVariantsDefault();
		},

		onAfterRendering: function () {
			this.setDefaultSystemStatus();
		},

		_onNoteMaintenanceMatchedDashboard: function (oEvent) {
			var params = this.getOwnerComponent().getComponentData().startupParameters;

			var bool = false;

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

					this.getView().getModel("filterNote").setData(arrayFilter);

					this.searchDashboard(arrayFilter.filters);
					//Remove data from Storage
					oStorage.remove(params.filterName[0]);

					this.getOwnerComponent().getComponentData().startupParameters = {};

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
			var table = this.getView().byId("noteMaintenanceTable");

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
					// Início - Gabriel Aquino - (C0621885) - 06/01/2021 - Adequação de textos i18n.
					text: this.getView().getModel("i18n").getResourceBundle().getText("txtMSPN"),
					// Fim - Gabriel Aquino - (C0621885) - 06/01/2021 - Adequação de textos i18n.
					key: "I0068",
					subKey: "MSPN",
					editable: false
				},
				token2 = {
					// Início - Gabriel Aquino - (C0621885) - 06/01/2021 - Adequação de textos i18n.
					text: this.getView().getModel("i18n").getResourceBundle().getText("txtMSPR"),
					// Fim - Gabriel Aquino - (C0621885) - 06/01/2021 - Adequação de textos i18n.
					key: "I0070",
					subKey: "MSPR",
					editable: false
				};

			oModel.setProperty("/SystemStatus", [token1, token2]);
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

		countList: function (aFilters) {
			var jModel = this.getView().getModel("filterNote");
			var oModel = this.getView().getModel("oModelCockpitOM_BWHANA");

			oModel.read("/NotaManutencaoSetT/$count", {
				filters: aFilters,
				success: function (oData, response) {
					jModel.setProperty("/countListNote", "(" + oData + ")");
				},
				error: function (oData, response) {
					jModel.setProperty("/countListNote", "(0)");
				}
			});
		},

		onListItemPress: function (oEvent) {
			var sPath = oEvent.getSource().getBindingContextPath(),
				//note = sPath.toString().match(/'([^']+)'/)[1],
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
			var input = this.getView().byId("CenterPlanningGroup"),
				objFilter = this.getObjFilters();

			if (objFilter.CenterPlanningGroup.length > 0 || objFilter.NoteNumber.length > 0) {
				var table = this.getView().byId("noteMaintenanceTable"),
					listFilter = this.getFilters();

				if (input) {
					input.setValueState(sap.ui.core.ValueState.None);
				}

				this.getView().byId("formFiltros").setVisible(false);

				table.bindItems({
					path: "oModelCockpitOM_BWHANA>/NotaManutencaoSetT",
					template: this.getView().byId("columnListItemNoteMaintenance"),
					templateShareable: true,
					filters: listFilter
				});

				// Início - Marcell Abreu (C0615452) - 02/07/2020
				this.countList(this.getFilters()); //Atualizar o a quantidade de itens da lista
				// Fim - Marcell Abreu (C0615452) - 02/07/2020
			} else {
				if (input) {
					input.setValueState(sap.ui.core.ValueState.Error);
				}

				// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow001"));
				// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
			}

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
			//Fim - Marcell Abreu (C0615452) - 04/08/2020 - Ajuste parâmetros de pesquisa (Task 86288)

			if (objFilter.UserStatus.length > 0) {
				objFilter.UserStatus = this.getSubKeyFromObjFilters(objFilter.UserStatus);

				arrayFilterObj = this.createArrayObjFilters(objFilter.UserStatus, "TxtStatusUsuario", true);
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.SystemStatus.length > 0) {
				objFilter.SystemStatus = this.getSubKeyFromObjFilters(objFilter.SystemStatus);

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
		}
	});
});