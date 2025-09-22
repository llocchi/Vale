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

	return Controller.extend("Provisioning.OM-Cockpit-ProvisioningDashboard.controller.Base", {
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
			// Inicio - Raphael Barros (C0615451) - 06/07/2020 -  Nova recuperação dos contadores do dashboard
			//var oDataFilters = this.getFilters(),
			var oDataFilters = this.getFilters(statusSistemaBoolean),
				// Fim - Raphael Barros (C0615451) - 06/07/2020 -  Nova recuperação dos contadores do dashboard
				filters = oDataFilters[0].aFilters,
				aux = [],
				oDataFiltersAUX = [];

			filters.forEach(function (item) {
				//Inicio - Ricardo Ferreira - (C0622403) - 20.07.2022 - Ajuste na Busca por Ordens para o status Liberado Rejeitado
				var ItembAnd = item.bAnd;
				//Fim - Ricardo Ferreira - (C0622403) - 20.07.2022 - Ajuste na Busca por Ordens para o status Liberado Rejeitado
				item.aFilters.forEach(function (itemFilter) {
					var ret = true;

					if (itemFilter.aFilters) {
						itemFilter.aFilters.forEach(function (subFilter) {
							// Inicio - Marcell Abreu (C0615452) - 06/07/2020 - Correção filtro de Centro
							//if (subFilter.sPath === "Centro" && subFilter.oValue1[0] !== center) { // Não remove os grupos de planejamento do centro selecionado
							if (subFilter.sPath === "Centro" && subFilter.oValue1 !== center) { // Não remove os grupos de planejamento do centro selecionado
								// Fim - Marcell Abreu (C0615452) - 06/07/2020 - Correção filtro de Centro
								ret = false;
								// Inicio - Marcell Abreu (C0615452) - 06/07/2020 - Correção filtro de Centro
								//} else if (subFilter.sPath !== "Centro" ||  (subFilter.sPath === "Centro" && subFilter.oValue1[0] === center)) {
							} else if (subFilter.sPath !== "Centro" || (subFilter.sPath === "Centro" && subFilter.oValue1 === center)) {
								// Fim - Marcell Abreu (C0615452) - 06/07/2020 - Correção filtro de Centro
								ret = true;
								aux = itemFilter;
							}
						});
					} else {
						// Inicio - Marcell Abreu (C0615452) - 06/07/2020 - Correção filtro de Centro
						//ret = itemFilter.sPath !== "Centro" || (itemFilter.sPath === "Centro" && itemFilter.oValue1[0] === center);
						ret = itemFilter.sPath !== "Centro" || (itemFilter.sPath === "Centro" && itemFilter.oValue1 === center);
						// Fim - Marcell Abreu (C0615452) - 06/07/2020 - Correção filtro de Centro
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
		getFilters: function (boolSystemStatus) {
			var objFilter = this.getObjFilters(),
				oFilter = [],
				arrayFilterObj = [];

			/* Início - Raphael Barros (C0615451) - 20/07/2020 - Incluir Centro de Localização e Local de instalação no serviço de Filtro */
			/*if (objFilter.LocationInstallation.length > 0) {
				objFilter.LocationInstallation = this.getKeyFromObjFilters(objFilter.LocationInstallation);

				arrayFilterObj = this.createArrayObjFilters(objFilter.LocationInstallation, "CodLocalInstalacao");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}*/
			// Início - Raphael Barros (C0615451) - 23/07/2020 - Inclusão do campo Ativo Crítico (Task 87824)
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

			// Início - Gabriel Aquino (C0621885) - 25/10/2021 - Adequação de risco CMA.
			//Risco CMA
			if (objFilter.RiscoCMA) {

				var riscoCMA;
				if (objFilter.RiscoCMA == 'S') {
					riscoCMA = "GRN";
					oFilter.push(new Filter("RiscoCMA", FilterOperator.EQ, riscoCMA));
				}
			}
			// Fim - Gabriel Aquino (C0621885) - 25/10/2021 - Adequação de risco CMA.
			// Fim - Raphael Barros (C0615451) - 23/07/2020 - Inclusão do campo Ativo Crítico (Task 87824)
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
									//if (LocationInstallationElement.subKey[1] === center.key) {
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
			/* Fim - Raphael Barros (C0615451) - 20/07/2020 - Incluir Centro de Localização e Local de instalação no serviço de Filtro */

			/* Início - Raphael Barros (C0615451) - 21/07/2020 - Incluir Centro - Centro de Trabalho no serviço de Filtro */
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
			// lógica comentada
			/*if (objFilter.WorkCenter.length > 0) {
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
						// teste inicio
						listFilter = this.createArrayObjFilters(orRangerWorkList, "CentroTrabalho");
						listFilter.push(new Filter("CentroCentroTrabalho", FilterOperator.EQ, center));

						andWorkList = new Filter({
							filters: listFilter,
							and: true
						});

						arrayFilterObj.push(andWorkList);

						// teste fim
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

				oFilter.push(aux);
				arrayFilterObj = [];
			}*/
			/* Fim - Raphael Barros (C0615451) - 21/07/2020 - Incluir Centro - Centro de Trabalho no serviço de Filtro */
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
						// Início - Ricardo Ferreira - (C0622403) - 07/07/2021 - Mudança de filtro para OR
						if (found) {
							// Início - Ricardo Ferreira - (C0622403) - 07/07/2021 - Mudança de filtro para OR
							/*var orList = [],
								aTemp = [];*/
							// Fim - Ricardo Ferreira - (C0622403) - 07/07/2021 - Mudança de filtro para OR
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

				// Inicio - Marcell Abreu (C0615452) - 21/07/2020 - Ajuste parâmetros de pesquisa (Task 86288)
				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orReviewList, "Revisao"));
				// Fim - Marcell Abreu (C0615452) - 21/07/2020 - Ajuste parâmetros de pesquisa (Task 86288)

				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orPlanningGroupList, "GrpPlanejamento"));
				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orCenterPlanningGroupList, "Centro")); //Este centro serve também para o filtro de Revisão (Review)

				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}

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

			// Início - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem
			if (objFilter.TipoOrdem.length > 0) { //TipoOrdem
				//objFilter.TipoOrdem = this.getKeyFromObjFilters(objFilter.TipoOrdem);
				if (objFilter.TipoOrdem[0] !== "") {
					arrayFilterObj = this.createArrayObjFilters(objFilter.TipoOrdem, "TipoOrdem");
					oFilter.push(new Filter(arrayFilterObj, false));
					arrayFilterObj = [];
				}
			}
			// Fim - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem

			// Fim - Ricardo Ferreira - (C0622403) - 22/03/2022 - Tratamento da volta de navegação

			if (!boolSystemStatus) { // Adiciona automaticamente o filtro ABER e LIB para todos que não enviarem o booleano.

				// Início - Raphael Barros (C0615451) - 28.01.2021 - Navegação para Listas passando status de sistema traduzido

				//var systemStatus = ["ABER", "LIB"];
				var systemStatus = [this.getView().getModel("i18n").getResourceBundle().getText("keyABER"), this.getView().getModel("i18n").getResourceBundle()
					.getText("keyLIB")
				];
				// Fim - Raphael Barros (C0615451) - 28.01.2021 - Navegação para Listas passando status de sistema traduzido				

				arrayFilterObj = this.createArrayObjFilters(systemStatus, "TxtStatusSistema", true);
				oFilter.push(new Filter(arrayFilterObj, false));

				//Inicio - Ricardo Ferreira - (C0622403) - 01.10.2021 - Ajuste na Busca por Ordens para o status Liberado Rejeitado
				//Inclusão do filtro para o status Rejeitado Liberado de modo que não considere o mesmo nas buscas
				//Inicio - Ricardo Ferreira - (C0622403) - 20.07.2022 - Ajuste na Busca por Ordens para o status Liberado Rejeitado

				var statusLBRJ = [];
				statusLBRJ = statusLBRJ.concat(new Filter("TxtStatusSistema", FilterOperator.NotContains, this.getView().getModel("i18n").getResourceBundle()
					.getText("keyLBRJ")));

				var andStatusLBRJ = new Filter({
					filters: statusLBRJ,
					and: true
				});

				oFilter.push(new Filter(andStatusLBRJ, false));
				//Fim - Ricardo Ferreira - (C0622403) - 01.10.2021 - Ajuste na Busca por Ordens para o status Liberado Rejeitado
				//Fim - Ricardo Ferreira - (C0622403) - 20.07.2022 - Ajuste na Busca por Ordens para o status Liberado Rejeitado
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
			// Início - Ricardo Ferreira - (C0622403) - 07/07/2021 - Adicionando chave subkey para getKeyFromFilter.
			var CenterPlanningGroup = this.getKeysFromFilter(objFilter.CenterPlanningGroup, false);
			var PlanningGroup = this.getKeysFromFilter(objFilter.PlanningGroup, false);
			var LocationCenter = this.getKeysFromFilter(objFilter.LocationCenter, false);
			var LocationInstallation = this.getKeysFromFilter(objFilter.LocationInstallation, true);
			var CenterWorkCenter = this.getKeysFromFilter(objFilter.CenterWorkCenter, false);
			var WorkCenter = this.getKeysFromFilter(objFilter.WorkCenter, true);
			var Review = this.getKeysFromFilter(objFilter.Review, false);

			//Início - Gabriel Aquino - C0621885 - 09/01/2024 - Incluindo campo Ativo Critico a tela de resultados de diligencimaneto.
			var AtivoCritico = objFilter.AtivoCritico;
			//Fim - Gabriel Aquino - C0621885 - 09/01/2024 - Incluindo campo Ativo Critico a tela de resultados de diligencimaneto.
			//Início - Gabriel Aquino - C0621885 - 09/01/2024 - Resolvendo probelama do campo Tipo de Ordem vazio.
			var TipoOrdem = this.getKeysTypeFromFilter(objFilter.TipoOrdem);
			//Fim - Gabriel Aquino - C0621885 - 09/01/2024 - Resolvendo probelama do campo Tipo de Ordem vazio.

			// Início - Ricardo Ferreira - (C0622403) - 04/08/2021 - Inclusão do campo Tipo Ordem Task 356538
			//var TipoOrdem = this.getKeysFromFilter(objFilter.TipoOrdem, false);
			// Fim - Ricardo Ferreira - (C0622403) - 04/08/2021 - Inclusão do campo Tipo Ordem Task 356538

			// var CenterPlanningGroup = this.getKeysFromFilter(objFilter.CenterPlanningGroup);
			// var PlanningGroup = this.getKeysFromFilter(objFilter.PlanningGroup);
			// var LocationCenter = this.getKeysFromFilter(objFilter.LocationCenter);
			// var LocationInstallation = this.getKeysFromFilter(objFilter.LocationInstallation);
			// var CenterWorkCenter = this.getKeysFromFilter(objFilter.CenterWorkCenter);
			// var WorkCenter = this.getKeysFromFilter(objFilter.WorkCenter);
			// var Review = this.getKeysFromFilter(objFilter.Review);

			//Início - Gabriel Aquino - (C0621885) - 30/11/2020 - Apontamento de texto i18n.
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			//Fim - Gabriel Aquino - (C0621885) - 30/11/2020 - Apontamento de texto i18n.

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

			var aObj = [{
				//Início - Gabriel Aquino - (C0621885) - 30/11/2020 - Apontamento de texto i18n.
				"label": i18nModel.getText("lblCP"),
				//Fim - Gabriel Aquino - (C0621885) - 30/11/2020 - Apontamento de texto i18n.
				"key": CenterPlanningGroup
			}, {
				//Início - Gabriel Aquino - (C0621885) - 30/11/2020 - Apontamento de texto i18n.
				"label": i18nModel.getText("lblGP"),
				//Fim - Gabriel Aquino - (C0621885) - 30/11/2020 - Apontamento de texto i18n.
				"key": PlanningGroup
			}, {
				//Início - Gabriel Aquino - (C0621885) - 30/11/2020 - Apontamento de texto i18n.
				"label": i18nModel.getText("lblCTC"),
				//Fim - Gabriel Aquino - (C0621885) - 30/11/2020 - Apontamento de texto i18n.
				"key": WorkCenter
			}, {
				//Início - Gabriel Aquino - (C0621885) - 30/11/2020 - Apontamento de texto i18n.
				"label": i18nModel.getText("lblCL"),
				//Fim - Gabriel Aquino - (C0621885) - 30/11/2020 - Apontamento de texto i18n.
				"key": LocationCenter
			}, {
				//Início - Gabriel Aquino - (C0621885) - 30/11/2020 - Apontamento de texto i18n.
				"label": i18nModel.getText("lblLI"),
				//Fim - Gabriel Aquino - (C0621885) - 30/11/2020 - Apontamento de texto i18n.
				"key": LocationInstallation
			}, {
				//Início - Gabriel Aquino - (C0621885) - 30/11/2020 - Apontamento de texto i18n.
				"label": i18nModel.getText("lblRev"),
				//Fim - Gabriel Aquino - (C0621885) - 30/11/2020 - Apontamento de texto i18n.
				"key": Review
			}, {
				//Ricardo Ferreira - (C0622403) - 04/08/2021 - Inclusão do campo Tipo Ordem Task 356538
				"label": i18nModel.getText("lblTipoOrdem"),
				"key": TipoOrdem
			}, {//Início - Gabriel Aquino - C0521885 - Adicionando campo AivoCritico a tela de Diligenciamento apos navegação.
				"label": i18nModel.getText("lblAtivoCritico"),
    			"key": AtivoCritico === "" ? i18nModel.getText("txtAll") : ""
			}, {
				"label": i18nModel.getText("lblAtivoCritico"),
    			"key": AtivoCritico === "S" ? i18nModel.getText("txtYes") : ""
			}, {
				"label": i18nModel.getText("lblAtivoCritico"),
    			"key": AtivoCritico === "N" ? i18nModel.getText("txtNo") : ""
    			//Fim - Gabriel Aquino - C0521885 - Adicionando campo AivoCritico a tela de Diligenciamento apos navegação.
			}];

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
						//if(item.key === undefined){
						//	arrayValues.push(item);
						//}else{
						arrayValues.push(item.key);
						//}
						// Fim - Ricardo Ferreira - (C0622403) - 04/08/2021 - Inclusão do campo Tipo Ordem Task 356538.
					});
				}

			}

			return arrayValues;
		},
		// Fim - Ricardo Ferreira - (C0622403) - 07/07/2021 - Adicionando chave subkey para getKeyFromFilter.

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

			// Início - Raphael Barros (C0615451) - 23/07/2020 - Inclusão do campo Ativo Crítico (Task 87824)
			// Início - Gabriel Aquino (C0621885) - 25/10/2021 - Adequação de risco CMA.
			obj.AtivoCritico = (oModel.getProperty("/AtivoCritico") === undefined ? "" : oModel.getProperty("/AtivoCritico"));
			obj.RiscoCMA = (oModel.getProperty("/RiscoCMA") === undefined ? "" : oModel.getProperty("/RiscoCMA"));
			// Fim - Gabriel Aquino (C0621885) - 25/10/2021 - Adequação de risco CMA.
			// Fim - Raphael Barros (C0615451) - 23/07/2020 - Inclusão do campo Ativo Crítico (Task 87824)
			// Início - Raphael Barros  (C0615451) - 16/10/2020 - Inclusão dos campos de gerencia 
			obj.DirExec = (oModel.getProperty("/DirExec") === undefined ? "" : oModel.getProperty("/DirExec"));
			obj.Dir = (oModel.getProperty("/Dir") === undefined ? "" : oModel.getProperty("/Dir"));
			obj.GerExec = (oModel.getProperty("/GerExec") === undefined ? "" : oModel.getProperty("/GerExec"));
			obj.GerArea = (oModel.getProperty("/GerArea") === undefined ? "" : oModel.getProperty("/GerArea"));
			obj.Superv = (oModel.getProperty("/Superv") === undefined ? "" : oModel.getProperty("/Superv"));
			// Fim - Raphael Barros (C0615451) - 16/10/2020 - Inclusão dos campos de gerencia

			// Início - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem
			obj.TipoOrdem = (oModel.getProperty("/TipoOrdem") === undefined ? "" : oModel.getProperty("/TipoOrdem"));
			// Fim - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem

			// Inicio - Ricardo Ferreira - (C0622403) - 22/03/2022 - Tratamento da navegação ao voltaro
			if (obj.TipoOrdem.length > 0) {
				if (obj.TipoOrdem[0] === "") {
					obj.TipoOrdem = "";
				}
			}
			// Fim - Ricardo Ferreira - (C0622403) - 22/03/2022 - Tratamento da navegação ao voltar
			return obj;
		},

		getSelectedItemFromExpiredDateList: function (oEvent) {
			//Catch the item from list by index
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
			//Catch the item from list by index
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

		/* Grupo de planejamento / Planning Group */
		onFilterPlanningGroupHelpPress: function (oEvent, entity) {
			this.inputId = oEvent.getSource().getId();
			// Início - Marcell Abreu (C0615452) - 02/07/2020
			this.entity = entity;
			// Fim - Marcell Abreu (C0615452) - 02/07/2020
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
			// Início - Marcell Abreu (C0615452) - 02/07/2020
			this.entity = entity;
			// Fim - Marcell Abreu (C0615452) - 02/07/2020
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
			// Início - Marcell Abreu (C0615452) - 02/07/2020
			this.entity = entity;
			// Fim - Marcell Abreu (C0615452) - 02/07/2020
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
			// Início - Marcell Abreu (C0615452) - 02/07/2020
			this.entity = entity;
			// Fim - Marcell Abreu (C0615452) - 02/07/2020
			var oFilter = [];

			//oFilter.push(new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"));

			this._dialogOpen("UserStatus", oEvent.getSource(), entity, oFilter);
		},

		/* Outros / Others */
		onFilterHelpPress: function (oEvent, entity) {
			this.inputId = oEvent.getSource().getId();
			// Início - Marcell Abreu (C0615452) - 02/07/2020
			this.entity = entity;
			// Fim - Marcell Abreu (C0615452) - 02/07/2020
			this._dialogOpen(this._refineId(this.inputId), oEvent.getSource(), entity);
		},

		_dialogOpen: function (fragmentName, input, entity, arrayFilter) {
			var dialogName = this._getFragmentName(fragmentName),
				oModelFilter = this._getModelFilter();

			oModelFilter.setProperty("/currentOpenDialog", dialogName);

			this[dialogName] = sap.ui.xmlfragment("Provisioning.OM-Cockpit-ProvisioningDashboard.view.fragments_filter." + fragmentName, this);
			this.getView().addDependent(this[dialogName]);
			jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this[dialogName]);

			// Inicio - Raphael Barros (C0615451) - 17/07/2020 - Desabilitar aba de busca por ranges
			//this[dialogName].setSupportRanges(true);
			// Fim - Raphael Barros (C0615451) - 17/07/2020 - Desabilitar aba de busca por ranges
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
			// Fim - Gabriel Aquino (C0621885) - 09/11/2020 - Adequação da aplicação para padrão i18n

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
				// Início - Marcell Abreu (C0615452) - 02/07/2020
				// Desativação carga inicial da tabela de valores ao abrir popup
				/*if (oTable.bindRows) {
					oTable.setBusy(true);
					oTable.setThreshold(0);
					oTable.setEnableBusyIndicator(true);
					oTable.bindAggregation("rows", "/" + entity);

					var oBinding = oTable.getBinding("rows");
					oBinding.filter(arrayFilter);

					this._getModelFilter().setProperty("/currentFilter" + dialogName, arrayFilter);

					oTable.getBinding("rows").attachDataReceived(function () {
						this[dialogName].update();
					}.bind(this));
				}*/
				// Fim - Marcell Abreu (C0615452) - 02/07/2020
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
			// Início - Gabriel Aquino - (C0621885) - 20/11/2020 - Adequação do idioma nas requisições dos serviços de filtro.
			var serviceLanguage = this.getLanguageServices();
			// Fim - Gabriel Aquino - (C0621885) - 20/11/2020 - Adequação do idioma nas requisições dos serviços de filtro.
			// Fim - Raphael Barros (C0615451) - 17/07/2020 - Inclusão do centro nas Pesquisas de ajuda
			var centerWorkCenter = filterModel.getProperty("/CenterWorkCenter");
			var centerPlanningGroup = filterModel.getProperty("/CenterPlanningGroup");
			var locationCenter = filterModel.getProperty("/LocationCenter");
			var context = this;

			if (dialog === "WorkCenterDialog") {
				if (centerWorkCenter.length > 0) {
					// Início - Gabriel Aquino - (C0621885) - 20/11/2020 - Adequação do idioma nas requisições dos serviços de filtro.
					arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
					// Fim - Gabriel Aquino (C0621885) - 20/11/2020 - Adequação do idioma nas requisições dos serviços de filtro.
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

			//Inicio - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços
			if (dialog === "UserStatusDialog" || dialog === "UserStatusChartDialog" || dialog === "UserStatusListDialog") {
				arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
				// Início - Gabriel Aquino - C0621885 - 03/06/2022 - Resolução do bug Filtro status de usuário duplicando valores.
				arrayFilter.push(new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"));
				// Fim - Gabriel Aquino - C0621885 - 03/06/2022 - Resolução do bug Filtro status de usuário duplicando valores.
			}
			//Fim - Marcell Abreu - 03/02/2021 - Inclusão do filtro Language no consumo dos serviços

			if (dialog === "LocationInstallationDialog") {
				if (locationCenter.length > 0) {
					locationCenter.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("CentroLocalizacao", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
			}

			// Fim - Raphael Barros (C0615451) - 17/07/2020 - Inclusão do centro nas Pesquisas de ajuda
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
				// Início - Marcell Abreu (C0615452) - 02/07/2020
				if (oTable.bindRows) {
					oTable.bindAggregation("rows", "/" + this.entity);
				}
				// Fim - Marcell Abreu (C0615452) - 02/07/2020	
				var oBinding = oTable.getBinding("rows"),
					filterModel = this._getModelFilter();
				// Inicio - Barros Teste	
				var currentFilter = filterModel.getProperty("/currentFilter" + dialogName) === undefined ? [] : filterModel.getProperty(
						"/currentFilter" + dialogName),
					filters = arrayFilter.concat(currentFilter);
				/*if(dialogName !== "WorkCenterDialog"){
					var currentFilter = filterModel.getProperty("/currentFilter" + dialogName) === undefined ? [] : filterModel.getProperty(
						"/currentFilter" + dialogName);
					var filters = arrayFilter.concat(currentFilter);	
				}else{
					var filters = arrayFilter;
				}*/

				// Fim - Barros - teste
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
						subKey: itemSubKey // item.getCustomData()[0].getValue()["Property"]
					});
				}.bind(this));

				filterModel.setProperty("/" + property, arrayValues);

				filterModel.setProperty("/tokens" + property, oSelectedItem);

				// Inicio - Raphael Barros (C0615451) - 06/07/2020 - Remoção da lógica para limpar multinput de campos dependentes 
				if (this.filterChanged) {
					if ((property === "CenterPlanningGroup") && (arrayValues.length === 0)) {
						this.clearFilter();
					} else {
						this.filterChanged(property, arrayValues);
					}

				}
				// Fim - Raphael Barros (C0615451) - 06/07/2020 - Remoção da lógica para limpar multinput de campos dependentes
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
			// Inicio - Raphael Barros (C0615451) - 23/07/2020 -  Limpeza dos tokens de filtros dependentes (Task 87826)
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
					// Fim - Raphael Barros (C0615451) - 23/07/2020 -  Limpeza dos tokens de filtros dependentes (Task 87826)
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
				oVariantModel.setProperty("/VariantsProvisioningDashboard", aVariants);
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
				/* Raphael Barros - C0615451 - Inicio em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90450) */
				/*if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}
				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");*/
				if (!(oPersonalizationContainer.containsVariantSet("ProvisioningDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("ProvisioningDashboardVariants");
				}
				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("ProvisioningDashboardVariants");
				/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90450) */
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
				/* Raphael Barros - C0615451 - Inicio em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90450) */
				/*if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}
				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");*/
				if (!(oPersonalizationContainer.containsVariantSet("ProvisioningDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("ProvisioningDashboardVariants");
				}
				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("ProvisioningDashboardVariants");
				/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90450) */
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
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				MessageToast.show((this.getView().getModel("i18n").getResourceBundle().getText("msgNaoPoss")));
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				/* Raphael Barros - C0615451 - Inicio em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90450) */
				/*if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");*/
				if (!(oPersonalizationContainer.containsVariantSet("ProvisioningDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("ProvisioningDashboardVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("ProvisioningDashboardVariants");
				/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90450) */
				if (variant !== "*standard*") {
					oPersonalizationVariantSet.setCurrentVariantKey(variant);
				} else {
					oPersonalizationVariantSet.setCurrentVariantKey(null);
				}

				oPersonalizationContainer.save().fail(function () {
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					MessageToast.show((this.getView().getModel("i18n").getResourceBundle().getText("msgNaoPoss")));
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					fnCallback(false);
				}).done(function () {
					fnCallback(true);
				}.bind(this));
			}.bind(this));
		},

		renameVariants: function (aVariant, fnCallback) {
			var oPersonalizationVariantSet = {};
			this._oPersonalizationContainer.fail(function () {
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				MessageToast.show((this.getView().getModel("i18n").getResourceBundle().getText("msgNaoPoss")));
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				/* Raphael Barros - C0615451 - Inicio em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90450) */
				/*if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");*/
				if (!(oPersonalizationContainer.containsVariantSet("ProvisioningDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("ProvisioningDashboardVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("ProvisioningDashboardVariants");
				/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90450) */
				var variant;
				aVariant.forEach(function (avariant) {
					if (avariant.name) {
						variant = oPersonalizationVariantSet.getVariant(avariant.key);
						variant._oVariantName = avariant.name;
					}
				});

				oPersonalizationContainer.save().fail(function () {
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					MessageToast.show((this.getView().getModel("i18n").getResourceBundle().getText("msgNaoPoss")));
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					fnCallback(false);
				}).done(function () {
					fnCallback(true);
				}.bind(this));
			}.bind(this));
		},

		deleteVariants: function (aVariantKeys, fnCallback) {
			var oPersonalizationVariantSet = {};
			this._oPersonalizationContainer.fail(function () {
				// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				MessageToast.show((this.getView().getModel("i18n").getResourceBundle().getText("msgNaoPoss")));
				// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				/* Raphael Barros - C0615451 - Inicio em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90450) */
				/*if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");*/
				if (!(oPersonalizationContainer.containsVariantSet("ProvisioningDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("ProvisioningDashboardVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("ProvisioningDashboardVariants");
				/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90450) */
				for (var iCount = 0; iCount < aVariantKeys.length; iCount++) {
					if (aVariantKeys[iCount]) {
						oPersonalizationVariantSet.delVariant(aVariantKeys[iCount]);
					}
				}
				oPersonalizationContainer.save().fail(function () {
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					MessageToast.show((this.getView().getModel("i18n").getResourceBundle().getText("msgNaoPoss")));
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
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
				/* Raphael Barros - C0615451 - Inicio em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90450) */
				/*if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}

				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");*/
				if (!(oPersonalizationContainer.containsVariantSet("ProvisioningDashboardVariants"))) {
					oPersonalizationContainer.addVariantSet("ProvisioningDashboardVariants");
				}

				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("ProvisioningDashboardVariants");
				/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste nas variantes do dashboard (TASK 90450) */
				fnCallback(oPersonalizationVariantSet.getVariant(sVariantKey));
			});
		},

		// Início - Gabriel Aquino - (C0621885) - 20/11/2020 - Adequação das aplicações no padrão i18n.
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
		// Fim - Gabriel Aquino - (C0621885) - 20/11/2020 - Adequação das aplicações no padrão i18n.

		// Inicio- Raphael Barros (C0615451) - 23/07/2020 -  Limpeza dos tokens de filtros dependentes (Task 87826)
		updateTokens: function (tokens, entity, dialogName, fragmentName) {

			var listTokens = [],
				oModelColumns = this.getView().getModel("oColModel"),
				columnList = oModelColumns.getProperty("/" + entity),
				filterModel = this._getModelFilter(),
				tokensModel = filterModel.getProperty("/tokens" + fragmentName);

			if (tokensModel && tokensModel.length > 0) {

				this[dialogName] = sap.ui.xmlfragment("Provisioning.OM-Cockpit-ProvisioningDashboard.view.fragments_filter." + fragmentName, this);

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
		// Fim - Raphael Barros (C0615451) - 23/07/2020 -  Limpeza dos tokens de filtros dependentes (Task 87826)
		// Início - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem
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
		// Fim - Ricardo Ferreira - (C0622403) - 03/08/2021 - Inclusão do campo Tipo Ordem

		// Início - Gabriel Aquino - C0621885 - 20/09/2022 - Definindo valores default nos cards com status usuario.
		setDefaultUserStatus: function () {
			var oModel = this._getModelFilter(),
				token1 = {
					text: this.getView().getModel("i18n").getResourceBundle().getText("orderMaintenanceABERAGAR"),
					key: this.getView().getModel("i18n").getResourceBundle().getText("keyAGAR"),
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("keyAGAR"),
					editable: false
				},

				token2 = {
					text: this.getView().getModel("i18n").getResourceBundle().getText("orderMaintenanceAGMT"),
					key: this.getView().getModel("i18n").getResourceBundle().getText("keyAGMT"),
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("keyAGMT"),
					editable: false
				},

				token3 = {
					text: this.getView().getModel("i18n").getResourceBundle().getText("orderMaintenanceWaitingExternServices"),
					key: this.getView().getModel("i18n").getResourceBundle().getText("keyAGSE"),
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("keyAGSE"),
					editable: false
				},

				token4 = {
					text: this.getView().getModel("i18n").getResourceBundle().getText("orderMaintenanceWaitingWorkshop"),
					key: this.getView().getModel("i18n").getResourceBundle().getText("keyAGSI"),
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("keyAGSI"),
					editable: false
				},
				
				token5 = {
					text: this.getView().getModel("i18n").getResourceBundle().getText("orderMaintenanceAGAZ"),
					key: this.getView().getModel("i18n").getResourceBundle().getText("keyAGAZ"),
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("keyAGAZ"),
					editable: false
				},
				
				token6 = {
					text: this.getView().getModel("i18n").getResourceBundle().getText("orderMaintenanceAGOF"),
					key: this.getView().getModel("i18n").getResourceBundle().getText("keyAGOF"),
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("keyAGOF"),
					editable: false
				},
				
				token7 = {
					text: this.getView().getModel("i18n").getResourceBundle().getText("orderMaintenanceWaitingEngineering"),
					key: this.getView().getModel("i18n").getResourceBundle().getText("keyAGEN"),
					subKey: this.getView().getModel("i18n").getResourceBundle().getText("keyAGEN"),
					editable: false
				}

			oModel.setProperty("/UserStatus", [token1, token2, token3, token4, token5, token6, token7]);
			oModel.setProperty("/UserStatusList", [token1, token2, token3, token4, token5, token6, token7]);
			oModel.setProperty("/UserStatusChart", [token1, token2, token3, token4, token5, token6, token7]);
		},
		// Fim - Gabriel Aquino - C0621885 - 20/09/2022 - Definindo valores default nos cards com status usuario.

		//Início - Gabriel Aquino - C0621885 - 09/10/2024 - 
		getKeysTypeFromFilter: function (arrayFilter) {
				var arrayValues = [];
				if (arrayFilter !== "") {

					arrayFilter.forEach(function (item) {
						arrayValues.push(item);
					});
				}

				return arrayValues;
			}
			//Fim - Gabriel Aquino - C0621885 - 09/10/2024 - 

	});
});