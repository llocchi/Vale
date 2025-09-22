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

	return Controller.extend("PlannerDashboard.OM-Cockpit-PlannerDashboard.controller.Base", {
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
		// Início - Ricardo Ferreira (C0622403) - 14/07/2022 - Tratamento na inclusão do campo TipoNota
		// Início - Marcell Abreu (C0615452) - 09/07/2020 - Tratamento na requisição de contadores dos cards
		//getFiltersReplacingCenterPlanningGroup: function (center) {
		getFiltersReplacingCenterPlanningGroup: function (center, boolSystemStatus, boolTipoOrdem, boolTipoNota) {
			// Fim - Marcell Abreu (C0615452) - 09/07/2020 - Tratamento na requisição de contadores dos cards			
			var _ = undefined;
			var oDataFilters = this.getFilters(boolSystemStatus, _, boolTipoOrdem, boolTipoNota),
				filters = oDataFilters[0].aFilters,
				aux = [],
				oDataFiltersAUX = [];
			// Fim - Ricardo Ferreira (C0622403) - 14/07/2022 - Tratamento na inclusão do campo TipoNota

			filters.forEach(function (item) {
				//Inicio - Ricardo Ferreira - (C0622403) - 20.07.2022 - Ajuste na Busca por Ordens para o status Liberado Rejeitado
				var ItembAnd = item.bAnd;
				//Fim - Ricardo Ferreira - (C0622403) - 20.07.2022 - Ajuste na Busca por Ordens para o status Liberado Rejeitado
				item.aFilters.forEach(function (itemFilter) {
					var ret = true;

					if (itemFilter.aFilters) {
						itemFilter.aFilters.forEach(function (subFilter) {
							// Início - Raphael Barros (C0615451) - 02/07/2020	
							//if (subFilter.sPath === "Centro" && subFilter.oValue1[0] !== center) { // Não remove os grupos de planejamento do centro selecionado
							if (subFilter.sPath === "Centro" && subFilter.oValue1 !== center) { // Não remove os grupos de planejamento do centro selecionado
								// FIm - Raphael Barros (C0615451) - 02/07/2020	
								ret = false;
								// Início - Raphael Barros (C0615451) - 02/07/2020	
								//} else if (subFilter.sPath !== "Centro" ||  (subFilter.sPath === "Centro" && subFilter.oValue1[0] === center)) {
							} else if (subFilter.sPath !== "Centro" || (subFilter.sPath === "Centro" && subFilter.oValue1 === center)) {
								// Fim - Raphael Barros (C0615451) - 02/07/2020	
								ret = true;
								aux = itemFilter;
							}
						});
					} else {
						// Início - Raphael Barros (C0615451) - 02/07/2020
						//ret = itemFilter.sPath !== "Centro" || (itemFilter.sPath === "Centro" && itemFilter.oValue1[0] === center);
						ret = itemFilter.sPath !== "Centro" || (itemFilter.sPath === "Centro" && itemFilter.oValue1 === center);
						// Fim - Raphael Barros (C0615451) - 02/07/2020
						aux = itemFilter;
					}
					if (ret) {
						//Inicio - Ricardo Ferreira - (C0622403) - 20.07.2022 - Ajuste na Busca por Ordens para o status Liberado Rejeitado
						if (ItembAnd) {
							aux = new Filter({
								filters: [aux],
								and: true
							});
						}
						//Fim - Ricardo Ferreira - (C0622403) - 20.07.2022 - Ajuste na Busca por Ordens para o status Liberado Rejeitado
						oDataFiltersAUX.push(aux);
					}
				});
			});

			filters = oDataFiltersAUX;

			return filters;
		},
		// Início - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem Task 356538
		// getFilters: function (boolSystemStatus, navigationTo, boolTipoOrdem) {
		// Início - Gabriel Aquino (C0621885) - 03/11/2021 - Inclusão do campo Tipo da Nota.
		getFilters: function (boolSystemStatus, navigationTo, boolTipoOrdem, boolTipoNota) {
			// Fim - Gabriel Aquino (C0621885) - 03/11/2021 - Inclusão do campo Tipo da Nota.
			//getFilters: function (boolSystemStatus, navigationTo) {
			// Fim - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem Task 356538
			var objFilter = this.getObjFilters(),
				oFilter = [],
				arrayFilterObj = [],
				arrayFilterObjReview = [];

			// Início - Marcell Abreu (C0615452) - 23/07/2020 - Inclusão do campo Ativo Crítico (Task 87828)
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
			// Fim - Marcell Abreu (C0615452) - 23/07/2020 - Inclusão do campo Ativo Crítico (Task 87828)

			// Início - Marcell Abreu (C0615452) - 21/07/2020 - Ajuste parâmetros de pesquisa (Task 86288)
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
								// Inicio - Ricardo Ferreira (C0622403) - 16/08/2021 - Busca do local de instalação 
								if (LocationInstallationElement.subKey[1] === center.key) {
									// Fim - Ricardo Ferreira (C0622403) - 16/08/2021 - Busca do local de instalação 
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
				// Início - Ricardo Ferreira - (C0622403) - 07/07/2021 - Mudança de filtro para OR
				var orList = [],
					aTemp = [];
				// Fim - Ricardo Ferreira - (C0622403) - 07/07/2021 - Mudança de filtro para OR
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
						// Início - Ricardo Ferreira - (C0622403) - 07/07/2021 - Mudança de filtro para OR
						if (found) {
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
						} else {
							createFilter(center.key);
						}
						// Fim - Ricardo Ferreira - (C0622403) - 07/07/2021 - Mudança de filtro para OR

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
			//Fim - Marcell Abreu (C0615452) - 21/07/2020 - Ajuste parâmetros de pesquisa (Task 86288)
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

			// Início - Ricardo Ferreira - (C0622403) - 22/03/2022 - Tratamento da volta de navegação
			// Início - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem Task 356538
			if (boolTipoOrdem !== false && objFilter.TipoOrdem.length > 0) { //TipoOrdem
				//objFilter.TipoOrdem = this.getKeyFromObjFilters(objFilter.TipoOrdem);
				if (objFilter.TipoOrdem[0] !== "") {
					arrayFilterObj = this.createArrayObjFilters(objFilter.TipoOrdem, "TipoOrdem");
					oFilter.push(new Filter(arrayFilterObj, false));
					arrayFilterObj = [];
				}
			}
			// Fim - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem Task 356538

			// Início - Gabriel Aquino - (C0621885) - 03/11/2021 - Inclusão do campo Tipo da Nota.
			if (boolTipoNota !== false && objFilter.TipoNota.length > 0) { //TipoNota
				if (objFilter.TipoNota[0] !== "") {
					arrayFilterObj = this.createArrayObjFilters(objFilter.TipoNota, "TipoNota");
					oFilter.push(new Filter(arrayFilterObj, false));
					arrayFilterObj = [];
				}
			}
			// Fim - Gabriel Aquino - (C0621885) - 03/11/2021 - Inclusão do campo Tipo da Nota.

			// Fim - Ricardo Ferreira - (C0622403) - 22/03/2022 - Tratamento da volta de navegação

			if (!boolSystemStatus) { // Adiciona automaticamente o filtro ABER e LIB para todos que não enviarem o booleano.
				// Início - Raphael Barros (C0615451) - 05.02.2021 -  Passagem de status de sistema default na navegação
				var systemStatus;
				
				// 07/07/2025
				if (navigationTo === "NoteList") {
				//if (navigationTo === "notemaintenancev2") {
				// 07/07/2025
					systemStatus = [this.getView().getModel("i18n").getResourceBundle().getText("keyMSPN"), this.getView().getModel("i18n").getResourceBundle()
						.getText("keyMSPR"), this.getView().getModel("i18n").getResourceBundle().getText("keyMSDI")
					];
				} else {
					systemStatus = [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"), this.getView().getModel("i18n").getResourceBundle()
						.getText("keyLIB")
					];
				}
				//var systemStatus = ["ABER", "LIB"];
				// Fim - Raphael Barros (C0615451) - 05.02.2021 -  Passagem de status de sistema default na navegação

				arrayFilterObj = this.createArrayObjFilters(systemStatus, "TxtStatusSistema", true);
				oFilter.push(new Filter(arrayFilterObj, false));
				//Inicio - Ricardo Ferreira - (C0622403) - 01.10.2021 - Ajuste na Busca por Ordens para o status Liberado Rejeitado
				
				// 07/07/2025
				if (navigationTo !== "NoteList") {
				//if (navigationTo !== "notemaintenancev2") {
				// 07/07/2025
				
					//Inclusão do filtro para o status Rejeitado Liberado de modo que não considere o mesmo nas buscas
					//Inicio - Ricardo Ferreira - (C0622403) - 20.07.2022 - Ajuste na Busca por Ordens para o status Liberado Rejeitado
					//arrayFilterObj.push(new Filter("TxtStatusSistema", FilterOperator.NotContains, this.getView().getModel("i18n").getResourceBundle().getText(
					//	"keyLBRJ")));
					var statusLBRJ = [];
					statusLBRJ = statusLBRJ.concat(new Filter("TxtStatusSistema", FilterOperator.NotContains, this.getView().getModel("i18n").getResourceBundle()
						.getText("keyLBRJ")));
					var andStatusLBRJ = new Filter({
						filters: statusLBRJ,
						and: true
					});
					oFilter.push(new Filter(andStatusLBRJ, false));
					//Fim - Ricardo Ferreira - (C0622403) - 20.07.2022 - Ajuste na Busca por Ordens para o status Liberado Rejeitado
				}
				//Fim - Ricardo Ferreira - (C0622403) - 01.10.2021 - Ajuste na Busca por Ordens para o status Liberado Rejeitado
				arrayFilterObj = [];
			} else { // Adiciona automaticamente o filtro ABER e LIB e removendo as notas que possuam o status de sistema ASEN para todos que enviarem o booleano.

				// Início - Marcell Abreu (C0615452) - 09/07/2020 - Tratamento na requisição de contadores dos cards
				/*	var systemStatus = ["MSPN", "MSPR"];

					arrayFilterObj = this.createArrayObjFilters(systemStatus, "TxtStatusSistema", true);
					arrayFilterObj.push(new Filter("TxtStatusSistema", FilterOperator.NotContains, "MSEN"));
					oFilter.push(new Filter(arrayFilterObj, false));
					arrayFilterObj = [];*/
				// Fim - Marcell Abreu (C0615452) - 09/07/2020 - Tratamento na requisição de contadores dos cards

			}

			var oDataFilter = new Array(new Filter({
				filters: oFilter,
				and: true
			}));

			return oDataFilter;
		},

		//Retorna o objeto contendo as chaves/sub-chaves de todos os campos do filtro
		//Inicio - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
		getObjWithKeys: function (bTipoOrdem, bTipoNota) {
			//Fim - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
			//Ricardo Ferreira - (C0622403) - 04/08/2021 - Inclusão do campo Tipo Ordem Task 356538
			var objFilter = this.getObjFilters();

			//Extraction of keys/sub-keys of each field
			// Início - Ricardo Ferreira - (C0622403) - 07/07/2021 - Adicionando chave subkey para getKeyFromFilter.
			var CenterPlanningGroup = this.getKeysFromFilter(objFilter.CenterPlanningGroup, false);
			var PlanningGroup = this.getKeysFromFilter(objFilter.PlanningGroup, false);
			var LocationCenter = this.getKeysFromFilter(objFilter.LocationCenter, false);
			var LocationInstallation = this.getKeysFromFilter(objFilter.LocationInstallation, true);
			var CenterWorkCenter = this.getKeysFromFilter(objFilter.CenterWorkCenter, false);
			var WorkCenter = this.getKeysFromFilter(objFilter.WorkCenter, true);
			var Review = this.getKeysFromFilter(objFilter.Review, false);

			// var CenterPlanningGroup = this.getKeysFromFilter(objFilter.CenterPlanningGroup);
			// var PlanningGroup = this.getKeysFromFilter(objFilter.PlanningGroup);
			// var LocationCenter = this.getKeysFromFilter(objFilter.LocationCenter);
			// var LocationInstallation = this.getKeysFromFilter(objFilter.LocationInstallation);
			// var CenterWorkCenter = this.getKeysFromFilter(objFilter.CenterWorkCenter);
			// var WorkCenter = this.getKeysFromFilter(objFilter.WorkCenter);
			// var Review = this.getKeysFromFilter(objFilter.Review);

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

			// if (WorkCenter.length > 0) {
			// 	WorkCenter = WorkCenter.map(function (item) {
			// 		return item.join(" / ");
			// 	});
			// }
			// Fim - Ricardo Ferreira - (C0622403) - 07/07/2021 - Adicionando chave subkey para getKeyFromFilter.

			// Início - Gabriel Aquino - (C0621885) - 04/11/2020 - Apontamento de textos i18n.
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();

			var aObj = [{
					"label": i18nModel.getText("lblCntrPlan"),
					"key": CenterPlanningGroup
				}, {
					"label": i18nModel.getText("lblGrpPlan"),
					"key": PlanningGroup
				}, {
					"label": i18nModel.getText("lblCntrCntrTrab"),
					"key": CenterWorkCenter
				}, {
					"label": i18nModel.getText("lblCntrTrab"),
					"key": WorkCenter
				}, {
					"label": i18nModel.getText("lblCntrLocal"),
					"key": LocationCenter
				}, {
					"label": i18nModel.getText("lblLocalInstal"),
					"key": LocationInstallation
				}, {
					"label": i18nModel.getText("lblRevis"),
					"key": Review
				} //Inicio - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca
				// , {
				// //Ricardo Ferreira - (C0622403) - 04/08/2021 - Inclusão do campo Tipo Ordem Task 356538
				// 	"label": i18nModel.getText("lblTipo"),
				// 	"key": TipoOrdem
				// }, {
				// 	"label": i18nModel.getText("lblTipoNota"), // Gabriel Aquino - (C0621885) - 03/11/2021 - Inclusão do campo Tipo da Nota.
				// 	"key": TipoNota
				// Fim - Gabriel Aquino - (C0621885) - 04/11/2020 - Apontamento de textos i18n.
				// }
			];

			if (bTipoOrdem) {
				// Início - Ricardo Ferreira - (C0622403) - 04/08/2021 - Inclusão do campo Tipo Ordem Task 356538
				var TipoOrdem = this.getKeysFromFilter(objFilter.TipoOrdem, false);
				aObj.push({
					"label": i18nModel.getText("lblTipo"),
					"key": TipoOrdem
				});
				// Fim - Ricardo Ferreira - (C0622403) - 04/08/2021 - Inclusão do campo Tipo Ordem Task 356538
			}

			if (bTipoNota) {
				// Início - Gabriel Aquino - (C0621885) - 03/11/2021 - Inclusão do campo Tipo da Nota.
				var TipoNota = this.getKeysFromFilter(objFilter.TipoNota, false);

				aObj.push({
					"label": i18nModel.getText("lblTipoNota"),
					"key": TipoNota
				});
				// Fim - Gabriel Aquino - (C0621885) - 03/11/2021 - Inclusão do campo Tipo da Nota
			}
			//Fim - Ricardo Ferreira - (C0622403) - 22/11/2021 - Relação do formfilter com os filtros utilizados na busca

			var aux = [];
			//Delete the properties of the object that value is set as undefined
			for (var i in aObj) {
				if (aObj[i].key.length > 0) {
					aux.push(aObj[i]);
				}
			}

			return aux;
		},

		// Retorna a chave e sub-chave de um registro
		// Início - Ricardo Ferreira - (C0622403) - 07/07/2021 - Adicionando chave subkey para getKeyFromFilter.
		//getKeysFromFilter: function (arrayFilter) {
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
						// Início - Ricardo Ferreira - (C0622403) - 04/08/2021 - Inclusão do campo Tipo Ordem Task 356538.
						if (item.key === undefined) {
							arrayValues.push(item);
						} else {
							arrayValues.push(item.key);
						}
						// Fim - Ricardo Ferreira - (C0622403) - 04/08/2021 - Inclusão do campo Tipo Ordem Task 356538.
					});
				}
			}

			return arrayValues;
		},
		// Fim - Ricardo Ferreira - (C0622403) - 07/07/2021 - Adicionando chave subkey para getKeyFromFilter.

		createArrayObjFilters: function (arrayFilter, attribute, isSubStringOF) {
			var arrayFilterObj = [],
				auxFilter = [],
				auxBool = false,
				format = /([*!()])/g;
				
			//Início - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados
			if (attribute == 'TxtStatusUsuario') {
				arrayFilter.push("*!(AGAR)*");
				arrayFilter.push("*!(AGMT)*");
				arrayFilter.push("*!(AGSE)*");
				arrayFilter.push("*!(AGSI)*");
				arrayFilter.push("*!(AGPR)*");
				arrayFilter.push("*!(AGRP)*");
				arrayFilter.push("*!(AGEF)*");
				arrayFilter.push("*!(AGMO)*");
				//Início - Gabriel Aquino - C0621885 - 15/07/2024 - Restringindo mais status indesejados
				arrayFilter.push("*!(EXEC)*");
				arrayFilter.push("*!(ENCR)*");
				arrayFilter.push("*!(REPR)*");
				//Fim - Gabriel Aquino - C0621885 - 15/07/2024 - Restringindo mais status indesejados
				//Início - Gabriel Aquino - C0621885 - 22/07/2024 - Restringindo mais status indesejados
				arrayFilter.push("*!(PREP)*");
				arrayFilter.push("*!(AGAZ)*");
				//Fim - Gabriel Aquino - C0621885 - 22/07/2024 - Restringindo mais status indesejados
			};
			//Fim - Gabriel Aquino - C0621885 - 04/07/2024 - Filtrar os status indesejados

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

			// Início - Marcell Abreu (C0615452) - 23/07/2020 - Inclusão do campo Ativo Crítico (Task 87828)
			obj.AtivoCritico = (oModel.getProperty("/AtivoCritico") === undefined ? "" : oModel.getProperty("/AtivoCritico"));
			// Fim - Marcell Abreu (C0615452) - 23/07/2020 - Inclusão do campo Ativo Crítico (Task 87828)
			// Início - Raphael Barros  (C0615451) - 16/10/2020 - Inclusão dos campos de gerencia 
			obj.DirExec = (oModel.getProperty("/DirExec") === undefined ? "" : oModel.getProperty("/DirExec"));
			obj.Dir = (oModel.getProperty("/Dir") === undefined ? "" : oModel.getProperty("/Dir"));
			obj.GerExec = (oModel.getProperty("/GerExec") === undefined ? "" : oModel.getProperty("/GerExec"));
			obj.GerArea = (oModel.getProperty("/GerArea") === undefined ? "" : oModel.getProperty("/GerArea"));
			obj.Superv = (oModel.getProperty("/Superv") === undefined ? "" : oModel.getProperty("/Superv"));
			// Fim - Raphael Barros (C0615451) - 16/10/2020 - Inclusão dos campos de gerencia

			// Início - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem Task 356538
			obj.TipoOrdem = (oModel.getProperty("/TipoOrdem") === undefined ? "" : oModel.getProperty("/TipoOrdem"));
			// Fim - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem Task 356538

			// Início - Gabriel Aquino - (C0621885) - 03/11/2021 - Inclusão do campo Tipo da Nota.
			obj.TipoNota = (oModel.getProperty("/TipoNota") === undefined ? "" : oModel.getProperty("/TipoNota"));
			// Início - Gabriel Aquino - (C0621885) - 03/11/2021 - Inclusão do campo Tipo da Nota.

			// Inicio - Ricardo Ferreira - (C0622403) - 22/03/2022 - Tratamento da navegação ao voltar
			if (obj.TipoOrdem.length > 0) {
				if (obj.TipoOrdem[0] === "") {
					obj.TipoOrdem = "";
				}
			}
			if (obj.TipoNota.length > 0) {
				if (obj.TipoNota[0] === "") {
					obj.TipoNota = "";
				}
			}
			// Fim - Ricardo Ferreira - (C0622403) - 22/03/2022 - Tratamento da navegação ao voltar

			return obj;
		},

		/* Grupo de planejamento / Planning Group */
		onFilterPlanningGroupHelpPress: function (oEvent, entity) {
			this.inputId = oEvent.getSource().getId();
			// Início - Raphael Barros (C0615451) - 02/07/2020
			this.entity = entity;
			// Fim - Raphael Barros (C0615451) - 02/07/2020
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
			// Início - Raphael Barros (C0615451) - 02/07/2020
			this.entity = entity;
			// Fim - Raphael Barros (C0615451) - 02/07/2020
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

		/* Local de instalação / Location Installation */
		onFilterLocationInstallationHelpPress: function (oEvent, entity) {
			this.inputId = oEvent.getSource().getId();
			// Início - Raphael Barros (C0615451) - 02/07/2020
			this.entity = entity;
			// Fim - Raphael Barros (C0615451) - 02/07/2020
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
			// Início - Raphael Barros (C0615451) - 02/07/2020
			this.entity = entity;
			// Fim - Raphael Barros (C0615451) - 02/07/2020
			var oFilter = [];

			//oFilter.push(new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"));

			this._dialogOpen("UserStatus", oEvent.getSource(), entity, oFilter);
		},

		/* Outros / Others */
		onFilterHelpPress: function (oEvent, entity) {
			this.inputId = oEvent.getSource().getId();
			// Início - Raphael Barros (C0615451) - 02/07/2020
			this.entity = entity;
			// Fim - Raphael Barros (C0615451) - 02/07/2020
			this._dialogOpen(this._refineId(this.inputId), oEvent.getSource(), entity);
		},

		_dialogOpen: function (fragmentName, input, entity, arrayFilter) {
			var dialogName = this._getFragmentName(fragmentName),
				oModelFilter = this._getModelFilter();

			oModelFilter.setProperty("/currentOpenDialog", dialogName);

			this[dialogName] = sap.ui.xmlfragment("PlannerDashboard.OM-Cockpit-PlannerDashboard.view.fragments_filter." + fragmentName, this);
			this.getView().addDependent(this[dialogName]);
			jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this[dialogName]);

			// Inicio - Marcell Abreu (C0615452) - 16/07/2020
			// Controle sendo aplicado individualmente em cada fragmento
			//this[dialogName].setSupportRanges(true);
			// Fim - Marcell Abreu (C0615452) - 16/07/2020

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

				// Inicio - Gabriel Aquino (C0621885) - 09/11/2020 - Adequação da aplicação para padrão i18n.
				oModelTranslate = oModelColumns;
			var columnEntity = oModelColumns.getProperty("/" + entity);
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			for (var i = 0; i < columnEntity.length; i++) {
				if (columnEntity[i].label) {
					columnEntity[i].label = i18nModel.getText(columnEntity[i].label);
				}
			}
			oModelTranslate.setProperty("/cols", columnEntity);
			// Fim - Gabriel Aquino (C0621885) - 09/11/2020 - Adequação da aplicação para padrão i18n.

			this[dialogName].getTableAsync().then(function (oTable) {
				var columnList = oModelColumns.getProperty("/" + entity);

				oTable.setModel(oModel);

				// Início - Marcell Abreu (C0615452) - 23/07/2020 - Ajustes Performance (Task 88095)
				oTable.setEnableSelectAll(false);
				// Início - Marcell Abreu (C0615452) - 23/07/2020 - Ajustes Performance (Task 88095)

				this[dialogName].setIncludeRangeOperations([sap.ui.comp.valuehelpdialog.ValueHelpRangeOperation.StartsWith, sap.ui.comp.valuehelpdialog
					.ValueHelpRangeOperation.Contains
				]);

				this[dialogName].setExcludeRangeOperations([sap.ui.comp.valuehelpdialog.ValueHelpRangeOperation.StartsWith, sap.ui.comp.valuehelpdialog
					.ValueHelpRangeOperation.Contains
				]);

				this[dialogName].setRangeKeyFields([{ //Cria e define a segunda aba dos matchcodes.
					label: columnList[0].label,
					key: columnList[0].template
				}]);

				//Na hora de setar a model "columns" na table, é necessário que a propriedade do data do JsonModel, tenha o nome "cols".
				// Inicio - Gabriel Aquino (C0621885) - 09/11/2020 - Adequação da aplicação para padrão i18n.
				// colsModel.setProperty("/cols", oModelColumns.getProperty("/" + entity));
				colsModel.setProperty("/cols", oModelTranslate.getProperty("/" + entity));
				// Fim - Gabriel Aquino (C0621885) - 09/11/2020 - Adequação da aplicação para padrão i18n.

				oTable.setModel(colsModel, "columns");

				// Início - Raphael Barros (C0615451) - 02/07/2020
				// Desativação carga inicial da tabela de valores ao abrir popup
				/*if (oTable.bindRows) {
					oTable.setBusy(true);
					oTable.setThreshold(0);
					oTable.setEnableBusyIndicator(true);
					oTable.bindAggregation("rows", "/" + entity);

					var oBinding = oTable.getBinding("rows");
					oBinding.filter(arrayFilter);

					oTable.getBinding("rows").attachDataReceived(function () {
						this[dialogName].update();
					}.bind(this));
				}*/
				// Fim - Raphael Barros (C0615451) - 02/07/2020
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
		//Inicio - 13.11.2020 - Raphael Barros (C0615451) - Adequação das aplicações no padrão i18n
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
		//Fim - 13.11.2020 - Raphael Barros (C0615451) - Adequação das aplicações no padrão i18n
		onFilterBarSearch: function (oEvent) {
			var filterModel = this._getModelFilter();
			//Início - 13.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro (TASK 150920 )
			var serviceLanguage = this.getLanguageServices();
			//Fim - 13.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro (TASK 150920 )
			var dialog = filterModel.getProperty("/currentOpenDialog");
			var filters = oEvent.getParameters().selectionSet;
			var arrayFilter = [];
			// Inicio - Marcell Abreu (C0615452) - 17/07/2020 - Inclusão do centro nas Pesquisas de ajuda
			var centerWorkCenter = filterModel.getProperty("/CenterWorkCenter");
			var centerPlanningGroup = filterModel.getProperty("/CenterPlanningGroup");
			var locationCenter = filterModel.getProperty("/LocationCenter");
			var context = this;

			if (dialog === "WorkCenterDialog") {
				if (centerWorkCenter.length > 0) {
					//Início - 13.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro (TASK 150920 )
					arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
					//Fim - 13.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro (TASK 150920 )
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

			//Inicio - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços
			if (dialog === "UserStatusDialog" || dialog === "UserStatusChartDialog" || dialog === "UserStatusListDialog") {
				arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
				// Início - Gabriel Aquino - C0621885 - 03/06/2022 - Resolução do bug Filtro status de usuário duplicando valores.
				arrayFilter.push(new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"));
				// Fim - Gabriel Aquino - C0621885 - 03/06/2022 - Resolução do bug Filtro status de usuário duplicando valores.
			}
			//Fim - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços

			if (dialog === "ReviewDialog") {
				if (centerPlanningGroup.length > 0) {
					centerPlanningGroup.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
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
			// Fim - Marcell Abreu (C0615452) - 17/07/2020 - Inclusão do centro nas Pesquisas de ajuda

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
				// Início - Raphael Barros (C0615451) - 02/07/2020
				if (oTable.bindRows) {
					oTable.bindAggregation("rows", "/" + this.entity);
				}
				// Fim - Raphael Barros (C0615451) - 02/07/2020	
				var oBinding = oTable.getBinding("rows"),
					filterModel = this._getModelFilter(),
					currentFilter = filterModel.getProperty("/currentFilter" + dialogName) === undefined ? [] : filterModel.getProperty(
						"/currentFilter" + dialogName),
					filters = arrayFilter.concat(currentFilter);

				oTable.setBusy(true);

				oBinding.filter(filters);

				oTable.getBinding("rows").attachDataReceived(function () {
					oTable.setBusy(false);
				}.bind(this));
			}.bind(this));
		},

		onDialogOkPress: function (oEvent, flagCard) {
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
						subKey: itemSubKey // item.getCustomData()[0].getValue()["Property"]
					});
				}.bind(this));

				filterModel.setProperty("/" + property, arrayValues);

				filterModel.setProperty("/tokens" + property, oSelectedItem);

				// Início - Marcell Abreu (C0615452) - 22/07/2020 - Remoção da lógica para limpar multinput de campos dependentes (Task 87475)
				//	if (this.filterChanged) {
				//		this.filterChanged(property);
				//	}
				if (this.filterChanged) {
					if ((property === "CenterPlanningGroup") && (arrayValues.length === 0)) {
						this.clearFilter();
					} else {
						this.filterChanged(property, arrayValues);
					}
				}
				// Fim - Marcell Abreu (C0615452) - 22/07/2020 - Remoção da lógica para limpar multinput de campos dependentes	 (Task 87475)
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
			// Inicio - Marcell (C0615452) - 23/07/2020 -  Limpeza dos tokens de filtros dependentes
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
									// Verifica se range já foi inserido no array para evitar linha duplicada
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

					//filterModel.setProperty("/" + field.property, "");
					// Fim - Marcell (C0615452) - 23/07/2020 -  Limpeza dos tokens de filtros dependentes
				});
			}
		},
		// Inicio- Marcell (C0615452) - 23/07/2020 -  Limpeza dos tokens de filtros dependentes
		updateTokens: function (tokens, entity, dialogName, fragmentName) {

			var listTokens = [],
				oModelColumns = this.getView().getModel("oColModel"),
				columnList = oModelColumns.getProperty("/" + entity),
				filterModel = this._getModelFilter(),
				tokensModel = filterModel.getProperty("/tokens" + fragmentName);

			if (tokensModel && tokensModel.length > 0) {

				this[dialogName] = sap.ui.xmlfragment("PlannerDashboard.OM-Cockpit-PlannerDashboard.view.fragments_filter." + fragmentName, this);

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
		// Fim - Marcell Abreu (C0615452) - 23/07/2020 -  Limpeza dos tokens de filtros dependentes 

		_getKeyFromFilter: function (arrayFilter) {
			if (arrayFilter.length > 0) {
				return arrayFilter.map(function (filter) {
					return filter.key;
				});
			}
		},

		getSelectedItemFromList: function (oEvent) {
			var index = oEvent.getSource().getBindingContextPath().split("/")[2]; //noteProgressObj/0 => 0

			if (index === "0") {
				this.navigationTileFromList("noteListOnTime");
			} else {
				this.navigationTileFromList("noteListExpired");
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

			// get Variants from personalization set and set the model of variants list to variant managment control
			this.getAllVariants(function (aVariants) {
				oVariantModel.setProperty("/VariantsPlannerDashboard", aVariants);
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

			//get the personalization service of shell
			this._oPersonalizationService = sap.ushell.Container.getService("Personalization");
			this._oPersonalizationContainer = this._oPersonalizationService.getPersonalizationContainer("MyVariantContainer");
			this._oPersonalizationContainer.fail(function () {
				// call back function in case of fail
				fnCallBack(aExistingVariants);
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				// check if the current variant set exists, If not, add the new variant set to the container
				/* Raphael Barros - C0615451 - Inicio em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90449) */
				/*if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}*/
				if (!(oPersonalizationContainer.containsVariantSet("PlannerDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("PlannerDashboardVariants");
				}
				/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90449) */
				// get the variant set
				/* Raphael Barros - C0615451 - Inicio em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90449) */
				//oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("PlannerDashboardVariants");
				/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90449) */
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
			//oSelectedFilterData is the json object with the data seleced in the filter bar
			this.saveVariant(parameters.name, oSelectedFilterData, function () {
				//Do the required actions
			}.bind(this));
		},

		saveVariant: function (sVariantName, oFilterData, fnCallBack) {
			// save variants in personalization container
			this._oPersonalizationContainer.fail(function () {
				// call back function in case of fail
				fnCallBack(false);
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				var oPersonalizationVariantSet = {},
					oVariant = {},
					sVariantKey = "";
				// check if the current variant set exists, If not, add the new variant set to the container
				/* Raphael Barros - C0615451 - Inicio em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90449) */
				/*if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}
				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");*/
				if (!(oPersonalizationContainer.containsVariantSet("PlannerDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("PlannerDashboardVariants");
				}
				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("PlannerDashboardVariants");
				/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90449) */
				//get if the variant exists or add new variant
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
					//call callback fn with false
					fnCallBack(false);
				}).done(function () {
					//call call back with true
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
			// sNewDefaultVariantKey = parameters.def;

			if (aDeletedVariants.length > 0) {
				this.deleteVariants(aDeletedVariants, function (bDeleted) {});
			}
			if (aRenamedVariants.length > 0) {
				// get the variants from variant set and rename them in the personalization variant set and then save it.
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
				//handle failure case
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				/* Raphael Barros - C0615451 - Inicio em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90449) */
				/*if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");*/
				if (!(oPersonalizationContainer.containsVariantSet("PlannerDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("PlannerDashboardVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("PlannerDashboardVariants");
				/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90449) */
				if (variant !== "*standard*") {
					oPersonalizationVariantSet.setCurrentVariantKey(variant);
				} else {
					oPersonalizationVariantSet.setCurrentVariantKey(null);
				}

				oPersonalizationContainer.save().fail(function () {
					//handle failure case
					fnCallback(false);
				}).done(function () {
					fnCallback(true);
				}.bind(this));
			}.bind(this));
		},

		renameVariants: function (aVariant, fnCallback) {
			var oPersonalizationVariantSet = {};
			this._oPersonalizationContainer.fail(function () {
				//handle failure case
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				/* Raphael Barros - C0615451 - Inicio em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90449) */
				/*	if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
						oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
					}
					oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");*/
				if (!(oPersonalizationContainer.containsVariantSet("PlannerDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("PlannerDashboardVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("PlannerDashboardVariants");
				/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90449) */
				var variant;
				aVariant.forEach(function (avariant) {
					if (avariant.name) {
						variant = oPersonalizationVariantSet.getVariant(avariant.key);
						variant._oVariantName = avariant.name;
					}
				});

				oPersonalizationContainer.save().fail(function () {
					//handle failure case
					fnCallback(false);
				}).done(function () {
					fnCallback(true);
				}.bind(this));
			}.bind(this));
		},

		deleteVariants: function (aVariantKeys, fnCallback) {
			var oPersonalizationVariantSet = {};
			this._oPersonalizationContainer.fail(function () {
				//handle failure case
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				/* Raphael Barros - C0615451 - Inicio em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90449) */
				/*if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");*/
				if (!(oPersonalizationContainer.containsVariantSet("PlannerDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("PlannerDashboardVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("PlannerDashboardVariants");
				/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90449) */
				for (var iCount = 0; iCount < aVariantKeys.length; iCount++) {
					if (aVariantKeys[iCount]) {
						oPersonalizationVariantSet.delVariant(aVariantKeys[iCount]);
					}
				}
				oPersonalizationContainer.save().fail(function () {
					//handle failure case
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
					//logic with the data in variant --oSelectedVariant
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
						//Seta os valores e as seleções nos MultiComboBox dos status
						// this._setDataOnStatusModel(objFilter);
						// Início - Gabriel Aquino - C0621885 - 05/10/2022 - Status Usuário default nacriação de variantes.
						this.setDefaultUserStatus();
						// Fim - Gabriel Aquino - C0621885 - 05/10/2022 - Status Usuário default nacriação de variantes.

					} else {
						this.clearFilter();
					}

				}.bind(this));
			}
		},

		getVariantFromKey: function (sVariantKey, fnCallback) {
			this._oPersonalizationContainer.fail(function () {
				// call back function in case of fail
				if (fnCallback) {
					fnCallback("");
				}
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				var oPersonalizationVariantSet = {};

				// check if the current variant set exists, If not, add the new variant set to the container
				/* Raphael Barros - C0615451 - Inicio em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90449) */
				/*if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}

				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");*/
				if (!(oPersonalizationContainer.containsVariantSet("PlannerDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("PlannerDashboardVariants");
				}

				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("PlannerDashboardVariants");
				/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90449) */
				fnCallback(oPersonalizationVariantSet.getVariant(sVariantKey));
			});
		}, //,
		// Início - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem Task 356538
		initTipoOrdemModel: function () {
			var oModel = this.getOwnerComponent().getModel("oModelCockpitOM_BWHANA");
			var context = this;
			var oFilter = [];
			var jModelTipoOrdem = new JSONModel();
			var serviceLanguage = this.getLanguageServices();
			oFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			//FiltroTipoOrdemSet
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
		// Fim - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem Task 356538

		// Início - Gabriel Aquino (C0621185) - 03/11/2021 - Inclusão do campo Tipo de Nota.
		/*initTipoNotaModel: function () {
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
		},*/
		
		//Início - Gabriel Aquino - C0621885 - 28/05/2024 - Resultados da navegação apenas com Notas YN
		initTipoNotaModel: function () {
			var oModel = this.getOwnerComponent().getModel("oModelCockpitOM_BWHANA");
			var context = this;
			var oFilter = [];
			var jModelTipoNota = new JSONModel();
			var serviceLanguage = this.getLanguageServices();

			// Adiciona filtro para a linguagem
			oFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			
			// Adiciona filtro para o tipo de nota "YN"
			oFilter.push(new Filter("TipoNota", FilterOperator.EQ, "YN"));

			oModel.read("/FiltroTipoNotaSet", {
				filters: oFilter,
				success: function (oData, response) {
					if (oData && oData.results) {
						// Filtra os resultados para garantir que apenas os tipos "YN" sejam considerados
						var filteredResults = oData.results.filter(function (item) {
							return item.TipoNota === "YN";
						});

						var filters = {};
						filters.TipoNota = filteredResults;
						jModelTipoNota.setData(filters);
						context.getView().setModel(jModelTipoNota, "FiltroTipoNotaModel");
					}
				},
				error: function (oData, response) {
					if (oData) {
						// Tratar erro, se necessário
					}
				}
			});
		},
		//Fim - Gabriel Aquino - C0621885 - 28/05/2024 - Resultados da navegação apenas com Notas YN
		// Fim - Gabriel Aquino (C0621185) - 03/11/2021 - Inclusão do campo Tipo de Nota.

		// Início - Gabriel Aquino - C0621885 - 27/09/2022 - Definindo valores default nos cards com status usuario.
		setDefaultUserStatus: function () {
				var oModel = this._getModelFilter(),
					token1 = {
						text: this.getView().getModel("i18n").getResourceBundle().getText("statusAGPL"),
						key: this.getView().getModel("i18n").getResourceBundle().getText("statusAGPL"),
						subKey: this.getView().getModel("i18n").getResourceBundle().getText("statusAGPL"),
						editable: false
					},

					token2 = {
						text: this.getView().getModel("i18n").getResourceBundle().getText("statusAGRL"),
						key: this.getView().getModel("i18n").getResourceBundle().getText("statusAGRL"),
						subKey: this.getView().getModel("i18n").getResourceBundle().getText("statusAGRL"),
						editable: false
					},

					token3 = {
						text: this.getView().getModel("i18n").getResourceBundle().getText("statusAGAP"),
						key: this.getView().getModel("i18n").getResourceBundle().getText("statusAGAP"),
						subKey: this.getView().getModel("i18n").getResourceBundle().getText("statusAGAP"),
						editable: false
					},

					token4 = {
						text: this.getView().getModel("i18n").getResourceBundle().getText("statusAPRV"),
						key: this.getView().getModel("i18n").getResourceBundle().getText("statusAPRV"),
						subKey: this.getView().getModel("i18n").getResourceBundle().getText("statusAPRV"),
						editable: false
					};

				oModel.setProperty("/UserStatus", [token1, token2, token3, token4]);
				oModel.setProperty("/UserStatusList", [token1, token2, token3, token4]);
				oModel.setProperty("/UserStatusChart", [token1, token2, token3, token4]);
			}
			// Fim - Gabriel Aquino - C0621885 - 27/09/2022 - Definindo valores default nos cards com status usuario.

	});
});