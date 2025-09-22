sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/m/Token",
	"sap/ui/comp/library",
	"sap/m/MessageToast"
], function (JSONModel, Controller, Filter, FilterOperator, Token, library, MessageToast) {
	"use strict";

	return Controller.extend("Scheduling.OM-Cockpit-SchedulingDashboard.controller.Base", {
		onInit: function () {

		},

		getCockpitModel: function () {
			return this.getView().getModel("oModelCockpitOM_BWHANA");
		},

		getNoteMaintenance: function (cod) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getCockpitModel();
				var filter = [];

				filter.push(new Filter("CodNota", FilterOperator.EQ, cod));

				oModel.read("/NotaManutencaoSet", {
					urlParameters: {
						"select": "DataConclusaoDesejado"
					},
					filters: filter,
					success: function (odata, response) {
						resolved(odata);
					},
					error: function (odata, response) {
						rejected("");
					}
				});
			}.bind(this));
		},

		getFiltersReplacingCenterPlanningGroup: function (center, statusSistemaBoolean) {
			var oDataFilters = this.getFilters(statusSistemaBoolean),
				filters = oDataFilters[0].aFilters,
				aux = [],
				oDataFiltersAUX = [];

			filters.forEach(function (item) {
				var ItembAnd = item.bAnd;
				item.aFilters.forEach(function (itemFilter) {
					var ret = true;

					if (itemFilter.aFilters) {
						itemFilter.aFilters.forEach(function (subFilter) {
							if (subFilter.sPath === "Centro" && subFilter.oValue1 !== center) { // Não remove os grupos de planejamento do centro selecionado
								ret = false;

							} else if (subFilter.sPath !== "Centro" || (subFilter.sPath === "Centro" && subFilter.oValue1 === center)) {

								ret = true;
								aux = itemFilter;
							}
						});
					} else {

						ret = itemFilter.sPath !== "Centro" || (itemFilter.sPath === "Centro" && itemFilter.oValue1 === center);

						aux = itemFilter;
					}

					if (ret) {

						if (ItembAnd) {
							aux = new Filter({
								filters: [aux],
								and: true
							});
						}

						oDataFiltersAUX.push(aux);
					}
				});
			});

			filters = oDataFiltersAUX;

			return filters;
		},
		getFilters: function (boolStatusSistemaPadroes, boolStatusUsuarioPadroes, boolDataVencimento) {
			var objFilter = this.getObjFilters(),
				oFilter = [],
				arrayFilterObj = [];

			if (objFilter.AtivoCritico) {

				var ativoCritico;
				if (objFilter.AtivoCritico == 'S') {
					ativoCritico = "X";
				} else {
					ativoCritico = "";
				}

				oFilter.push(new Filter("AtivoCritico", FilterOperator.EQ, ativoCritico));

			}

			if (objFilter.RiscoCMA) {

				var riscoCMA;
				if (objFilter.RiscoCMA == 'S') {
					riscoCMA = "GRN";
					oFilter.push(new Filter("RiscoCMA", FilterOperator.EQ, riscoCMA));
				}
			}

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

						objFilter.LocationInstallation.forEach(function (LocationInstallationElement) {
							var listLocationInstallation = [LocationInstallationElement.key];

							if (!this._isRanger(LocationInstallationElement.text.toUpperCase())) { // Verifica se foi utilizado algum padrão na busca

								if (LocationInstallationElement.subKey[1] === center.key) {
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
				var orList = [],
					aTemp = [];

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
						} else {
							createFilter(center.key);
						}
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
			if (objFilter.TipoOrdem.length > 0) { //TipoOrdem
				if (objFilter.TipoOrdem[0] !== "") {
					arrayFilterObj = this.createArrayObjFilters(objFilter.TipoOrdem, "TipoOrdem");
					oFilter.push(new Filter(arrayFilterObj, false));
					arrayFilterObj = [];
				}
			}
			if (!boolDataVencimento){
				if (objFilter.ConclusionDate.length > 0 && objFilter.ConclusionDate[0] !== "") {
					var listDate = this.dateFormatter(objFilter.ConclusionDate); // Transforma a data para o formato que esta no Hana (yyyyMMdd)
	
					if (listDate.length > 1) { // Caso tenha duas datas
						arrayFilterObj.push(new Filter("DataVencimento", FilterOperator.BT, listDate[0], listDate[1]));
					} else { // Caso tenha apenas uma data
						var firstDate = listDate[0];
						var nextWeek = listDate[0];
						nextWeek.setDate(firstDate.getDate() + 7);
						arrayFilterObj.push(new Filter("DataVencimento", FilterOperator.LE, Formatter.sDateFormatterForFilter(nextWeek.toLocaleDateString())));
						arrayFilterObj.push(new Filter("DataVencimento", FilterOperator.GT, Formatter.sDateFormatterForFilter(firstDate.toLocaleDateString())));
					}
	
					oFilter.push(new Filter(arrayFilterObj, false));
					arrayFilterObj = [];
				}
			}
		
			if (!boolStatusSistemaPadroes) { // Adiciona automaticamente o filtro ABER e LIB para todos que não enviarem o booleano.
				var systemStatus = [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"), this.getView().getModel("i18n").getResourceBundle()
					.getText("keyLIB")
				];

				arrayFilterObj = this.createArrayObjFilters(systemStatus, "TxtStatusSistema", true);
				oFilter.push(new Filter(arrayFilterObj, false));

				var statusLBRJ = [];
				statusLBRJ = statusLBRJ.concat(new Filter("TxtStatusSistema", FilterOperator.NotContains, this.getView().getModel("i18n").getResourceBundle()
					.getText("keyLBRJ")));

				var andStatusLBRJ = new Filter({
					filters: statusLBRJ,
					and: true
				});

				oFilter.push(new Filter(andStatusLBRJ, false));
			}
			if (!boolStatusUsuarioPadroes) {
				arrayFilterObj = [];

				var userStatus = [this.getView().getModel("i18n").getResourceBundle().getText("keyAGPR"), 
					this.getView().getModel("i18n").getResourceBundle().getText("keyAGRP"), 
					//Início - Gabriel Aquino - C0621885 - 05/03/2024 - Incluindo novos Status
					this.getView().getModel("i18n").getResourceBundle().getText("keyAGEF"),
					this.getView().getModel("i18n").getResourceBundle().getText("keyAGMO"),
					//Fim - Gabriel Aquino - C0621885 - 05/03/2024 - Incluindo novos Status
				];

				arrayFilterObj = this.createArrayObjFilters(userStatus, "TxtStatusUsuario", true);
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

		//Return an object that contains the keys/sub-keys of all the fields in FilterBar
		getObjWithKeys: function () {
			var objFilter = this.getObjFilters();

			//Extraction of keys/sub-keys of each field
			var CenterPlanningGroup = this.getKeysFromFilter(objFilter.CenterPlanningGroup, false);
			var PlanningGroup = this.getKeysFromFilter(objFilter.PlanningGroup, false);
			var LocationCenter = this.getKeysFromFilter(objFilter.LocationCenter, false);
			var LocationInstallation = this.getKeysFromFilter(objFilter.LocationInstallation, true);
			var CenterWorkCenter = this.getKeysFromFilter(objFilter.CenterWorkCenter, false);
			var WorkCenter = this.getKeysFromFilter(objFilter.WorkCenter, true);
			var Review = this.getKeysFromFilter(objFilter.Review, false);

			var TipoOrdem = this.getKeysFromFilter(objFilter.TipoOrdem, false);
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();

			if (WorkCenter.length > 0) {
				WorkCenter = WorkCenter.map(function (item) {
					if (typeof (item) === "string") {
						return item;
					} else if (typeof (item) === "object") {
						return item.join(" / ");
					}
					return item.join(" / ");
				});
			}
			if (LocationInstallation.length > 0) {
				LocationInstallation = LocationInstallation.map(function (item) {
					if (typeof (item) === "string") {
						return item;
					} else if (typeof (item) === "object") {
						return item.join(" / ");
					}
					return item.join(" / ");
				});
			}

			var aObj = [{
				"label": i18nModel.getText("lblCP"),
				"key": CenterPlanningGroup
			}, {
				"label": i18nModel.getText("lblGP"),
				"key": PlanningGroup
			}, {
				"label": i18nModel.getText("lblCTC"),
				"key": WorkCenter
			}, {
				"label": i18nModel.getText("lblCL"),
				"key": LocationCenter
			}, {
				"label": i18nModel.getText("lblLI"),
				"key": LocationInstallation
			}, {
				"label": i18nModel.getText("lblRev"),
				"key": Review
			}, {
				"label": i18nModel.getText("lblTipo"),
				"key": TipoOrdem
			}];

			var aux = [];
			for (var i in aObj) {
				if (aObj[i].key.length > 0) {
					aux.push(aObj[i]);
				}
			}

			return aux;
		},
		getKeysFromFilter: function (arrayFilter, subkey) {
			var arrayValues = [];
			if (arrayFilter !== "") {
				if (subkey === true) {
					arrayFilter.forEach(function (item) {
						if (item.key.indexOf("range_") >= 0) {
							arrayValues.push(item.text);
						} else if (item.hasOwnProperty("subKey") && item.subKey !== "" && item.subKey.length > 1) {
							arrayValues.push(item.subKey);
						}
					});
				} else {
					arrayFilter.forEach(function (item) {
						arrayValues.push(item.key);
					});
				}

			}

			return arrayValues;
		},

		///////////////////////////////// Filter /////////////////////////////////
		_refineId: function (id) {
			if (id.substring(0, 9) === "__xmlview") {
				var idIndexOf = id.lastIndexOf("--") + 2;
				return id.substring(idIndexOf, id.length);
			} else {
				return id;
			}
		},

		_getModelFilter: function () {
			return this.getView().getModel("filterDashboard");
		},

		_getFragmentName: function (fragmentName) {
			return fragmentName + "Dialog";
		},

		_isRanger: function (key) {
			var format = /([*])/g;

			return format.test(key);
		},

		_countIncludeRanger: function (key) {
			return key.split("*").length - 1;
		},

		_countExcludeRanger: function (key) {
			return key.split("!").length - 1;
		},

		getObjFilters: function () {
			var oModel = this._getModelFilter(),
				obj = {};

			obj.LocationCenter = (oModel.getProperty("/LocationCenter") === undefined ? "" : oModel.getProperty("/LocationCenter"));
			obj.LocationInstallation = (oModel.getProperty("/LocationInstallation") === undefined ? "" : oModel.getProperty(
				"/LocationInstallation"));
			obj.WorkCenter = (oModel.getProperty("/WorkCenter") === undefined ? "" : oModel.getProperty("/WorkCenter"));
			obj.CenterWorkCenter = (oModel.getProperty("/CenterWorkCenter") === undefined ? "" : oModel.getProperty("/CenterWorkCenter"));
			obj.Review = (oModel.getProperty("/Review") === undefined ? "" : oModel.getProperty("/Review"));
			obj.CenterPlanningGroup = (oModel.getProperty("/CenterPlanningGroup") === undefined ? "" : oModel.getProperty(
				"/CenterPlanningGroup"));
			obj.PlanningGroup = (oModel.getProperty("/PlanningGroup") === undefined ? "" : oModel.getProperty("/PlanningGroup"));
			obj.AtivoCritico = (oModel.getProperty("/AtivoCritico") === undefined ? "" : oModel.getProperty("/AtivoCritico"));
			obj.RiscoCMA = (oModel.getProperty("/RiscoCMA") === undefined ? "" : oModel.getProperty("/RiscoCMA"));
			obj.DirExec = (oModel.getProperty("/DirExec") === undefined ? "" : oModel.getProperty("/DirExec"));
			obj.Dir = (oModel.getProperty("/Dir") === undefined ? "" : oModel.getProperty("/Dir"));
			obj.GerExec = (oModel.getProperty("/GerExec") === undefined ? "" : oModel.getProperty("/GerExec"));
			obj.GerArea = (oModel.getProperty("/GerArea") === undefined ? "" : oModel.getProperty("/GerArea"));
			obj.Superv = (oModel.getProperty("/Superv") === undefined ? "" : oModel.getProperty("/Superv"));
			obj.TipoOrdem = (oModel.getProperty("/TipoOrdem") === undefined ? "" : oModel.getProperty("/TipoOrdem"));
			
			//Início - Gabriel Aquino - C0621885 - 14/02/2024 - Card - Ordem de Manutenção - AGPR AGRP
			obj.QTDOrdem_AGPR = (oModel.getProperty("/QTDOrdem_AGPR") === undefined ? "" : oModel.getProperty("/QTDOrdem_AGPR"));
			obj.QTDOrdem_AGRP = (oModel.getProperty("/QTDOrdem_AGRP") === undefined ? "" : oModel.getProperty("/QTDOrdem_AGRP"));
			//Início - Gabriel Aquino - C0621885 - 04/03/2024 - Card - Ordem de Manutenção - AGEF AGMO
			obj.QTDOrdem_AGEF = (oModel.getProperty("/QTDOrdem_AGEF") === undefined ? "" : oModel.getProperty("/QTDOrdem_AGEF"));
			obj.QTDOrdem_AGMO = (oModel.getProperty("/QTDOrdem_AGMO") === undefined ? "" : oModel.getProperty("/QTDOrdem_AGMO"));
		    //Fim - Gabriel Aquino - C0621885 - 04/03/2024 - Card - Ordem de Manutenção - AGEF AGMO		
			//Fim - Gabriel Aquino - C0621885 - 14/02/2024 - Card - Ordem de Manutenção - AGPR AGRP
			
			//Início - Gabriel Aquino - C0621885 - 19/02/2024 - Card - Indicadores por prioridade do Ativo (A, B e C)
			obj.ABCIndicatorA = (oModel.getProperty("/ABCIndicatorA") === undefined ? "" : oModel.getProperty("/ABCIndicatorA"));
			obj.ABCIndicatorB = (oModel.getProperty("/ABCIndicatorB") === undefined ? "" : oModel.getProperty("/ABCIndicatorB"));
			obj.ABCIndicatorC = (oModel.getProperty("/ABCIndicatorC") === undefined ? "" : oModel.getProperty("/ABCIndicatorC"));
			//Início - Gabriel Aquino - C0621885 - 04/03/2024 - Sem Prioridade
			obj.ABCIndicatorRestante = (oModel.getProperty("/ABCIndicatorRestante") === undefined ? "" : oModel.getProperty("/ABCIndicatorRestante"));
			obj.ConclusionDate = (oModel.getProperty("/conclusionDateSelected") === undefined ? "" : oModel.getProperty("/conclusionDateSelected"));
			//Fim - Gabriel Aquino - C0621885 - 04/03/2024 - Sem Prioridade
			//Fim - Gabriel Aquino - C0621885 - 19/02/2024 - Card - Indicadores por prioridade do Ativo (A, B e C)
		
			if (obj.TipoOrdem.length > 0) {
				if (obj.TipoOrdem[0] === "") {
					obj.TipoOrdem = "";
				}
			}

			return obj;
		},

		getSelectedItemFromExpiredDateList: function (oEvent) {
			var index = oEvent.getSource().getBindingContextPath().split("/")[2]; //orderProgressObj/0 => 0

			if (index === "0") {
				this.navigationFromList("orderListWithoutDate");
			} else if (index === "1") {
				this.navigationFromList("orderListExpired");
			} else if (index === "2") {
				this.navigationFromList("orderListUntil");
			} else {
				this.navigationFromList("orderListAfter");
			}
		},

		getSelectedItemFromWithoutMaterialList: function (oEvent) {
			var index = oEvent.getSource().getBindingContextPath().split("/")[2]; //orderProgressObj/0 => 0

			if (index === "0") {
				this.navigationFromList("orderListEmergencial");
			} else if (index === "1") {
				this.navigationFromList("orderListVeryHigh");
			} else if (index === "2") {
				this.navigationFromList("orderListHigh");
			} else if (index === "3") {
				this.navigationFromList("orderListMedium");
			} else {
				this.navigationFromList("orderListLow");
			}
		},

		onFilterPlanningGroupHelpPress: function (oEvent, entity) {
			this.inputId = oEvent.getSource().getId();
			this.entity = entity;
			var centerPlanningGroup = "",
				oModel = this._getModelFilter(),
				oFilter = [];

			if (oModel.getProperty("/CenterPlanningGroup") !== undefined) {
				centerPlanningGroup = oModel.getProperty("/CenterPlanningGroup");
			}

			if (centerPlanningGroup.length > 0) {
				centerPlanningGroup.forEach(function (center) {
					if (!this._isRanger(center.text)) {
						oFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
					}
				}.bind(this));
			}

			this._dialogOpen("PlanningGroup", oEvent.getSource(), entity, oFilter);
		},

		/* Centro de trabalho / Work Center */
		onFilterWorkCenterHelpPress: function (oEvent, entity) {
			this.inputId = oEvent.getSource().getId();
			this.entity = entity;
			var centerWorkCenter = "",
				oModel = this._getModelFilter(),
				oFilter = [];

			if (oModel.getProperty("/CenterWorkCenter") !== undefined) {
				centerWorkCenter = oModel.getProperty("/CenterWorkCenter");
			}

			if (centerWorkCenter.length > 0) {
				centerWorkCenter.forEach(function (center) {
					if (!this._isRanger(center.text)) {
						oFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
					}
				}.bind(this));
			}

			this._dialogOpen("WorkCenter", oEvent.getSource(), entity, oFilter);
		},

		onFilterLocationInstallationHelpPress: function (oEvent, entity) {
			this.inputId = oEvent.getSource().getId();
			this.entity = entity;
			var locationCenter = "",
				oModel = this._getModelFilter(),
				oFilter = [];

			if (oModel.getProperty("/LocationCenter") !== undefined) {
				locationCenter = oModel.getProperty("/LocationCenter");
			}

			if (locationCenter.length > 0) {
				locationCenter.forEach(function (location) {
					if (!this._isRanger(location.text)) {
						oFilter.push(new Filter("CentroLocalizacao", FilterOperator.EQ, location.key));
					}
				}.bind(this));
			}

			this._dialogOpen("LocationInstallation", oEvent.getSource(), entity, oFilter);
		},

		/* Status de Usuário / User Status */
		onFilterUserStatusHelpPress: function (oEvent, entity) {
			this.inputId = oEvent.getSource().getId();
			this.entity = entity;
			var oFilter = [];

			this._dialogOpen("UserStatus", oEvent.getSource(), entity, oFilter);
			
		},

		onFilterHelpPress: function (oEvent, entity) {
			this.inputId = oEvent.getSource().getId();
			this.entity = entity;
			this._dialogOpen(this._refineId(this.inputId), oEvent.getSource(), entity);
		},

		_dialogOpen: function (fragmentName, input, entity, arrayFilter) {
			var dialogName = this._getFragmentName(fragmentName),
				oModelFilter = this._getModelFilter();

			oModelFilter.setProperty("/currentOpenDialog", dialogName);

			this[dialogName] = sap.ui.xmlfragment("Scheduling.OM-Cockpit-SchedulingDashboard.view.fragments_filter." + fragmentName, this);
			this.getView().addDependent(this[dialogName]);
			jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this[dialogName]);

			this._buildDialogTable(dialogName, entity, arrayFilter);

			this[dialogName].update();
			this.setTokens(input.getTokens(), entity, dialogName, fragmentName);
			this[dialogName].open();
		},

		setTokens: function (tokens, entity, dialogName, fragmentName) {
			var format = /([*!])/g,
				listTokens = [],
				oModelColumns = this.getView().getModel("oColModel"),
				columnList = oModelColumns.getProperty("/" + entity),
				filterModel = this._getModelFilter(),
				tokensModel = filterModel.getProperty("/tokens" + fragmentName);

			if (tokensModel && tokensModel.length > 0) {
				tokens = tokensModel;
			}

			tokens.forEach(function (token) {
				var tokenText = token.getProperty("text"),
					tokenKey = token.getProperty("key"),
					ValueHelpRangeOperation = library.valuehelpdialog.ValueHelpRangeOperation;

				if (this._isRanger(tokenText)) {
					var op,
						exclude = false;

					if (this._countIncludeRanger(tokenText) === 1) {
						op = ValueHelpRangeOperation.StartsWith;
					} else {
						op = ValueHelpRangeOperation.Contains;
					}

					if (this._countExcludeRanger(tokenText) === 1) {
						exclude = true;
					}

					var tokenRange = new Token({
						key: tokenKey,
						text: tokenText
					}).data("range", {
						"exclude": exclude,
						"operation": op,
						"keyField": columnList[0].template,
						"value1": tokenText.replace(/([*!()])/g, ""),
						"value2": ""
					});

					listTokens.push(tokenRange);
				} else {
					listTokens.push(token);
				}
			}.bind(this));

			this[dialogName].setTokens(listTokens);
		},

		_buildDialogTable: function (dialogName, entity, arrayFilter) {
			var oModel = this.getView().getModel("oModelCockpitOM_BWHANA"),
				oModelColumns = this.getView().getModel("oColModel"),
				colsModel = new JSONModel(),
				oModelTranslate = oModelColumns;
			var columnEntity = oModelColumns.getProperty("/" + entity);
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			for (var i = 0; i < columnEntity.length; i++) {
				if (columnEntity[i].label) {
					columnEntity[i].label = i18nModel.getText(columnEntity[i].label);
				}
			}
			oModelTranslate.setProperty("/cols", columnEntity);

			this[dialogName].getTableAsync().then(function (oTable) {
				oTable.setEnableSelectAll(false);
				var columnList = oModelColumns.getProperty("/" + entity);

				oTable.setModel(oModel);

				this[dialogName].setIncludeRangeOperations([sap.ui.comp.valuehelpdialog.ValueHelpRangeOperation.StartsWith, sap.ui.comp.valuehelpdialog
					.ValueHelpRangeOperation.Contains
				]);

				this[dialogName].setExcludeRangeOperations([sap.ui.comp.valuehelpdialog.ValueHelpRangeOperation.StartsWith, sap.ui.comp.valuehelpdialog
					.ValueHelpRangeOperation.Contains
				]);

				this[dialogName].setRangeKeyFields([{
					label: columnList[0].label,
					key: columnList[0].template
				}]);

				colsModel.setProperty("/cols", oModelTranslate.getProperty("/" + entity));

				oTable.setModel(colsModel, "columns");
			}.bind(this));
		},

		_refreshDialogTable: function (dialogName, arrayFilter) {
			this[dialogName].getTableAsync().then(function (oTable) {
				var aFilters = oTable.getBinding().aFilters;

				if ((aFilters !== "" && aFilters !== undefined) && (arrayFilter !== "" && arrayFilter !== undefined)) {
					if (aFilters.length > 0 || arrayFilter.length > 0) {
						if (JSON.stringify(aFilters) !== JSON.stringify(arrayFilter)) {
							oTable.setBusy(true);
							var oBinding = oTable.getBinding("rows");
							oBinding.filter(arrayFilter);

							this._getModelFilter().setProperty("/currentFilter" + dialogName, arrayFilter);

							oTable.getBinding("rows").attachDataReceived(function () {
								oTable.setBusy(false);
							}.bind(this));
						}
					}
				}
			}.bind(this));
		},

		onFilterBarSearch: function (oEvent) {
			var filterModel = this._getModelFilter();
			var dialog = filterModel.getProperty("/currentOpenDialog");
			var filters = oEvent.getParameters().selectionSet;
			var arrayFilter = [];
			var serviceLanguage = this.getLanguageServices();
			var centerWorkCenter = filterModel.getProperty("/CenterWorkCenter");
			var centerPlanningGroup = filterModel.getProperty("/CenterPlanningGroup");
			var locationCenter = filterModel.getProperty("/LocationCenter");
			var context = this;

			if (dialog === "WorkCenterDialog") {
				if (centerWorkCenter.length > 0) {
					arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
					centerWorkCenter.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
			}

			if (dialog === "PlanningGroupDialog") {
				if (centerPlanningGroup.length > 0) {
					centerPlanningGroup.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
			}

			if (dialog === "ReviewDialog") {
				if (centerPlanningGroup.length > 0) {
					centerPlanningGroup.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
			}

			if (dialog === "UserStatusDialog" || dialog === "UserStatusChartDialog" || dialog === "UserStatusListDialog") {
				arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
				arrayFilter.push(new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"));
			}

			if (dialog === "LocationInstallationDialog") {
				if (locationCenter.length > 0) {
					locationCenter.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("CentroLocalizacao", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
			}
			filters.forEach(function (filter) {
				if (filter.getValue() !== "") {
					var filterSplit = filter.getValue().toLowerCase().split(";");

					if (filterSplit.length === 1) {
						arrayFilter.push(new Filter(filter.getName(), FilterOperator.Contains, filterSplit));
					} else {
						for (var i = 0; i < filterSplit.length; i++) {
							arrayFilter.push(new Filter(filter.getName(), FilterOperator.Contains, filterSplit[i]));
						}
					}

				}

			});

			this._searchDialogTable(dialog, arrayFilter);
		},

		_searchDialogTable: function (dialogName, arrayFilter) {
			this[dialogName].getTableAsync().then(function (oTable) {
				if (oTable.bindRows) {
					oTable.bindAggregation("rows", "/" + this.entity);
				}
				var oBinding = oTable.getBinding("rows"),
					filterModel = this._getModelFilter();
				var currentFilter = filterModel.getProperty("/currentFilter" + dialogName) === undefined ? [] : filterModel.getProperty(
						"/currentFilter" + dialogName),
					filters = arrayFilter.concat(currentFilter);

				oTable.setBusy(true);

				oBinding.filter(filters);

				oTable.getBinding("rows").attachDataReceived(function () {
					oTable.setBusy(false);
				}.bind(this));
			}.bind(this));
		},

		onDialogOkPress: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("tokens"),
				oSelectedItemSubKeys = oEvent.getSource().getKeys() === undefined ? "" : oEvent.getSource().getKeys()[0].split(";"),
				oModel = this.getView().getModel(),
				filterModel = this._getModelFilter(),
				dialog = filterModel.getProperty("/currentOpenDialog"),
				property = this._refineId(this.inputId);

			if (oSelectedItem) {
				filterModel.setProperty("/" + property, []);

				var arrayValues = [],
					itemSubKey = [],
					auxItemSubKey = [];

				oSelectedItem.forEach(function (item) {
					if (item.getCustomData()[0]) {
						if (oSelectedItemSubKeys.length > 1) {
							auxItemSubKey = [];

							oSelectedItemSubKeys.forEach(function (selectedItemSubKey) {
								auxItemSubKey.push(item.getCustomData()[0].getValue()[selectedItemSubKey] === undefined ? "" : item.getCustomData()[0].getValue()[
									selectedItemSubKey]);
							});

							itemSubKey = auxItemSubKey;
						} else if (oSelectedItemSubKeys.length === 1) {
							itemSubKey = item.getCustomData()[0].getValue()[oSelectedItemSubKeys] === undefined ? "" : item.getCustomData()[0].getValue()[
								oSelectedItemSubKeys];
						}
					}

					arrayValues.push({
						text: item.getText(),
						key: item.getKey(),
						subKey: itemSubKey
					});
				}.bind(this));

				filterModel.setProperty("/" + property, arrayValues);

				filterModel.setProperty("/tokens" + property, oSelectedItem);

				if (this.filterChanged) {
					if ((property === "CenterPlanningGroup") && (arrayValues.length === 0)) {
						this.clearFilter();
					} else {
						this.filterChanged(property, arrayValues);
					}

				}
			}

			this[dialog].close();
			this.fetchingVariants();
		},

		onDialogCancelPress: function () {
			var filterModel = this._getModelFilter();
			var dialog = filterModel.getProperty("/currentOpenDialog");
			this[dialog].close();
		},

		filterChanged: function (property, arrayValues) {
			var filterModel = this._getModelFilter();
			var oFieldMapModel = this.getView().getModel("oFieldMapModel");
			var fields = oFieldMapModel.getProperty("/" + property);
			var subFilter;
			var context = this;
			var dialogName;
			if (fields) {
				fields.forEach(function (field) {
					dialogName = context._getFragmentName(field.property);
					var arraySubFilter = [];
					subFilter = filterModel.getProperty("/" + field.property);
					if (subFilter) {
						subFilter.forEach(function (itemSubFilter) {
							var isExistFilter;
							arrayValues.find(function (itemFilterParent) {
								var filterSubKey;
								if (dialogName === "WorkCenterDialog") {
									filterSubKey = itemSubFilter.subKey[1];
								} else {
									filterSubKey = itemSubFilter.subKey;
								}

								if (filterSubKey === itemFilterParent.key) {
									arraySubFilter.push(itemSubFilter);
								} else if ((!filterSubKey) && (context._isRanger(itemSubFilter.text))) { // Valida se é um range, se for mantém
									arraySubFilter.find(function (itemFilterRange) {
										if (itemFilterRange.text === itemSubFilter.text) {
											isExistFilter = true;
										}
									});
									if (!isExistFilter) {
										arraySubFilter.push(itemSubFilter);
									}

								}
							});
						});
					}
					filterModel.setProperty("/" + field.property, arraySubFilter);
					context.updateTokens(arraySubFilter, field.entity, dialogName, field.property);
				});
			}
		},

		_getKeyFromFilter: function (arrayFilter) {
			if (arrayFilter.length > 0) {
				return arrayFilter.map(function (filter) {
					return filter.key;
				});
			}
		},

		onPressClearFilterBar: function () {
			this.clearFilter();
		},

		clearFilter: function () {
			var obj = this.getObjFilters(),
				filterModel = this._getModelFilter();

			Object.getOwnPropertyNames(obj).forEach(function (prop) {
				obj[prop] = "";
			});

			filterModel.setData(obj);
			this._setDataOnSpecialFilters(obj);
		},

		///////////////////////////////// Variant Management /////////////////////////////////
		fetchingVariants: function () {
			var oVariantMgmtControl = this.getView().byId("variantManagement");

			// get Variants from personalization set and set the model of variants list to variant managment control
			this.getAllVariants(function (aVariants) {
				this.checkVariantOverwrite(oVariantMgmtControl);
			}.bind(this));
		},

		fetchingVariantsDefault: function () {
			var oVariantMgmtControl = this.getView().byId("variantManagement"),
				oVariantModel = new JSONModel();

			this.getAllVariants(function (aVariants) {
				oVariantModel.setProperty("/VariantsSchedulingDashboard", aVariants);
				oVariantMgmtControl.setModel(oVariantModel);

				if (aVariants.length > 0) {
					aVariants.forEach(function (variant) {
						if (variant.hasOwnProperty("Current")) {
							this.getView().byId("variantManagement").setInitialSelectionKey(variant.VariantKey);
							this.getView().byId("variantManagement").fireSelect({
								"key": variant.VariantKey
							});
						}
					}.bind(this));
				}
			}.bind(this));
		},

		getAllVariants: function (fnCallBack) {
			var oPersonalizationVariantSet = {},
				aExistingVariants = [],
				aVariantKeysAndNames = [];

			this._oPersonalizationService = sap.ushell.Container.getService("Personalization");
			this._oPersonalizationContainer = this._oPersonalizationService.getPersonalizationContainer("MyVariantContainer");
			this._oPersonalizationContainer.fail(function () {
				fnCallBack(aExistingVariants);
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				if (!(oPersonalizationContainer.containsVariantSet("SchedulingDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("SchedulingDashboardVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("SchedulingDashboardVariants");
				aVariantKeysAndNames = oPersonalizationVariantSet.getVariantNamesAndKeys();
				for (var key in aVariantKeysAndNames) {
					if (aVariantKeysAndNames.hasOwnProperty(key)) {
						var oVariantItemObject = {};
						oVariantItemObject.VariantKey = aVariantKeysAndNames[key];
						oVariantItemObject.VariantName = key;

						if (oVariantItemObject.VariantKey === oPersonalizationVariantSet.getCurrentVariantKey()) {
							oVariantItemObject.Current = true;
						}

						aExistingVariants.push(oVariantItemObject);
					}
				}

				fnCallBack(aExistingVariants);
			}.bind(this));
		},

		onSaveAsVariant: function (oEvent) {
			var parameters = oEvent.getParameters();

			var oSelectedFilterData = this.getObjFilters();
			this.saveVariant(parameters.name, oSelectedFilterData, function () {}.bind(this));
		},

		saveVariant: function (sVariantName, oFilterData, fnCallBack) {
			this._oPersonalizationContainer.fail(function () {
				fnCallBack(false);
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				var oPersonalizationVariantSet = {},
					oVariant = {},
					sVariantKey = "";
				if (!(oPersonalizationContainer.containsVariantSet("SchedulingDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("SchedulingDashboardVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("SchedulingDashboardVariants");
				sVariantKey = oPersonalizationVariantSet.getVariantKeyByName(sVariantName);
				if (sVariantKey) {
					oVariant = oPersonalizationVariantSet.getVariant(sVariantKey);
				} else {
					oVariant = oPersonalizationVariantSet.addVariant(sVariantName);
					this.getView().getModel().setProperty("/ActualVariantSelected", oVariant._oVariantKey);
					this.getView().byId("variantManagement").oSelectedItem.setKey(oVariant._oVariantKey);
				}
				if (oFilterData) {
					oVariant.setItemValue("Filter", JSON.stringify(oFilterData));
				}
				oPersonalizationContainer.save().fail(function () {
					fnCallBack(false);
				}).done(function () {
					fnCallBack(true);
				}.bind(this));
			}.bind(this));

			this.fetchingVariants();
		},

		onManageVariant: function (oEvent) {
			var parameters = oEvent.getParameters(),
				aDeletedVariants = parameters.deleted,
				aRenamedVariants = parameters.renamed,
				aDefaultVariants = parameters.def;

			if (aDeletedVariants.length > 0) {
				this.deleteVariants(aDeletedVariants, function (bDeleted) {});
			}
			if (aRenamedVariants.length > 0) {
				this.renameVariants(aRenamedVariants, function (bRenamed) {});
			}
			if (aDefaultVariants) {
				this.setDefaultVariants(aDefaultVariants, function (bDefault) {});
			}
		},

		setDefaultVariants: function (aVariant, fnCallback) {
			var oPersonalizationVariantSet = {},
				variant = aVariant;
			this._oPersonalizationContainer.fail(function () {

				MessageToast.show((this.getView().getModel("i18n").getResourceBundle().getText("msgNaoPoss")));

			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {

				if (!(oPersonalizationContainer.containsVariantSet("SchedulingDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("SchedulingDashboardVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("SchedulingDashboardVariants");

				if (variant !== "*standard*") {
					oPersonalizationVariantSet.setCurrentVariantKey(variant);
				} else {
					oPersonalizationVariantSet.setCurrentVariantKey(null);
				}

				oPersonalizationContainer.save().fail(function () {
					MessageToast.show((this.getView().getModel("i18n").getResourceBundle().getText("msgNaoPoss")));
					fnCallback(false);
				}).done(function () {
					fnCallback(true);
				}.bind(this));
			}.bind(this));
		},

		renameVariants: function (aVariant, fnCallback) {
			var oPersonalizationVariantSet = {};
			this._oPersonalizationContainer.fail(function () {

				MessageToast.show((this.getView().getModel("i18n").getResourceBundle().getText("msgNaoPoss")));

			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {

				if (!(oPersonalizationContainer.containsVariantSet("SchedulingDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("SchedulingDashboardVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("SchedulingDashboardVariants");

				var variant;
				aVariant.forEach(function (avariant) {
					if (avariant.name) {
						variant = oPersonalizationVariantSet.getVariant(avariant.key);
						variant._oVariantName = avariant.name;
					}
				});

				oPersonalizationContainer.save().fail(function () {

					MessageToast.show((this.getView().getModel("i18n").getResourceBundle().getText("msgNaoPoss")));

					fnCallback(false);
				}).done(function () {
					fnCallback(true);
				}.bind(this));
			}.bind(this));
		},

		deleteVariants: function (aVariantKeys, fnCallback) {
			var oPersonalizationVariantSet = {};
			this._oPersonalizationContainer.fail(function () {

				MessageToast.show((this.getView().getModel("i18n").getResourceBundle().getText("msgNaoPoss")));

			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {

				if (!(oPersonalizationContainer.containsVariantSet("SchedulingDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("SchedulingDashboardVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("SchedulingDashboardVariants");

				for (var iCount = 0; iCount < aVariantKeys.length; iCount++) {
					if (aVariantKeys[iCount]) {
						oPersonalizationVariantSet.delVariant(aVariantKeys[iCount]);
					}
				}
				oPersonalizationContainer.save().fail(function () {

					MessageToast.show((this.getView().getModel("i18n").getResourceBundle().getText("msgNaoPoss")));

					fnCallback(false);
				}).done(function () {
					fnCallback(true);
				}.bind(this));
			}.bind(this));
		},

		checkVariantOverwrite: function (oVariantMgmtControl) {
			var variantKey = this.getView().getModel().getProperty("/ActualVariantSelected");

			if (variantKey) {
				var objFilter = this.getObjFilters();

				this.getVariantFromKey(variantKey, function (oSelectedVariant) {

					if (oSelectedVariant) {
						if (JSON.stringify(objFilter) !== oSelectedVariant._oItemMap.entries.Filter) {
							oVariantMgmtControl.currentVariantSetModified(true);
						}
					}
				}.bind(this));
			}
		},

		onSelectVariant: function (oEvent) {
			var parameters = oEvent.getParameters(),
				sSelectedVariantKey = parameters.key,
				filterModel = this._getModelFilter();

			if (sSelectedVariantKey) {
				this.getVariantFromKey(sSelectedVariantKey, function (oSelectedVariant) {
					//logic with the data in variant --oSelectedVariant
					if (oSelectedVariant) {
						this.getView().getModel().setProperty("/ActualVariantSelected", sSelectedVariantKey);

						var objFilter = JSON.parse(oSelectedVariant._oItemMap.entries.Filter);
						// Caro desenvolvedor, os dois "setData" são aritificios técnicos utilizados para solucionar o seguinte problema:
						// Na tela, existem campos bloqueados que são desbloqueados por outros. Por isso, o primeiro setData desbloqueia os campos e o segundo setData
						// realmente 'seta' os valores nos cambos que estavam bloqueados.
						filterModel.setData(objFilter);
						filterModel.setData(objFilter);

						this.setDefaultUserStatus();
						this._setDataOnSpecialFilters(objFilter);
						//
						//this.setDefaultABCIndicator();
						//

					} else {
						this.clearFilter();
					}

				}.bind(this));
			}
		},

		getVariantFromKey: function (sVariantKey, fnCallback) {
			this._oPersonalizationContainer.fail(function () {
				if (fnCallback) {
					fnCallback("");
				}
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				var oPersonalizationVariantSet = {};

				if (!(oPersonalizationContainer.containsVariantSet("SchedulingDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("SchedulingDashboardVariants");
				}

				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("SchedulingDashboardVariants");
				fnCallback(oPersonalizationVariantSet.getVariant(sVariantKey));
			});
		},

		getLanguageServices: function () {
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			if (i18nModel.sLocale) {
				if (i18nModel.sLocale.substring(0, 2) === "pt") {
					return "P";
				} else {
					return "E";
				}
			}
		},
		updateTokens: function (tokens, entity, dialogName, fragmentName) {

			var listTokens = [],
				oModelColumns = this.getView().getModel("oColModel"),
				columnList = oModelColumns.getProperty("/" + entity),
				filterModel = this._getModelFilter(),
				tokensModel = filterModel.getProperty("/tokens" + fragmentName);

			if (tokensModel && tokensModel.length > 0) {

				this[dialogName] = sap.ui.xmlfragment("Scheduling.OM-Cockpit-SchedulingDashboard.view.fragments_filter." + fragmentName, this);

				tokensModel.forEach(function (token) {
					var tokenText = token.getProperty("text"),
						tokenKey = token.getProperty("key"),
						deleteKey = true,
						tokenFind,
						ValueHelpRangeOperation = library.valuehelpdialog.ValueHelpRangeOperation;

					tokens.find(function (token) {
						if ((!tokenFind) && (token.key === tokenKey)) {
							deleteKey = false;
							tokenFind = true;
						}
					});

					if (deleteKey) {
						return;
					}
					if (this._isRanger(tokenText)) {
						var op,
							exclude = false;

						if (this._countIncludeRanger(tokenText) === 1) {
							op = ValueHelpRangeOperation.StartsWith;
						} else {
							op = ValueHelpRangeOperation.Contains;
						}

						if (this._countExcludeRanger(tokenText) === 1) {
							exclude = true;
						}

						var tokenRange = new Token({
							key: tokenKey,
							text: tokenText
						}).data("range", {
							"exclude": exclude,
							"operation": op,
							"keyField": columnList[0].template,
							"value1": tokenText.replace(/([*!()])/g, ""),
							"value2": ""
						});

						listTokens.push(tokenRange);
					} else {
						listTokens.push(token);
					}
				}.bind(this));

				this[dialogName].setTokens(listTokens);
				filterModel.setProperty("/tokens" + fragmentName, listTokens);
			}
		},
		initTipoOrdemModel: function () {
			var oModel = this.getOwnerComponent().getModel("oModelCockpitOM_BWHANA");
			var context = this;
			var oFilter = [];
			var jModelTipoOrdem = new JSONModel();
			var serviceLanguage = this.getLanguageServices();
			oFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));

			oModel.read("/FiltroTipoOrdemSet", {
				filters: oFilter,
				success: function (oData, response) {
					if (oData) {
						var filters = {};
						filters.TipoOrdem = oData.results;
						jModelTipoOrdem.setData(filters);
						context.getView().setModel(jModelTipoOrdem, "FiltroTipoOrdemModel");
					}
				},
				error: function (oData, response) {
					if (oData) {}
				}
			});
		},
		setDefaultUserStatus: function () {
			var oModel = this._getModelFilter(),
				token1 = {
					text: this.getView().getModel("i18n").getResourceBundle().getText("keyAGPR"),
					key: this.getView().getModel("i18n").getResourceBundle().getText("keyAGPR"),
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("keyAGPR"),
					editable: false
				},

				token2 = {
					text: this.getView().getModel("i18n").getResourceBundle().getText("keyAGRP"),
					key: this.getView().getModel("i18n").getResourceBundle().getText("keyAGRP"),
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("keyAGRP"),
					editable: false
				},
				//Início - Gabriel Aquino - C0621885 - 05/03/2024 - Incluindo novos Status padrão
				token3 = {
					text: this.getView().getModel("i18n").getResourceBundle().getText("keyAGEF"),
					key: this.getView().getModel("i18n").getResourceBundle().getText("keyAGEF"),
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("keyAGEF"),
					editable: false
				},
				token4 = {
					text: this.getView().getModel("i18n").getResourceBundle().getText("keyAGMO"),
					key: this.getView().getModel("i18n").getResourceBundle().getText("keyAGMO"),
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("keyAGMO"),
					editable: false
				}
			oModel.setProperty("/UserStatus", [token1, token2, token3, token4]);
			oModel.setProperty("/UserStatusList", [token1, token2, token3, token4]);
			oModel.setProperty("/UserStatusChart", [token1, token2, token3, token4]);
			//
			oModel.setProperty("/UserStatusListTop20HH", [token1, token2, token3, token4]);
			//
				//Fim - Gabriel Aquino - C0621885 - 05/03/2024 - Incluindo novos Status padrão
		},
		onConclusionDateChangeVariantManagement: function (list) {
			var filterModel = this._getModelFilter();

			filterModel.setProperty("/conclusionDateSelected", list);

			if (list.length > 0) {
				var date1 = list[0].split("/");
				filterModel.setProperty("/dateValueDataConclusao", new Date(date1[2], (date1[1] - 1), date1[0]));

				if (list.length > 1) {
					var date2 = list[1].split("/");
					filterModel.setProperty("/secondDateValueDataConclusao", new Date(date2[2], (date2[1] - 1), date2[0]));
				}
			} else {
				filterModel.setProperty("/dateValueDataConclusao", null);
				filterModel.setProperty("/secondDateValueDataConclusao", null);
			}
		},
		onChangeConclusionDate: function (date) {
			var arrayDate = date.getParameters().value.replace(/\s+/g, '').split("-");
			var filterModel = this._getModelFilter();

			filterModel.setProperty("/conclusionDateSelected", arrayDate);

			this.fetchingVariants();
		},
		_setDataOnSpecialFilters: function (objFilter) {
			var oModelFilter = this._getModelFilter();
			
			if (objFilter.ConclusionDate.length > 0) {
				var list = [];

				objFilter.ConclusionDate.forEach(function (status) {
					list.push(status);
				});

				this.onConclusionDateChangeVariantManagement(list);
			} else if (objFilter.ConclusionDate.length === 0) {
				this.onConclusionDateChangeVariantManagement("");
			}
		},
		dateFormatter: function (listDate) {
			var context = this;
			return listDate.map(function (date) {
				if (context.getLanguageServices() === 'P') {
					return date.substring(6, 10) + date.substring(3, 5) + date.substring(0, 2);
				} else {
					return date.substring(6, 10) + date.substring(0, 2) + date.substring(3, 5);
				}
			});
		}
	
	});
});