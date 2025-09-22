sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller",
	"sap/ui/core/routing/History",
	"./Base",
	"./Formatter",
	"sap/m/MessageBox",
	"sap/m/MessageToast",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/core/Fragment",
	"sap/m/Token"
], function (JSONModel, Controller, History, Base, Formatter, MessageBox, MessageToast, Filter, FilterOperator, Fragment, Token) {
	"use strict";

	return Base.extend("NoteMaintenance.OM-Cockpit-NoteMaintenance.controller.Detail", {
		formatter: Formatter,

		onInit: function () {
			this.oOwnerComponent = this.getOwnerComponent();

			this.oRouter = this.oOwnerComponent.getRouter();
			this.oModel = this.oOwnerComponent.getModel();

			this.oRouter.getRoute("RouteDetailNoteMaintenance").attachPatternMatched(this._onOrderMaintenanceMatched, this);
			this.oRouter.getRoute("RouteOrderList").attachPatternMatched(this._onOrderMaintenanceMatched, this);
			this.oRouter.getRoute("RouteOrderDetail").attachPatternMatched(this._onOrderMaintenanceMatched, this);
			this.oRouter.getRoute("RouteOrderDetailDetailView").attachPatternMatched(this._onOrderMaintenanceMatchedDetailView, this, true); // Origem: NoteDetail or FillOrderDetail
		
			//this.oRouter.getRoute("RouteDetailOrderMaintenance").attachPatternMatched(this._onOrderMaintenanceMatched, this);
			//this.oRouter.getRoute("RouteFillOrderDetailMaintenance").attachPatternMatched(this._onOrderMaintenanceMatchedFillOrderDetailView, this);
		},

		/*_onOrderMaintenanceMatched: function (oEvent, editBool) {
			this.getView().setBusy(true);
			this._orderMaintenance = oEvent.getParameter("arguments").orderMaintenance || this.orderMaintenance || "0";
			this._noteMaintenance = oEvent.getParameter("arguments").noteMaintenance || this.noteMaintenance || "0";
			this._getOrderMaintenanceMatchedByCod(this._orderMaintenance);
		},*/
		
		//
		_onOrderMaintenanceMatched: function (oEvent) {
			this.getView().setBusy(true);
			this._orderMaintenance = oEvent.getParameter("arguments").orderMaintenance || this.orderMaintenance || "0";

			// Inicio - Raphael Barros - 22.12.2020 - Consumo de serviços apenas na abertura do detalhe
			var listItemPress;
			var oListItemPress = sap.ui.getCore().getModel("ListItemPress");
			var createSecudaryOrderPress;
			var oCreateSecudaryOrderPress = sap.ui.getCore().getModel("CreateSecudaryOrderPress");
			if (oListItemPress) {
				listItemPress = oListItemPress.getData();
				if (listItemPress) {
					this._getOrderMaintenanceMatchedByCod(this._orderMaintenance);
				} else {
					this.getView().setBusy(false);
				}
				oListItemPress.setData(null);
			} else {
				this.getView().setBusy(false);
			}
			//this._getOrderMaintenanceMatchedByCod(this._orderMaintenance);
			// Fim - Raphael Barros - 22.12.2020 - Consumo de serviços apenas na abertura do detalhe

		},
		//

		_onOrderMaintenanceMatchedDetailView: function (oEvent, editBool) {
			this.getView().setBusy(true);
			this._orderMaintenance = oEvent.getParameter("arguments").orderMaintenance || this.orderMaintenance || "0";
			this._noteMaintenance = oEvent.getParameter("arguments").noteMaintenance || this.noteMaintenance || "0";
			this._getOrderMaintenanceMatchedByCod(this._orderMaintenance);

			this.getView().getModel().setProperty("/editBool", editBool);
			this.returnView = "NoteDeailOrFillOrderDetail"; // Irá determinar para qual view irá retornar ao clicar no botão "Cancelar" 
		},

		// _getOrderMaintenanceMatchedByCod: function (orderMaintenance) {
		// 	if (orderMaintenance !== "0") {
		// 		//Inicio - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços
		// 		var serviceLanguage = this.getLanguageServices();
		// 		var orderKey = "Language='" + serviceLanguage + "',CodOrdem='" + orderMaintenance + "'";
		// 		//Fim - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços

		// 		var oModelECC = this.getView().getModel("oModelCockpitOM");
		// 		var oModelHANA = this.getView().getModel("oModelCockpitOM_BWHANA");
		// 		var sObjectPathECC = "/OrdemManutencaoSet('" + orderMaintenance + "')";
		// 		//Inicio - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços
		// 		//var sObjectPathHANA = "/OrdemManutencaoDetalheSet('" + orderMaintenance + "')";
		// 		var sObjectPathHANA = "/OrdemManutencaoDetalheSetT(" + orderKey + ")";
		// 		//Fim - Marcell Abreu - 27/01/2021 - Inclusão do idioma no consumo dos serviços
		// 		this._expandBusyOnOff(true);

		// 		var promiseGetOrderMaintenanceECC = this.promiseGetOrderMaintenanceECC(oModelECC, sObjectPathECC);
		// 		var promiseGetOrderMaintenanceHANA = this.promiseGetOrderMaintenanceHANA(oModelHANA, sObjectPathHANA);

		// 		var oViewModel;

		// 		Promise.all([promiseGetOrderMaintenanceECC, promiseGetOrderMaintenanceHANA]).then(
		// 			function (arrayObjct) { // success function
		// 				oViewModel = new JSONModel(arrayObjct[1]);

		// 				//Trocando alguns campos para as informações do ECC. Pois são propriedades que podem serem alteradas no backend e para não haver demora na atualização dos dados no Hana, já são pegas diretamente no ECC
		// 				oViewModel.setProperty("/DescOrdem", arrayObjct[0].DescOrdem);
		// 				oViewModel.setProperty("/TipoOrdem", arrayObjct[0].TipoOrdem);
		// 				oViewModel.setProperty("/TxtStatusSistema", arrayObjct[0].StatusSistema.replaceAll("-", " "));
		// 				oViewModel.setProperty("/TxtStatusUsuario", arrayObjct[0].StatusUsuario.replaceAll("-", " "));
		// 				oViewModel.setProperty("/CodNota", arrayObjct[0].CodNota);
  //                   	/* Ricardo Ferreira - C0622403 - Inicio 18/05/2022 - Descrição completa da Ordem. */
		// 				oViewModel.setProperty("/DescOrdemComp", arrayObjct[0].DescOrdemComp);
		// 				/* Ricardo Ferreira - C0622403 - Fim 18/05/2022 - Descrição completa da Ordem.*/
						
		// 				// Inicio - Gabriel Aquino - C0621885 - 17/04/2024 - Navegação após criação da ordem secundaria.
		// 				oViewModel.setProperty("/OrdemSuperior", arrayObjct[0].OrdemSuperior);
		// 				// Fim - Gabriel Aquino - C0621885 - 17/04/2024 - Navegação após criação da ordem secundaria.
						
		// 		    	// Inicio - 05/09/2022 - Marcell Abreu - Esquema de Status
		// 		     	oViewModel.setProperty("/EsquemaStatus", arrayObjct[0].EsquemaStatus);
		// 		    	// Fim - 05/09/2022 - Marcell Abreu - Esquema de Status
		// 				this.getView().setModel(oViewModel, "OrderMaintenanceDetail");

		// 				if (arrayObjct[0].CodNota !== "null" && arrayObjct[0].CodNota !== undefined && arrayObjct[0].CodNota !== "" && arrayObjct[0].CodNota !==
		// 					"0") {
		// 					this._getNoteMaintenanceDetailByCod(arrayObjct[0].CodNota);
		// 				}

		// 				this._getExpandFromOrderMaintenanceByCod(arrayObjct[0], oViewModel);
						
		// 				// Inicio - Gabriel Aquino - C0621885 - 17/04/2024 - Navegação após criação da ordem secundaria.
		// 				var arrayDependentes = oViewModel.getProperty("/expandProperty/OrdemManutencaoToOrdemDependentes");
		// 				var filtered = arrayDependentes.filter(function (elemento) {
		// 					return elemento.CodOrdemSuperior === oViewModel.getProperty("/CodOrdem");
		// 				});
		// 				oViewModel.setProperty("/expandProperty/OrdemManutencaoToOrdemDependentes", filtered);
		// 				// Fim - Gabriel Aquino - C0621885 - 17/04/2024 - Navegação após criação da ordem secundaria.

		// 				this.getView().setBusy(false);
		// 			}.bind(this),
		// 			function (sObjectPath) { // error function
		// 				if (sObjectPath.includes("OrdemManutencaoSet")) { // ECC promise error
		// 					promiseGetOrderMaintenanceHANA.then(function (objct) {
		// 						oViewModel = new JSONModel(objct);

		// 						this.getView().setModel(oViewModel, "OrderMaintenanceDetail");

		// 						if (arrayObjct[0].CodNota !== "null" && arrayObjct[0].CodNota !== undefined && arrayObjct[0].CodNota !== "" && arrayObjct[0]
		// 							.CodNota !==
		// 							"0") {
		// 							this._getNoteMaintenanceDetailByCod(arrayObjct[0].CodNota);
		// 						}

		// 						this._getExpandFromOrderMaintenanceByCod(arrayObjct, oViewModel);

		// 						this.getView().setBusy(false);
		// 					}.bind(this));
		// 				} else { // HANA promise error
		// 					promiseGetOrderMaintenanceECC.then(function (objct) {
		// 						oViewModel = new JSONModel(objct);

		// 						//Trocando alguns campos para as informações do ECC. Pois são propriedades que podem serem alteradas no backend e para não haver demora na atualização dos dados no Hana, já são pegas diretamente no ECC
		// 						oViewModel.setProperty("/DescOrdem", objct.DescOrdem);
		// 						oViewModel.setProperty("/TipoOrdem", objct.TipoOrdem);
		// 						oViewModel.setProperty("/TxtStatusSistema", objct.StatusSistema.replaceAll("-", " "));
		// 						oViewModel.setProperty("/TxtStatusUsuario", objct.StatusUsuario.replaceAll("-", " "));
		// 						oViewModel.setProperty("/CodNota", objct.CodNota);
								
		// 						// Inicio- Gabriel Aquino - C0621885 - 17/04/2024 - Navegação após criação da ordem secundaria.
		// 						oViewModel.setProperty("/OrdemSuperior", objct.OrdemSuperior);
		// 						// Fim - Gabriel Aquino - C0621885 - 17/04/2024 - Navegação após criação da ordem secundaria.

		// 						this.getView().setModel(oViewModel, "OrderMaintenanceDetail");

		// 						if (objct.CodNota !== "null" && objct.CodNota !== undefined && objct.CodNota !== "" && objct
		// 							.CodNota !==
		// 							"0") {
		// 							this._getNoteMaintenanceDetailByCod(objct.CodNota);
		// 						}

		// 						this._getExpandFromOrderMaintenanceByCod(objct, oViewModel);

		// 						this.getView().setBusy(false);
		// 					}.bind(this));
		// 				}
		// 			}.bind(this));
		// 	} else {
		// 		this.getView().setBusy(false);
		// 	}
		// },
		
		// Início - Gabriel Aquino - C0621885 - 17/04/2024 - Navegação após criação da ordem secundaria.
		_getOrderMaintenanceMatchedByCod: function (orderMaintenance, navEdit) {

			if (orderMaintenance !== "0") {
				var oModelECC = this.getView().getModel("oModelCockpitOM");
				var oModelHANA = this.getView().getModel("oModelCockpitOM_BWHANA");

				// Inicio - Marcell Abreu - 22/01/2020 - Adequação do padrão de navegação considerando o idioma
				var str = orderMaintenance;
				var regExp = /CodOrdem=([^&]*)/;
				var matches = regExp.exec(str);
				var orderHana = orderMaintenance;
				var orderEcc = 0;
				var serviceLanguage = this.getLanguageServices();

				if (matches) {
					var order = matches[1].replaceAll("'", "");
					this._orderMaintenance = parseInt(order);
					orderEcc = matches[1];
				} else {
					orderHana = "Language='" + serviceLanguage + "', CodOrdem='" + orderMaintenance + "'";
					orderEcc = "'" + orderMaintenance + "'";
				}

				//var sObjectPathECC = "/OrdemManutencaoSet('" + orderMaintenance + "')";
				var sObjectPathECC = "/OrdemManutencaoSet(" + orderEcc + ")";
				//var sObjectPathHANA = "/OrdemManutencaoDetalheSet('" + orderMaintenance + "')";
				var sObjectPathHANA = "/OrdemManutencaoDetalheSetT(" + orderHana + ")";
				// Fim - Marcell Abreu - 22/01/2020 - Adequação do padrão de navegação considerando o idioma

				this._expandBusyOnOff(true);

				var promiseGetOrderMaintenanceECC = this.promiseGetOrderMaintenanceECC(oModelECC, sObjectPathECC);
				var promiseGetOrderMaintenanceHANA = this.promiseGetOrderMaintenanceHANA(oModelHANA, sObjectPathHANA);

				var oViewModel;

				Promise.all([promiseGetOrderMaintenanceECC, promiseGetOrderMaintenanceHANA]).then(
					function (arrayObjct) { // success function
						oViewModel = new JSONModel(arrayObjct[1]);

						//Trocando alguns campos para as informações do ECC. Pois são propriedades que podem serem alteradas no backend e para não haver demora na atualização dos dados no Hana, já são pegas diretamente no ECC
						oViewModel.setProperty("/DescOrdem", arrayObjct[0].DescOrdem);
						oViewModel.setProperty("/TipoOrdem", arrayObjct[0].TipoOrdem);
						oViewModel.setProperty("/TxtStatusSistema", arrayObjct[0].StatusSistema.replaceAll("-", " "));
						oViewModel.setProperty("/TxtStatusUsuario", arrayObjct[0].StatusUsuario.replaceAll("-", " "));
						oViewModel.setProperty("/CodNota", arrayObjct[0].CodNota);
						
                    	oViewModel.setProperty("/DescOrdemComp", arrayObjct[0].DescOrdemComp);
						// Inicio - 05/09/2022 - Marcell Abreu - Esquema de Status
						oViewModel.setProperty("/EsquemaStatus", arrayObjct[0].EsquemaStatus);
						// Fim - 05/09/2022 - Marcell Abreu - Esquema de Status
						

						oViewModel.setProperty("/DescOrdemComp", arrayObjct[0].DescOrdemComp);
						// Inicio - 16/08/2022 - Ricardo Ferreira - Navegação após criação da ordem secundaria.
						oViewModel.setProperty("/OrdemSuperior", arrayObjct[0].OrdemSuperior);
						// Fim - 16/08/2022 - Ricardo Ferreira - Navegação após criação da ordem secundaria.
						// Inicio - 05/09/2022 - Marcell Abreu - Esquema de Status
						oViewModel.setProperty("/EsquemaStatus", arrayObjct[0].EsquemaStatus);
						// Fim - 05/09/2022 - Marcell Abreu - Esquema de Status

						this.getView().setModel(oViewModel, "OrderMaintenanceDetail");
						/* Raphael Barros - C0615451 - Inicio em 09.06.2020 - Identificador de risco no header do detalhe */
						//this.setRiskIndicator();
						/* Raphael Barros - C0615451 - Fim em 09.06.2020 - Identificador de risco no header do detalhe */
						//if (arrayObjct[0].CodNota !== "null" && arrayObjct[0].CodNota !== undefined && arrayObjct[0].CodNota !== "" && arrayObjct[0].CodNota !==
						//	"0") {
							this._getNoteMaintenanceDetailByCod(arrayObjct[0].CodNota);
						//}

						this._getExpandFromOrderMaintenanceByCod(arrayObjct[0], oViewModel);

						var arrayDependentes = oViewModel.getProperty("/expandProperty/OrdemManutencaoToOrdemDependentes");
						var filtered = arrayDependentes.filter(function (elemento) {
							return elemento.CodOrdemSuperior === oViewModel.getProperty("/CodOrdem");
						});
						oViewModel.setProperty("/expandProperty/OrdemManutencaoToOrdemDependentes", filtered);

						this.getView().setBusy(false);
					}.bind(this),
					function (sObjectPath) { // error function
						if (sObjectPath.includes("OrdemManutencaoSetT")) { // ECC promise error
							promiseGetOrderMaintenanceHANA.then(function (objct) {
								oViewModel = new JSONModel(objct);

								this.getView().setModel(oViewModel, "OrderMaintenanceDetail");
								/* Raphael Barros - C0615451 - Inicio em 09.06.2020 - Identificador de risco no header do detalhe */
								//this.setRiskIndicator();
								/* Raphael Barros - C0615451 - Fim em 09.06.2020 - Identificador de risco no header do detalhe */
							//	if (arrayObjct[0].CodNota !== "null" && arrayObjct[0].CodNota !== undefined && arrayObjct[0].CodNota !== "" && arrayObjct[0]
								//	.CodNota !==
							//		"0") {
									this._getNoteMaintenanceDetailByCod(arrayObjct[0].CodNota);
							//	}

								this._getExpandFromOrderMaintenanceByCod(arrayObjct, oViewModel);

								this.getView().setBusy(false);
							}.bind(this));
						} else { // HANA promise error
							promiseGetOrderMaintenanceECC.then(function (objct) {
								oViewModel = new JSONModel(objct);

								//Trocando alguns campos para as informações do ECC. Pois são propriedades que podem serem alteradas no backend e para não haver demora na atualização dos dados no Hana, já são pegas diretamente no ECC
								oViewModel.setProperty("/DescOrdem", objct.DescOrdem);
								oViewModel.setProperty("/TipoOrdem", objct.TipoOrdem);
								oViewModel.setProperty("/TxtStatusSistema", objct.StatusSistema.replaceAll("-", " "));
								oViewModel.setProperty("/TxtStatusUsuario", objct.StatusUsuario.replaceAll("-", " "));
								oViewModel.setProperty("/CodNota", objct.CodNota);

								this.getView().setModel(oViewModel, "OrderMaintenanceDetail");

							//	if (objct.CodNota !== "null" && objct.CodNota !== undefined && objct.CodNota !== "" && objct
							//		.CodNota !==
							//		"0") {
									this._getNoteMaintenanceDetailByCod(objct.CodNota);
							//	}

								this._getExpandFromOrderMaintenanceByCod(objct, oViewModel);

								this.getView().setBusy(false);
							}.bind(this));
						}
					}.bind(this));
			} else {
				this.getView().setBusy(false);
			}
		},
		// Fim - Gabriel Aquino - C0621885 - 17/04/2024 - Navegação após criação da ordem secundaria.
		
		//
		/*setRiskIndicator: function () {
			var orderDetail = this.getView().getModel("OrderMaintenanceDetail");
			if (orderDetail) {
				var riskIndicator = this.getView().byId("riskIndicator");
				if (riskIndicator.aCustomStyleClasses) {
					riskIndicator.removeStyleClass(riskIndicator.aCustomStyleClasses[0]);
				}
				var risk = Formatter.riskHighlightFormatter(orderDetail.oData.RiscoCMA);
				riskIndicator.addStyleClass(risk);

			}
		},*/
		//
		
		promiseGetOrderMaintenanceHANA: function (oModel, sObjectPath) {
			return new Promise(function (resolved, rejected) {
				oModel.read(sObjectPath, {
					method: "GET",
					success: function (oData) {
						resolved(oData);
					}.bind(this),
					error: function (response) {
						rejected(sObjectPath);
					}
				}, this);
			}.bind(this));
		},

		promiseGetOrderMaintenanceECC: function (oModel, sObjectPath) {
			return new Promise(function (resolved, rejected) {
				oModel.read(sObjectPath, {
					method: "GET",
					urlParameters: {
					//	"$expand": "OrdemManutencaoToOrdemOrdenacao,OrdemManutencaoToOrdemComponente,OrdemManutencaoToOrdemOperacao,OrdemManutencaoToOrdemMap"
					"$expand": "OrdemManutencaoToOrdemOrdenacao,OrdemManutencaoToOrdemComponente,OrdemManutencaoToOrdemOperacao,OrdemManutencaoToOrdemMap,OrdemManutencaoToOrdemDependentes,OrdemManutencaoToOrdemPTS,OrdemManutencaoToOrdemPTSControl,OrdemManutencaoToOrdemPTSOperacao,OrdemManutencaoToOrdemPtsART,OrdemManutencaoToOrdemPtsPRO"
					},
					success: function (oData) {
						resolved(oData);
					}.bind(this),
					error: function (response) {
						rejected(sObjectPath);
					}
				}, this);
			}.bind(this));
		},

		_handleMessageBoxError: function (sMessage, sMessageBoxType) {
			MessageBox[sMessageBoxType](sMessage, {
				actions: [MessageBox.Action.OK],
				onClose: function (oAction) {
					if (oAction === MessageBox.Action.OK) {
						this.handleCloseNavToDetail();
					}
				}.bind(this)
			});
		},

		onPressEditOrder: function () {
			var oNextUIState = "";

			this.getOwnerComponent().getHelper().then(function (oHelper) {
				oNextUIState = oHelper.getNextUIState(3);
				this.oRouter.navTo("RouteFillOrderDetailOrderDetailView", {
					layout: oNextUIState.layout,
					order: this._orderMaintenance
				});
			}.bind(this));
		},

		_structureCleaner: function (oData) {
			//This method remove from expand property the atribute 'Results' from list structure.
			// Example:       data: { results: [ {a:1}, {b:2} ] }      =>    data: { [ {a:1}, {b:2} ] }
			
			//Início - Gabriel Aquino - C0621885 - 10/01/2024 - Correção de arro de sintaxe.
			//var data = {...oData};
			var data = Object.assign({}, oData); 
			//Fim - Gabriel Aquino - C0621885 - 10/01/2024 - Correção de arro de sintaxe.
			
			if (oData.OrdemManutencaoToOrdemOrdenacao === undefined || oData.OrdemManutencaoToOrdemOrdenacao.length === 0 || oData.OrdemManutencaoToOrdemOrdenacao
				.results.length === 0) {
				data.OrdemManutencaoToOrdemOrdenacao = [];
			} else {
				data.OrdemManutencaoToOrdemOrdenacao = oData.OrdemManutencaoToOrdemOrdenacao.results;
			}

			if (oData.OrdemManutencaoToOrdemComponente === undefined || oData.OrdemManutencaoToOrdemComponente.length === 0 || oData.OrdemManutencaoToOrdemComponente
				.results.length === 0) {
				data.OrdemManutencaoToOrdemComponente = [];
			} else {
				data.OrdemManutencaoToOrdemComponente = oData.OrdemManutencaoToOrdemComponente.results;
			}

			if (oData.OrdemManutencaoToOrdemOperacao === undefined || oData.OrdemManutencaoToOrdemOperacao.length === 0 || oData.OrdemManutencaoToOrdemOperacao
				.results.length === 0) {
				data.OrdemManutencaoToOrdemOperacao = [];
			} else {
				data.OrdemManutencaoToOrdemOperacao = oData.OrdemManutencaoToOrdemOperacao.results;
			}

			if (oData.OrdemManutencaoToOrdemMap === undefined || oData.OrdemManutencaoToOrdemMap.length === 0 || oData.OrdemManutencaoToOrdemMap
				.results.length === 0) {
				data.OrdemManutencaoToOrdemMap = [];
			} else {
				data.OrdemManutencaoToOrdemMap = oData.OrdemManutencaoToOrdemMap.results;
			}
			
			// Inicio - Gabriel Aquino - C0621885 - 17/04/2024 - Navegação para ordens dependentes
			if (oData.OrdemManutencaoToOrdemDependentes === undefined || oData.OrdemManutencaoToOrdemDependentes.length === 0 || oData.OrdemManutencaoToOrdemDependentes
				.results.length === 0) {
				data.OrdemManutencaoToOrdemDependentes = [];
			} else {
				data.OrdemManutencaoToOrdemDependentes = oData.OrdemManutencaoToOrdemDependentes.results;
			}
			// Fim - Gabriel Aquino - C0621885 - 17/04/2024 - Navegação para ordens dependentes
			
				// Inicio - Ricardo Ferreira - C0622403 - 05/01/2022 - Pts checkbox art e pro
			if (oData.OrdemManutencaoToOrdemPTS === undefined || oData.OrdemManutencaoToOrdemPTS.length === 0 || oData.OrdemManutencaoToOrdemPTS
				.results.length === 0) {
				data.OrdemManutencaoToOrdemPTS = [];
			} else {
				data.OrdemManutencaoToOrdemPTS = oData.OrdemManutencaoToOrdemPTS.results;
			}
			if (oData.OrdemManutencaoToOrdemPTSControl === undefined || oData.OrdemManutencaoToOrdemPTSControl.length === 0 || oData.OrdemManutencaoToOrdemPTSControl
				.results.length === 0) {
				data.OrdemManutencaoToOrdemPTSControl = [];
			} else {
				data.OrdemManutencaoToOrdemPTSControl = oData.OrdemManutencaoToOrdemPTSControl.results;
			}
			if (oData.OrdemManutencaoToOrdemPtsART === undefined || oData.OrdemManutencaoToOrdemPtsART.length === 0 || oData.OrdemManutencaoToOrdemPtsART
				.results.length === 0) {
				data.OrdemManutencaoToOrdemPtsART = [];
			} else {
				data.OrdemManutencaoToOrdemPtsART = oData.OrdemManutencaoToOrdemPtsART.results;
			}
			if (oData.OrdemManutencaoToOrdemPtsPRO === undefined || oData.OrdemManutencaoToOrdemPtsPRO.length === 0 || oData.OrdemManutencaoToOrdemPtsPRO
				.results.length === 0) {
				data.OrdemManutencaoToOrdemPtsPRO = [];
			} else {
				data.OrdemManutencaoToOrdemPtsPRO = oData.OrdemManutencaoToOrdemPtsPRO.results;
			}
			// Fim - Ricardo Ferreira - C0622403 - 05/01/2022 - Pts checkbox art e pro

			return data;
		},

		_getNoteMaintenanceDetailByCod: function (codNote) {
			var oModel = this.getView().getModel("oModelCockpitOM_BWHANA");

			//Inicio - Marcell Abreu - 12/02/2021 - Inclusão do idioma no consumo dos serviços
			//var sObjectPath = "/NotaManutencaoSet('" + codNote + "')";
			var serviceLanguage = this.getLanguageServices();
			var sObjectPath = "/NotaManutencaoSetT(Language='" + serviceLanguage + "', CodNota='" + 
			codNote + "')";
			//Fim - Marcell Abreu - 12/02/2021 - Inclusão do idioma no consumo dos serviços
			
			//Início - Gabriel Aquino - C0621885 - 26/04/2024 - Limpando detalhes da nota caso navegação para ordens secundárias.
			//Ordens Secundárias não possuem Notas associadas.
			this.getView().setModel(oModel, "NoteMaintenanceDetail", null); 
			//Fim - Gabriel Aquino - C0621885 - 26/04/2024 - Limpando detalhes da nota caso navegação para ordens secundárias.

			oModel.read(sObjectPath, {
				method: "GET",
				success: function (oData) {
					var oViewModel = new JSONModel(oData);
					this.getView().setModel(oViewModel, "NoteMaintenanceDetail");
					this.getView().setBusy(false);
				}.bind(this)
			}, this);
		},

		_getExpandFromOrderMaintenanceByCod: function (oData, oViewModel) {
			// Inicio - Gabriel Aquino - C0621885 - 17/04/2024 - Navegação para ordens dependentes
			// Inicio - Ricardo Ferreira - C0622403 - 05/01/2022 - Pts checkbox art e pro
			var auxObj = {
				"OrdemManutencaoToOrdemOrdenacao": oData.OrdemManutencaoToOrdemOrdenacao,
				"OrdemManutencaoToOrdemComponente": oData.OrdemManutencaoToOrdemComponente,
				"OrdemManutencaoToOrdemOperacao": oData.OrdemManutencaoToOrdemOperacao,
				"OrdemManutencaoToOrdemMap": oData.OrdemManutencaoToOrdemMap,
				"OrdemManutencaoToOrdemDependentes": oData.OrdemManutencaoToOrdemDependentes,
				"OrdemManutencaoToOrdemPTS": oData.OrdemManutencaoToOrdemPTS,
				"OrdemManutencaoToOrdemPTSControl": oData.OrdemManutencaoToOrdemPTSControl,
				"OrdemManutencaoToOrdemPTSOperacao": oData.OrdemManutencaoToOrdemPTSOperacao,
				"OrdemManutencaoToOrdemPtsART": oData.OrdemManutencaoToOrdemPtsART,
				"OrdemManutencaoToOrdemPtsPRO": oData.OrdemManutencaoToOrdemPtsPRO
			};
			// Fim - Ricardo Ferreira - C0622403 - 05/01/2022 - Pts checkbox art e pro
			// Fim - Gabriel Aquino - C0621885 - 17/04/2024 - Navegação para ordens dependentes

			var data = this._structureCleaner(auxObj);
	// Inicio - C0622403 - Ricardo Magno - 05/01/2022 - Pts na tela de detalhes
			var aSelectedItems = data.OrdemManutencaoToOrdemPTS.filter(function (item) {
				return item.Ativo === true;
			});

			data.OrdemManutencaoToOrdemOperacaoPts = [];
			data.selectedItems = aSelectedItems;
			//Fim - C0622403 - Ricardo Magno - 05/01/2022 - Pts na tela de detalhes
			
			oViewModel.setProperty("/expandProperty", data);

			this._expandBusyOnOff(false);
		},

		_expandBusyOnOff: function (bool) {
			this.getView().byId("operationTable").setBusy(bool);
			this.getView().byId("ordenacoesTable").setBusy(bool);
			this.getView().byId("meioAuxProdTable").setBusy(bool);
			this.getView().byId("componentesTable").setBusy(bool);
		},

		// Botão liberar ordem
		onPressReleaseOrder: function () {
			this._handleMessageBoxOpenReleaseOrder(
				// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				this.getView().getModel("i18n").getResourceBundle().getText("msgBoxOpenReleaseOrder01") + "(" + this._orderMaintenance + ")?",
				"information");
			// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.

		},

		_handleMessageBoxOpenReleaseOrder: function (sMessage, sMessageBoxType) {
			MessageBox[sMessageBoxType](sMessage, {
				actions: [MessageBox.Action.YES, MessageBox.Action.NO],
				onClose: function (oAction) {
					if (oAction === MessageBox.Action.YES) {
						this.releaseOrder();
					}
				}.bind(this)
			});
		},

		releaseOrder: function () {
			this.getView().setBusy(true);
			var oModelECC = this.getView().getModel("oModelCockpitOM");

			oModelECC.callFunction("/LiberarOrdem", {
				"method": "POST",
				urlParameters: {
					"CodOrdem": this._orderMaintenance
				},
				success: function (oData, response) { // callback function for success
					this._getOrderMaintenanceMatchedByCod(this._orderMaintenance); // Atualiza o detalhe da ordem

					this.getView().setBusy(false);
					// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow100"));
					// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				}.bind(this),
				error: function (oError) { // callback function for error
					this.getView().setBusy(false);
					// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
					MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxError100"));
					// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				}.bind(this)
			});
		},

		// Botão mudar status
		onPressChangeOrderStatus: function () {
			var dialogName = "dialogChangeOrderStatus",
				oModelOrder = this.getView().getModel("OrderMaintenanceDetail"),
				arrayStatus = oModelOrder.getProperty("/TxtStatusUsuario").split(" "),
				oModelFilter = this.getView().getModel("filterOrder"),
				listTokens = "",
				listObjTokens = [];

			oModelFilter.setProperty("/currentOpenDialog", dialogName);

			this[dialogName] = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments.changeStatusValueHelp", this);
			this.getView().addDependent(this[dialogName]);
			jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this[dialogName]);

			//Inicio - Marcell Abreu - 12/02/2021 - Inclusão do idioma no consumo dos serviços
			var serviceLanguage = this.getLanguageServices();
			// Inicio - Clayton Pereira (C0634188) - 19/04/2022 - Ajuste para Alteração de Status do Usuario
			var esquemaStatus = oModelOrder.getProperty("/EsquemaStatus");
			if (esquemaStatus) {
				var arrayFilter = [new Filter("EsquemaStatus", FilterOperator.EQ, esquemaStatus), new Filter("Language", FilterOperator.EQ,
					serviceLanguage)];
			} else {
				//	var arrayFilter = [new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"), new Filter("EsquemaStatus", FilterOperator.EQ,	"YPMCOR")];
				var arrayFilter = [new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"), new Filter("EsquemaStatus", FilterOperator.EQ,
					"YPMCOR"), new Filter("Language", FilterOperator.EQ, serviceLanguage)];
				//Fim - Marcell Abreu - 12/02/2021 - Inclusão do idioma no consumo dos serviços
			}
			// Fim - Clayton Pereira (C0634188) - 19/04/2022 - Ajuste para Alteração de Status do Usuario
			
			this._buildDialogTable(dialogName, "FiltroStatusUsuarioOrdSet", arrayFilter);

			var promise = this.getStatusOnECCPromise(arrayStatus, arrayFilter);

			promise.then(function (param) {
				listTokens = param.results.map(function (status) {
					listObjTokens.push(status);

					return new Token({
						key: status.EsquemaStatus + status.StatusUsuario,
						text: status.DescStatusUsuario + " (" + status.TxtStatusUsuario + ")",
						editable: false
					});
				});

				// oModelOrder.setProperty("/listObjTokens", listObjTokens);
				this.listObjTokens = listObjTokens;

				this[dialogName].setTokens(listTokens);

				this[dialogName].update();
				this[dialogName].open();
			}.bind(this));
		},
		
		// Início - Gabriel Aquino - C0621885 - 15/04/2024 - Habilitando botões de Não Executar e Encerrar Tecnicamente.
		onPressNaoExecutarOrdem: function () { //Boatão Não Executar

			if (!this.justifyNOEXECset) {
				this.justifyNOEXECset = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments.justifyNoExec", this);
				this.getView().addDependent(this.justifyNOEXECset);
			}
			this.justifyNOEXECset.open(); //Abre Pop-up de Justificativa.
		},

		checkServiceNaoExecutarOrdem: function () {
			this.getView().setBusy(true);
			var oModelECC = this.getView().getModel("oModelCockpitOM");
			var justText = this.getView().getModel().getProperty("/justifyNOEXEC");

			oModelECC.callFunction("/NaoExecutarOrdem", {
				"method": "POST",
				urlParameters: {
					"CodOrdem": this._orderMaintenance,
					"Justify": justText
				},

				success: function () {
					this.getView().setBusy(false);
					this._getOrderMaintenanceMatchedByCod(this._orderMaintenance); //Atualiza a Ordem com os novos Status.
					MessageBox.success(this.getView().getModel("i18n").getResourceBundle().getText("sucessoOrdemNaoExec"));
				}.bind(this),

				error: function (oError) { // callback function for error
					if ((JSON.parse(oError.responseText).error.message.value) === "NEED_JUST.") {
						var orderCode = this._orderCode;
						this.getView().getModel().setProperty("/orderCode", orderCode);

						jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this.justifyNOEXECset);

					} else {
						this.getView().setBusy(false);
						MessageBox.error(JSON.parse(oError.responseText).error.message.value); //Mensagem de erro do serviço.
					}
				}.bind(this)
			});
		},

		onPressEncerrarOrdemTecnicamente: function () { //Botão Encerrar Tecnicamente
			//Pop-up de Confirmação
			MessageBox.confirm((this.getView().getModel("i18n").getResourceBundle().getText("marcarOrdEnceTec")), {
				actions: [MessageBox.Action.YES, MessageBox.Action.NO],

				onClose: function (sAction) {
					if (sAction === MessageBox.Action.YES) { //Se SIM, segue o processo.

						this.getView().setBusy(true);
						var oModelECC = this.getView().getModel("oModelCockpitOM");

						oModelECC.callFunction("/EncerrarOrdemTecnicamente", {
							"method": "POST",
							urlParameters: {
								"CodOrdem": this._orderMaintenance
							},

							success: function () {
								this.getView().setBusy(false);
								this._getOrderMaintenanceMatchedByCod(this._orderMaintenance); //Atualiza a Ordem com os novos Status.
								MessageBox.success(this.getView().getModel("i18n").getResourceBundle().getText("sucessoOrdemEnceTec"));
							}.bind(this),

							error: function (oError) {
								this.getView().setBusy(false);
								MessageBox.error(JSON.parse(oError.responseText).error.message.value); //Mensagem de erro do serviço.
							}.bind(this),
						});
					}
				}.bind(this)
			});
		},

		onPressOKJustifyNoExec: function () { //Botão Ok da pop-up de Justificativa Não Executar.
			var oModel = this.getView().getModel();
			var justText = this.getView().getModel().getProperty("/justifyNOEXEC");
			if (justText) {
				if (justText.trim().length > 0) {
					this.checkServiceNaoExecutarOrdem(this.arrayStatus, justText);
					this.justifyNOEXECset.close();

				} else {
					//Check caso campo da justificativa estiver vazio.
					oModel.setProperty("/justifyNOEXECState", sap.ui.core.ValueState.Error);
					oModel.setProperty("/justifyNOEXECText",
						this.getView().getModel("i18n").getResourceBundle().getText("campoObrigatorio"));
				}
			} else {
				//Check caso campo da justificativa estiver vazio.
				oModel.setProperty("/justifyNOEXECState", sap.ui.core.ValueState.Error);
				oModel.setProperty("/justifyNOEXECText",
					this.getView().getModel("i18n").getResourceBundle().getText("campoObrigatorio"));
			}
		},

		onPressCancelJustifyNoExec: function (oEvent) { //Botão Cancelar da pop-up de Justificativa Não Executar.
			this.justifyNOEXECset.close();
		},
		// Fim - Gabriel Aquino - C0621885 - 15/04/2024 - Habilitando botões de Não Executar e Encerrar Tecnicamente.

		_buildDialogTable: function (dialogName, entity, arrayFilter) {
			var oModel = this.getView().getModel("oModelCockpitOM_BWHANA"),
				oModelColumns = this.getView().getModel("oColModel"),
				colsModel = new JSONModel(),

				// Inicio - Gabriel Aquino (C0621885) - 19/02/2021 - Adequação da aplicação para padrão i18n.
				oModelTranslate = oModelColumns;
			var columnEntity = oModelColumns.getProperty("/" + entity);
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			for (var i = 0; i < columnEntity.length; i++) {
				if (columnEntity[i].label) {
					columnEntity[i].label = i18nModel.getText(columnEntity[i].label);
				}
			}
			oModelTranslate.setProperty("/cols", columnEntity);
			// Fim - Gabriel Aquino (C0621885) - 19/02/2021 - Adequação da aplicação para padrão i18n.

			this[dialogName].getTableAsync().then(function (oTable) {
				//	var columnList = oModelColumns.getProperty("/" + entity);
				//Inicio - Gabriel Aquino (C0621885) - 19/02/2021 - Adequação da aplicação para padrão i18n.
				var columnList = oModelTranslate.getProperty("/" + entity);
				//Fim - Gabriel Aquino (C0621885) - 19/02/2021 - Adequação da aplicação para padrão i18n.

				oTable.setModel(oModel);

				oTable.setEnableSelectAll(false);

				//Na hora de setar a model "columns" na table, é necessário que a propriedade do data do JsonModel, tenha o nome "cols".
				colsModel.setProperty("/cols", oModelColumns.getProperty("/" + entity));

				oTable.setModel(colsModel, "columns");

				if (oTable.bindRows) {
					oTable.setBusy(true);
					oTable.setThreshold(0);
					oTable.setEnableBusyIndicator(true);
					oTable.bindAggregation("rows", "/" + entity);

					var oBinding = oTable.getBinding("rows");
					oBinding.filter(arrayFilter);

					this.getView().getModel("filterOrder").setProperty("/currentFilter" + dialogName, arrayFilter);

					oTable.getBinding("rows").attachDataReceived(function (teste) {
						this[dialogName].update();
						oTable.setBusy(false);
					}.bind(this));
				}
			}.bind(this));
		},

		_handleValueHelpSearch: function (oEvent, paramFilter) {
			var sValue = oEvent.getParameter("value"),
				oFilter = new Filter(paramFilter, FilterOperator.Contains, sValue);

			oEvent.getSource().getBinding("items").filter([oFilter]);
		},

		onFilterBarSearch: function (oEvent) {
			var filterModel = this.getView().getModel("filterOrder");
			var dialog = filterModel.getProperty("/currentOpenDialog");
			var filters = oEvent.getParameters().selectionSet;
			var arrayFilter = [];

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
				var oBinding = oTable.getBinding("rows"),
					filterModel = this.getView().getModel("filterOrder"),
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

		onPressCloseDialog: function () {
			var filterModel = this.getView().getModel("filterOrder");
			var dialog = filterModel.getProperty("/currentOpenDialog");
			this[dialog].close();
		},

		_handleChangeStatusValueHelpSelected: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("tokens"),
				oSelectedItemSubKeys = oEvent.getSource().getKeys() === undefined ? "" : oEvent.getSource().getKeys()[0].split(";");

			if (oSelectedItem) {
				var aux = [],
					aux2 = [],
					arrayValues = [];

				oSelectedItem.forEach(function (item) {
					if (item.getCustomData()[0]) {
						var obj = item.getCustomData()[0].getProperty("value");

						if (parseInt(obj.TxtStatusUsuario) > 0) {
							aux.push(item);
						}

						arrayValues.push({
							"CodOrdem": this._orderMaintenance,
							"Status": obj.StatusUsuario,
							"StatusIndividual": obj.TxtStatusUsuario,
							"Esquema": obj.EsquemaStatus
						});
					} else {
						var oModelOrder = this.getView().getModel("OrderMaintenanceDetail");
						// var listObjTokens = oModelOrder.getProperty("/listObjTokens");
						var listObjTokens = this.listObjTokens;

						var index = listObjTokens.findIndex(function (objToken) {
							return item.getKey() === objToken.StatusUsuarioID
						});

						if (parseInt(listObjTokens[index].TxtStatusUsuario) > 0) {
							aux.push(item);
						}

						arrayValues.push({
							"CodOrdem": this._orderMaintenance,
							"Status": listObjTokens[index].StatusUsuario,
							"StatusIndividual": listObjTokens[index].TxtStatusUsuario,
							"Esquema": listObjTokens[index].EsquemaStatus
						});
					}
				}.bind(this));

				if (aux.length <= 1) { // O Usuário pode selecionar apenas 1 status numerado. A regra é a propriedade NumeroStatus > 0
					var oModelOrder = this.getView().getModel("OrderMaintenanceDetail"),
						arrayStatus = oModelOrder.getProperty("/TxtStatusUsuario").split(" "),
						// Início - Raphael Barros (C0615451) - 25.02.2021 - Remoção de status hard code
						i18nModel = this.getView().getModel("i18n").getResourceBundle(),
						validationArray = [i18nModel.getText("statusUserEXEC"), i18nModel.getText("statusUserENCR"), i18nModel.getText("statusUserVPTS"),
							i18nModel.getText("statusUserATCR"), i18nModel.getText("statusUserABCO"), i18nModel.getText("statusUserCRCO"), i18nModel.getText(
								"statusUserENCO"), i18nModel.getText("statusUserEVCO"), i18nModel.getText("statusUserEXCO"), i18nModel.getText(
								"statusUserFNCO")
						];
					// Fim - Raphael Barros (C0615451) - 25.02.2021 - Remoção de status hard code
					var auxObj = {
						"validationArray": validationArray,
						"arrayStatus": arrayStatus,
						"arrayValues": arrayValues.map(function (item) {
							return item.StatusIndividual;
						})
					};

					var validateValues = arrayStatus.filter(function (item) { // Seleciona os status que a ordem possui e que não podem ser alterados
						return this.validationArray.indexOf(item) >= 0;
					}.bind(auxObj));

					var auxValidateRemovedValues = validateValues.filter(function (item) { // Seleciona os status que foram removidos incorretamente e que vieram na ordem
						return this.arrayValues.indexOf(item) < 0;
					}.bind(auxObj));

					var validateNewValues = auxObj.arrayValues.filter(function (item) { // Seleciona os novos status selecionados pelo usuário
						return this.indexOf(item) < 0;
					}.bind(arrayStatus));

					var auxValidateNewValues = validateNewValues.filter(function (item) { // Seleciona os novos status selecionados pelo usuário que não podem ser alterados
						return this.indexOf(item) >= 0;
					}.bind(validationArray));

					if (auxValidateRemovedValues.length === 0 && auxValidateNewValues.length === 0) { // Nenhum status restrito foi alterado
						this._handleMessageBoxOpen(
							// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
							this.getView().getModel("i18n").getResourceBundle().getText("msgBoxOpen01") + "(" + this._orderMaintenance + ")?",
							"information",
							// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
							arrayValues);
					} else {
						var auxText = "";

						if (auxValidateRemovedValues.length === 1) { // Usuário removeu um status privado
							auxText +=
								// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
								this.getView().getModel("i18n").getResourceBundle().getText("auxTextNaoSeraRemovStatus") + auxValidateRemovedValues + "\r\n";
							// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.

						} else if (auxValidateRemovedValues.length > 1) {
							auxText +=
								// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
								this.getView().getModel("i18n").getResourceBundle().getText("auxTextNaoSeraoRemovStatus") + auxValidateRemovedValues + "\r\n";
							// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.

						}

						if (auxValidateNewValues.length === 1) { // Usuário adicionou um status privado
							auxText +=
								// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
								this.getView().getModel("i18n").getResourceBundle().getText("auxTextNaoSeraAdcStatus") + auxValidateNewValues + "\r\n";
							// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.

						} else if (auxValidateNewValues.length > 1) {
							auxText +=
								// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
								this.getView().getModel("i18n").getResourceBundle().getText("auxTextNaoSeraoAdcStatus") + auxValidateNewValues + "\r\n";
							// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.

						}

						this._handleMessageBoxOpen(auxText +
							// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
							"\r\n" + this.getView().getModel("i18n").getResourceBundle().getText("msgBoxOpen02") + "(" + this._orderMaintenance + ")?",
							"information",
							// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
							arrayValues, auxValidateRemovedValues, auxValidateNewValues);
					}
				} else {
					// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow101"));
					// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				}
			} else {
				// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow102"));
				// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
			}
		},

		_handleMessageBoxOpen: function (sMessage, sMessageBoxType, arrayStatus, auxValidateRemovedValues = [], auxValidateNewValues = []) {
			MessageBox[sMessageBoxType](sMessage, {
				actions: [MessageBox.Action.YES, MessageBox.Action.NO],
				onClose: function (oAction) {
					this.dialogChangeOrderStatus.setBusy(true);

					if (oAction === MessageBox.Action.YES) {
						if (auxValidateNewValues.length > 0) {
							arrayStatus = arrayStatus.filter(function (item) { // Remove da lista os status que não podem ser inseridos
								return this.indexOf(item.StatusIndividual) < 0;
							}.bind(auxValidateNewValues));
						}

						if (auxValidateRemovedValues.length > 0) {
							var oModelOrder = this.getView().getModel("OrderMaintenanceDetail");
							// var listObjTokens = oModelOrder.getProperty("/listObjTokens"); // Tokens que vieram na ordem e foram carregados na lista antes da interação com o usuário
							var listObjTokens = this.listObjTokens; // Tokens que vieram na ordem e foram carregados na lista antes da interação com o usuário
							var codOrder = oModelOrder.getProperty("/CodOrdem"); // Tokens que vieram na ordem e foram carregados na lista antes da interação com o usuário

							var aux = listObjTokens.filter(function (objToken) { // Recupera os status removidos incorretamente
								return this.indexOf(objToken.TxtStatusUsuario) >= 0;
							}.bind(auxValidateRemovedValues));

							aux = aux.map(function (item) { // Transforma os status no padrão correto a ser enviado para o backend
								return {
									"CodOrdem": codOrder,
									"Status": item.StatusUsuario,
									"StatusIndividual": item.TxtStatusUsuario,
									"Esquema": item.EsquemaStatus
								};
							});

							arrayStatus = arrayStatus.concat(aux); // Adiciona-os novamente a lista
						}

						this.changeOrderStatus(arrayStatus);
					} else {
						this.dialogChangeOrderStatus.setBusy(false);
					}
				}.bind(this)
			});
		},

		changeOrderStatus: function (arrayStatus, justText) {
			this.getView().setBusy(true);
			var oModelECC = this.getView().getModel("oModelCockpitOM"); // Model do ECC
			// Início - Gabriel Aquino - C0621885 - 11/04/2022 - Inserindo linha faltante.
			this.arrayStatus = arrayStatus;
			// Fim - Gabriel Aquino - C0621885 - 11/04/2022 - Inserindo linha faltante.
			var oEntry = {
				// Início - Gabriel Aquino - C0621885 - 22/02/2022 - Backlog 435297 / Task 436734.
				"JustifyCanc": justText,
				// Fim - Gabriel Aquino - C0621885 - 22/02/2022 - Backlog 435297 / Task 436734.
				"CodOrdem": this._orderMaintenance.toString(),
				"StatusCabToStatusItem": arrayStatus
			};

			oModelECC.create("/StatusUsuarioCabSet", oEntry, {
				"method": "POST",
				success: function (oData, response) { // callback function for success
					this._getOrderMaintenanceMatchedByCod(this._orderMaintenance); // Atualiza a ordem com os novos status

					// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow103"));
					// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
					// this.dialogChangeOrderStatus.setBusy(false);
					// this.getView().setBusy(false);
					this.onPressCloseDialog();
					// Inicio - Gabriel Aquino C0621885 - 15/04/2024 - Alteração do Status de Usuario
					this.onPressCloseDialogChangeUserStatus();
					// Fim - Gabriel Aquino C0621885 - 15/04/2024 - Alteração do Status de Usuario
				}.bind(this),
				error: function (oError) { // callback function for error
					// Início - Gabriel Aquino - C0621885 - 22/02/2022 - Justificativa para Status de Usuário CANC.
					if ((JSON.parse(oError.responseText).error.message.value) === "NEED_JUST.") {
						var orderCode = this._orderCode;
						this.getView().getModel().setProperty("/orderCode", orderCode);

						jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this.statusCANCset);

						if (!this.statusCANCset) {
							this.statusCANCset = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments.justifyCancelStatus",
								this);
							this.getView().addDependent(this.statusCANCset);
						}
						this.statusCANCset.open();

						this.dialogChangeOrderStatus.setBusy(false);
						this.getView().setBusy(false);
					} else {
						this.dialogChangeOrderStatus.setBusy(false);
						this.getView().setBusy(false);
						MessageBox.error(JSON.parse(oError.responseText).error.message.value); // Recupera mensagem de erro do serviço.
					}
					// Fim - Gabriel Aquino - C0621885 - 22/02/2022 - Justificativa para Status de Usuário CANC.
				}.bind(this)
			});
		},

		getStatusOnECCPromise: function (arrayStatus, arrayFilter = []) {
			return new Promise(function (resolved, rejected) {
				var oModelECC = this.getView().getModel("oModelCockpitOM_BWHANA");

				if (arrayStatus && arrayStatus.length > 0) {
					var sObjectPath = "/FiltroStatusUsuarioOrdSet";

					var filters = arrayStatus.map(function (item) {
						return new Filter("TxtStatusUsuarioFilter", FilterOperator.EQ, item.toLowerCase());
					});

					if (arrayFilter.length > 0) {
						filters = filters.concat(arrayFilter);
					}

					oModelECC.read(sObjectPath, {
						method: "GET",
						filters: filters,
						success: function (oData) {
							resolved(oData);
						}.bind(this),
						error: function () {
							rejected("");
						}
					});
				} else {
					rejected("");
				}
			}.bind(this));
		},
		
		handleLongTextPopoverPress: function (oEvent) {
			var oCtx = oEvent.getSource().getBindingContext("OrderMaintenanceDetail"),
				oModelOrderMaintenanceCreated = this.getView().getModel("OrderMaintenanceDetail"),
				obj = oModelOrderMaintenanceCreated.getProperty(oCtx.sPath),
				oControl = oEvent.getSource(),
				oView = this.getView();
				
			this._pPopover = Fragment.load({
				id: oView.getId(),
				name: "NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments.longText",
				controller: this
			}).then(function (oPopover) {
				oView.addDependent(oPopover);
				
				if (!obj.DescricaoLonga && obj.status !== "edited") {
					this.loadLongText(obj);
				}
				
				oPopover.attachAfterClose(function() {
					this.handleCloseLongText();
				}, this);
				
				return oPopover;
			}.bind(this));
				
			this._pPopover.then(function(oPopover) {
				oPopover.bindElement({"path": oCtx.getPath(), "model": "jModelOrderMaintenanceCreated"});
				oPopover.openBy(oControl);
			});
		},

		handleFullScreen: function () {
			var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/endColumn/fullScreen");
			this.oRouter.navTo("RouteOrderDetail", {
				layout: sNextLayout,
				noteMaintenance: this._noteMaintenance,
				orderMaintenance: this._orderMaintenance
			});
		},

		handleExitFullScreen: function () {
			if (this.returnView === "NoteDeailOrFillOrderDetail") {
				var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/endColumn/exitFullScreen");
				this.oRouter.navTo("RouteDetailNoteMaintenance", {
					layout: sNextLayout,
					noteMaintenance: this._noteMaintenance
				});
			} else {
				var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/midColumn/exitFullScreen");
				this.oRouter.navTo("RouteOrderDetail", {
					layout: sNextLayout,
					noteMaintenance: this._noteMaintenance,
					orderMaintenance: this._orderMaintenance
				});
			}
		},

		handleClose: function () {
			if (this.returnView === "NoteDeailOrFillOrderDetail") {
				var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/endColumn/closeColumn");
				this.oRouter.navTo("RouteDetailNoteMaintenance", {
					layout: sNextLayout,
					noteMaintenance: this._noteMaintenance
				});
			} else {
				var oHistory = History.getInstance();
				var sPreviousHash = oHistory.getPreviousHash();

				if (sPreviousHash !== undefined) {
					window.history.go(-1);
				} else {
					var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
					oRouter.navTo("RouteOrderList", {
						layout: sNextLayout,
						noteMaintenance: this._noteMaintenance
					});
				}
			}
		},

		handleCloseNavToDetail: function () {
			var oNextUIState;

			this.getOwnerComponent().getHelper().then(function (oHelper) {
				oNextUIState = oHelper.getNextUIState(0);
				this.oRouter.navTo("RouteDetailNoteMaintenance", {
					layout: oNextUIState.layout,
					noteMaintenance: this._noteMaintenance
				});
			}.bind(this));
		},
		
		//
		onExit: function () {
			// this.oRouter.getRoute("RouteListOrderMaintenance").detachPatternMatched(this._onOrderMaintenanceMatched, this);
			this.oRouter.getRoute("RouteOrderDetail").detachPatternMatched(this._onOrderMaintenanceMatched, this);
		},
		//
		
		// Início - Gabriel Aquino - C0621885 - 02/02/2022 - Backlog 435297 / Task 436734 - Justificativa para Status de Usuário CANC.
		onPressOK: function () { // Botão Ok da pop-up de justificativa.
			var oModel = this.getView().getModel();
			var justText = this.getView().getModel().getProperty("/justifyStatusCanc");
			if (justText) {
				if (justText.trim().length > 0) {
					this.changeOrderStatus(this.arrayStatus, justText);
					this.statusCANCset.close();
					this.dialogChangeOrderStatus.close();

				} else {
					//Check caso campo da justificativa estiver vazio.
					oModel.setProperty("/justifyStatusCancState", sap.ui.core.ValueState.Error);
					oModel.setProperty("/justifyStatusCancText",
						this.getView().getModel("i18n").getResourceBundle().getText("campoObrigatorio"));
				}
			} else {
				oModel.setProperty("/justifyStatusCancState", sap.ui.core.ValueState.Error);
				oModel.setProperty("/justifyStatusCancText",
					this.getView().getModel("i18n").getResourceBundle().getText("campoObrigatorio"));
			}
		},

		onPressCancel: function (oEvent) { // Botão Cancelar da pop-up de justificativa.
				this.statusCANCset.close();
			},
			// Fim - Gabriel Aquino - C0621885 - 02/02/2022 - Backlog 435297 / Task 436734 - Justificativa para Status de Usuário CANC.
	/* Ricardo Ferreira - C0622403 - Inicio 18/05/2022 - Descrição completa da Ordem. */
		onDescCompDialogPress: function () {
			var valueText = this.getView().getModel("OrderMaintenanceDetail").getProperty("/DescOrdemComp");
			valueText = valueText.replaceAll("\\n","\n");
			if (!this.oDefaultMessageDialog) {
				this.oDefaultMessageDialog = new sap.m.Dialog({
					type: sap.m.DialogType.Message,
					title: this.getView().getModel("i18n").getResourceBundle().getText("descOrdemCompleta"),
					content: new sap.m.TextArea({ growing: true, value: valueText}),
					resizable:true,
					beginButton: new sap.m.Button({
						type: sap.m.ButtonType.Emphasized,
						text: "OK",
						press: function () {
							this.oDefaultMessageDialog.close();
							this.oDefaultMessageDialog.destroy();
							this.oDefaultMessageDialog = null;
						}.bind(this)
					})
				});
			}
		
			this.oDefaultMessageDialog.open();
		},
		/* Ricardo Ferreira - C0622403 - Fim 18/05/2022 - Descrição completa da Ordem. */
// Inicio - C0622403 - Ricardo Magno - 05/01/2022 - Pts na tela de detalhes
		onSelectionChangePTS: function (oEvent) {
			var oModelOrder = this.getView().getModel("OrderMaintenanceDetail");
			var aItems = [];
			const selectedItems = oEvent.getSource().getSelectedItems();
			selectedItems.forEach(function (item) {
				var context = item.getBindingContext();
				var oSelected = oModelOrder.getProperty(item.getBindingContextPath());
				aItems.push(oSelected);
			});
			oModelOrder.setProperty("/expandProperty/selectedItems", aItems);
			this.byId("ptscombobox").getBinding("items").refresh();
		},
		onChangePTSCurrent: function (oEvent) {
				var arrayOperacoes = [];
				var oModelOrder = this.getView().getModel("OrderMaintenanceDetail");
				var oDataExpandProperty = oModelOrder.getData().expandProperty;
				const selectedItem = oEvent.getSource().getSelectedKey();
				var aOperations = oDataExpandProperty.OrdemManutencaoToOrdemOperacao;
				var relacaoOperacoesPts = oDataExpandProperty.OrdemManutencaoToOrdemPTSOperacao.results;
				aOperations.forEach(function (item) {
					var aAtivo = relacaoOperacoesPts.find(function (relation) {
						return relation.VORNR === item.Operacao && relation.PTSID === selectedItem;
					});
					//item.Ativo = false;
					if (aAtivo !== undefined) {
						arrayOperacoes.push(item);
					}
				});
				//oModelOrder.setProperty("/expandProperty/OrdemManutencaoToOrdemOperacaoPts", aOperations);
				oModelOrder.setProperty("/expandProperty/OrdemManutencaoToOrdemOperacaoPts", arrayOperacoes);
				this.byId("operationPTS").getBinding("items").refresh();
			},
			// Fim - C0622403 - Ricardo Magno - 05/01/2022 - Pts na tela de detalhes
			
		// Inicio - Gabriel Aquino C0621885 - 15/04/2024 - Alteração do Status de Usuario
		onPressCloseDialogChangeUserStatus: function (oEvent) {
			var dialogName = "dialogChangeOrderStatus";
			this[dialogName].close();
			this[dialogName].destroy();
			this[dialogName] = null;
		},
		// Fim - Gabriel Aquino C0621885 - 15/04/2024 - Alteração do Status de Usuario
		
		// início - Gabriel Aquino C0621885 - 15/04/2024 - Alteração do Status de Usuario
			filterForUserStatusChangeNonNumeric: function () {
			var oModelOrder = this.getView().getModel("OrderMaintenanceDetail")
			var serviceLanguage = this.getLanguageServices();
			// Inicio - Clayton Pereira (C0634188) - 19/04/2022 - Ajuste para Alteração de Status do Usuario
			var esquemaStatus = oModelOrder.getProperty("/EsquemaStatus");
			if (esquemaStatus) {
				var arrayFilter = [new Filter("EsquemaStatus", FilterOperator.EQ, esquemaStatus), new Filter("Language", FilterOperator.EQ,
					serviceLanguage)];
				var arrayFilterStatusUsuario = [new Filter("StatusUsuario", FilterOperator.NE, "E0001"), new Filter("StatusUsuario",
						FilterOperator.NE, "E0002"),
					new Filter("StatusUsuario", FilterOperator.NE, "E0003"), new Filter("StatusUsuario", FilterOperator.NE, "E0004")
				];
				var andArrayFilterStatusUsuario = new Filter({
					filters: arrayFilterStatusUsuario,
					and: true
				});
				arrayFilter.push(andArrayFilterStatusUsuario);
			} else {
				//	var arrayFilter = [new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"), new Filter("EsquemaStatus", FilterOperator.EQ,	"YPMCOR")];
				var arrayFilter = [new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"), new Filter("EsquemaStatus", FilterOperator.EQ,
					"YPMCOR"), new Filter("Language", FilterOperator.EQ, serviceLanguage)];
				var arrayFilterStatusUsuario = [new Filter("StatusUsuario", FilterOperator.NE, "E0001"), new Filter("StatusUsuario",
						FilterOperator.NE, "E0002"),
					new Filter("StatusUsuario", FilterOperator.NE, "E0003"), new Filter("StatusUsuario", FilterOperator.NE, "E0004")
				];
				var andArrayFilterStatusUsuario = new Filter({
					filters: arrayFilterStatusUsuario,
					and: true
				});
				arrayFilter.push(andArrayFilterStatusUsuario);
				// Fim - Gabriel Aquino (C0621885) - 19/02/2021 - Inclusão do idioma no consumo do serviço.
			}
			return arrayFilter;
		},
		// Fim - Gabriel Aquino C0621885 - 15/04/2024 - Alteração do Status de Usuario
		
	// Inicio - Gabriel Aquino C0621885 - 15/04/2024 - Alteração do Status de Usuario
	filterForUserStatusChangeNumeric: function () {
	var oModelOrder = this.getView().getModel("OrderMaintenanceDetail")
	var serviceLanguage = this.getLanguageServices();
	// Inicio - Clayton Pereira (C0634188) - 19/04/2022 - Ajuste para Alteração de Status do Usuario
	var esquemaStatus = oModelOrder.getProperty("/EsquemaStatus");
	if (esquemaStatus) {
		var arrayFilter = [new Filter("EsquemaStatus", FilterOperator.EQ, esquemaStatus), new Filter("Language", FilterOperator.EQ,
				serviceLanguage),
			new Filter({
				filters: [new Filter("StatusUsuario", FilterOperator.EQ, "E0001"), new Filter("StatusUsuario", FilterOperator.EQ, "E0002"),
					new Filter("StatusUsuario", FilterOperator.EQ, "E0003"), new Filter("StatusUsuario", FilterOperator.EQ, "E0004")
				],
				and: false
			})
		];
	} else {
		var arrayFilter = [new Filter("EsquemaStatus", FilterOperator.EQ, esquemaStatus), new Filter("Language", FilterOperator.EQ,
				serviceLanguage),
			new Filter({
				filters: [new Filter("StatusUsuario", FilterOperator.EQ, "E0001"), new Filter("StatusUsuario", FilterOperator.EQ, "E0002"),
					new Filter("StatusUsuario", FilterOperator.EQ, "E0003"), new Filter("StatusUsuario", FilterOperator.EQ, "E0004")
				],
				and: false
			})
		];
	}
	return arrayFilter;
},
	onPressChangeOrderStatusTables: function () {
		var dialogName = "dialogChangeOrderStatus",
			oModelOrder = this.getView().getModel("OrderMaintenanceDetail"),
			arrayStatus = oModelOrder.getProperty("/TxtStatusUsuario").split(" "),
			oModelFilter = this.getView().getModel("filterOrder"),
			listTokens = "",
			listObjTokens = [],
			oModelOrderBwHana = this.getView().getModel("oModelCockpitOM_BWHANA");

		oModelFilter.setProperty("/currentOpenDialog", dialogName);
		var oStatusOrderModel = new JSONModel({});
		this.getView().setModel(oStatusOrderModel, "ChangeStatusOrderMaintenanceDetail");

		// this[dialogName] = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments.changeStatusValueHelp", this);
		this[dialogName] = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments.changeStatusOrderValueHelp",
			this);
		this[dialogName].escapeHandler = function () {
			this[dialogName].close();
			this[dialogName].destroy();
			this[dialogName] = null;
		}.bind(this);
		this.getView().addDependent(this[dialogName]);

		jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this[dialogName]);

		var arrayFilter = this.filterForUserStatusChange();
		this[dialogName].open();

		var promise = this.getStatusOnECCPromise(arrayStatus, arrayFilter);

		var promiseGetStatusOnECC = this.getStatusOnECCPromise(arrayStatus, arrayFilter);

		var arrayFiltersNumeric = this.filterForUserStatusChangeNumeric();
		var promiseGetStatusBwHanaNumeric = this.getStatusBwHanaPromise(arrayStatus, arrayFiltersNumeric);

		var arrayFiltersNonNumeric = this.filterForUserStatusChangeNonNumeric();
		var promiseGetStatusBwHanaNonNumeric = this.getStatusBwHanaPromise(arrayStatus, arrayFiltersNonNumeric);
		//var oStatusModel;
		this[dialogName].setBusy(true);

		Promise.all([promiseGetStatusOnECC, promiseGetStatusBwHanaNumeric, promiseGetStatusBwHanaNonNumeric]).then(
			function (arrayObjct) { // success function
				var listTxtStatusUsuario = [];
				var listObjTokens = [];
				var listTokens = arrayObjct[0].results.map(function (status) {
					listTxtStatusUsuario.push(status.TxtStatusUsuario);
					listObjTokens.push(status);
					return new Token({
						key: status.EsquemaStatus + status.StatusUsuario,
						text: status.DescStatusUsuario + " (" + status.TxtStatusUsuario + ")",
						editable: false
					});
				});
				oStatusOrderModel.setProperty("/NumericFiltroStatusUsuarioOrdSet", arrayObjct[1].results);
				oStatusOrderModel.setProperty("/NonNumericFiltroStatusUsuarioOrdSet", arrayObjct[2].results);
				var oNumericTable = sap.ui.getCore().byId("idUserStatusChangeNumericTable");
				var oTable = sap.ui.getCore().byId("idUserStatusChangeNonNumericTable");
				oNumericTable.getItems().forEach(function (item) {
					var spath = item.getBindingContextPath();
					var obj = oStatusOrderModel.getProperty(spath);
					if (listTxtStatusUsuario.indexOf(obj.TxtStatusUsuario) !== -1) {
						oNumericTable.setSelectedItem(item, true);
					}
				});
				oTable.getItems().forEach(function (item) {
					var spath = item.getBindingContextPath();
					var obj = oStatusOrderModel.getProperty(spath);
					if (listTxtStatusUsuario.indexOf(obj.TxtStatusUsuario) !== -1) {
						oTable.setSelectedItem(item, true);
					}
				});
				this[dialogName].setBusy(false);
			}.bind(this),
			function (sObjectPath) { // error function
				if (sObjectPath.includes("FiltroStatusUsuarioOrdSet")) { // ECC promise error
					promiseGetStatusBwHanaNumeric.then(function (objct) {
						oStatusOrderModel.setProperty("/NumericFiltroStatusUsuarioOrdSet", objct.results);
					}.bind(this));
					promiseGetStatusBwHanaNonNumeric.then(function (objct) {
						oStatusOrderModel.setProperty("/NonNumericFiltroStatusUsuarioOrdSet", objct.results);
						this[dialogName].setBusy(false);
					}.bind(this));
				} else {
					promiseGetStatusOnECC.then(function (objct) {
						//oViewModel = new JSONModel(objct);
						this[dialogName].setBusy(false);
					}.bind(this));
				}
			}.bind(this));
	},
	_handleChangeStatusOrderValueHelpSelected: function (oEvent) {
		// Inicio - C0622403 - Ricardo Magno - 08/02/2023 - Alteração do Status de Usuario
		var arrayFiltersNumeric = this.filterForUserStatusChangeNumeric();
		var oNumericTable = sap.ui.getCore().byId("idUserStatusChangeNumericTable");

		var arrayFilters = this.filterForUserStatusChangeNonNumeric();
		var oTable = sap.ui.getCore().byId("idUserStatusChangeNonNumericTable");
		if (oNumericTable.getSelectedItems()) {
			var aux = [],
				aux2 = [],
				arrayValues = [];

			oNumericTable.getSelectedItems().forEach(function (item) {
				var spath = item.getBindingContextPath();
				var obj = this.getView().getModel("ChangeStatusOrderMaintenanceDetail").getProperty(spath);

				if (parseInt(obj.TxtStatusUsuario) > 0) {
					aux.push(item);
				}

				arrayValues.push({
					"CodOrdem": this._orderMaintenance.toString(),
					"Status": obj.StatusUsuario,
					"StatusIndividual": obj.TxtStatusUsuario,
					"Esquema": obj.EsquemaStatus
				});
			}.bind(this));

			if (oTable.getSelectedItems()) {

				oTable.getSelectedItems().forEach(function (item) {
					var spath = item.getBindingContextPath();
					var obj = this.getView().getModel("ChangeStatusOrderMaintenanceDetail").getProperty(spath);

					if (parseInt(obj.TxtStatusUsuario) > 0) {
						aux.push(item);
					}

					arrayValues.push({
						"CodOrdem": this._orderMaintenance.toString(),
						"Status": obj.StatusUsuario,
						"StatusIndividual": obj.TxtStatusUsuario,
						"Esquema": obj.EsquemaStatus
					});

				}.bind(this));
				// Fim - C0622403 - Ricardo Magno - 08/02/2023 - Alteração do Status de Usuario
				if (aux.length <= 1) { // O Usuário pode selecionar apenas 1 status numerado. A regra é a propriedade NumeroStatus > 0
					var oModelOrder = this.getView().getModel("OrderMaintenanceDetail"),
						arrayStatus = oModelOrder.getProperty("/TxtStatusUsuario").split(" "),
						// Início - Raphael Barros (C0615451) - 25.02.2021 - Remoção de status hard code
						i18nModel = this.getView().getModel("i18n").getResourceBundle(),
						validationArray = [i18nModel.getText("statusUserEXEC"), i18nModel.getText("statusUserENCR"), i18nModel.getText(
								"statusUserVPTS"),
							i18nModel.getText("statusUserATCR"), i18nModel.getText("statusUserABCO"), i18nModel.getText("statusUserCRCO"), i18nModel.getText(
								"statusUserENCO"), i18nModel.getText("statusUserEVCO"), i18nModel.getText("statusUserEXCO"), i18nModel.getText(
								"statusUserFNCO")
						];
					// Fim - Raphael Barros (C0615451) - 25.02.2021 - Remoção de status hard code

					var auxObj = {
						"validationArray": validationArray,
						"arrayStatus": arrayStatus,
						"arrayValues": arrayValues.map(function (item) {
							return item.StatusIndividual;
						})
					};

					var validateValues = arrayStatus.filter(function (item) { // Seleciona os status que a ordem possui e que não podem ser alterados
						return this.validationArray.indexOf(item) >= 0;
					}.bind(auxObj));

					var auxValidateRemovedValues = validateValues.filter(function (item) { // Seleciona os status que foram removidos incorretamente e que vieram na ordem
						return this.arrayValues.indexOf(item) < 0;
					}.bind(auxObj));

					var validateNewValues = auxObj.arrayValues.filter(function (item) { // Seleciona os novos status selecionados pelo usuário
						return this.indexOf(item) < 0;
					}.bind(arrayStatus));

					var auxValidateNewValues = validateNewValues.filter(function (item) { // Seleciona os novos status selecionados pelo usuário que não podem ser alterados
						return this.indexOf(item) >= 0;
					}.bind(validationArray));

					if (auxValidateRemovedValues.length === 0 && auxValidateNewValues.length === 0) { // Nenhum status restrito foi alterado
						this._handleMessageBoxOpen(
							// Início - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
							this.getView().getModel("i18n").getResourceBundle().getText("confAlterStatUsuOrd") + "(" + this._orderMaintenance + ")?",
							"information", arrayValues);
						// Fim - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
					} else {
						var auxText = "";

						if (auxValidateRemovedValues.length === 1) { // Usuário removeu um status privado
							auxText +=
								// Início - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
								this.getView().getModel("i18n").getResourceBundle().getText("naoSeraRemovStat") + auxValidateRemovedValues + "\r\n";
							// Fim - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
						} else if (auxValidateRemovedValues.length > 1) {
							auxText +=
								// Início - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
								this.getView().getModel("i18n").getResourceBundle().getText("naoSeraoRemovStat") + auxValidateRemovedValues + "\r\n";
							// Fim - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
						}

						if (auxValidateNewValues.length === 1) { // Usuário adicionou um status privado
							auxText +=
								// Início - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
								this.getView().getModel("i18n").getResourceBundle().getText("naoSeraAddStat") + auxValidateNewValues + "\r\n";
							// Fim - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
						} else if (auxValidateNewValues.length > 1) {
							auxText +=
								// Início - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
								this.getView().getModel("i18n").getResourceBundle().getText("naoSeraoAddStat") + auxValidateNewValues + "\r\n";
							// Fim - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
						}

						// Início - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
						this._handleMessageBoxOpen(auxText + "\r\n" +
							this.getView().getModel("i18n").getResourceBundle().getText("pergunta1") + "(" + this._orderMaintenance + ")?",
							"information",
							arrayValues, auxValidateRemovedValues, auxValidateNewValues);
						// Fim - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
					}
				} else {
					// Início - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow3"));
					// Fim - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
				}
			} else {
				// Início - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow4"));
				// Fim - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
			}
		} else {
			// Início - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
			MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow3"));
			// Fim - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
		}
	},
	filterForUserStatusChange: function () {
		var oModelOrder = this.getView().getModel("OrderMaintenanceDetail")

		// Início - Gabriel Aquino (C0621885) - 19/02/2021 - Inclusão do idioma no consumo do serviço.
		var serviceLanguage = this.getLanguageServices();
		// Inicio - Clayton Pereira (C0634188) - 19/04/2022 - Ajuste para Alteração de Status do Usuario
		var esquemaStatus = oModelOrder.getProperty("/EsquemaStatus");
		if (esquemaStatus) {
			var arrayFilter = [new Filter("EsquemaStatus", FilterOperator.EQ, esquemaStatus), new Filter("Language", FilterOperator.EQ,
				serviceLanguage)];
		} else {
			//	var arrayFilter = [new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"), new Filter("EsquemaStatus", FilterOperator.EQ,	"YPMCOR")];
			var arrayFilter = [new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"), new Filter("EsquemaStatus", FilterOperator.EQ,
				"YPMCOR"), new Filter("Language", FilterOperator.EQ, serviceLanguage)];
			// Fim - Gabriel Aquino (C0621885) - 19/02/2021 - Inclusão do idioma no consumo do serviço.
		}
		// Fim - Clayton Pereira (C0634188) - 19/04/2022 - Ajuste para Alteração de Status do Usuario
		return arrayFilter;
	},
	getStatusBwHanaPromise: function (arrayStatus, arrayFilter = []) {
		return new Promise(function (resolved, rejected) {
			var oModelECC = this.getView().getModel("oModelCockpitOM_BWHANA");
			var serviceLanguage = this.getLanguageServices();

			//if (arrayStatus && arrayStatus.length > 0) {
			var sObjectPath = "/FiltroStatusUsuarioOrdSet";

			var filters = arrayStatus.map(function (item) {
				return new Filter("Language", FilterOperator.EQ, serviceLanguage);
			});

			if (arrayFilter.length > 0) {
				filters = filters.concat(arrayFilter);
			}

			oModelECC.read(sObjectPath, {
				method: "GET",
				filters: filters,
				success: function (oData) {
					resolved(oData);
				}.bind(this),
				error: function () {
					rejected("");
				}
			});
		}.bind(this));
	},
	// Fim - Gabriel Aquino - C0621885 - 15/04/2024 - Alteração do Status de 
	
	// Inicio Gabriel Aquino - C0621885 - 17/04/2024 - Criação da ordem secundaria.
	onPressCreateSecudaryOrder: function () {
			this.getView().setBusy(true);

			var oModelECC = this.getView().getModel("oModelCockpitOM"),
				oModelOrder = this.getView().getModel("OrderMaintenanceDetail"),
				codOrdem = oModelOrder.getProperty("/CodOrdem");

			var createSecudaryOrderPress = {};
			createSecudaryOrderPress.openDetail = true;
			var oModelcreateSecudaryOrderPress = new JSONModel(createSecudaryOrderPress);
			sap.ui.getCore().setModel(oModelcreateSecudaryOrderPress, "CreateSecudaryOrderPress");

			oModelECC.callFunction("/CriarOrdemSecundaria", {
				"method": "POST",
				urlParameters: {
					"CodOrdem": codOrdem
				},
				success: function (oData, response) {
					this.onPressEditSecundaryOrder(oData.CodOrdem);
				}.bind(this),
				error: function (response) { // callback function for error
					this.getView().setBusy(false);
					MessageBox.error(JSON.parse(response.responseText).error.message.value);
				}.bind(this)
			});
		},
	// Fim Gabriel Aquino - C0621885 - 17/04/2024 - Criação da ordem secundaria.
	
	// Inicio - Gabriel Aquino - C0621885 - 17/04/2024 - Navegação para ordens dependentes 
	onPressSubOrdemItem: function (oEvent) {
		var listItemPress = {};
		listItemPress.openDetail = true;
		var oModelListItemPress = new JSONModel(listItemPress);
		sap.ui.getCore().setModel(oModelListItemPress, "ListItemPress");
		var oRouterOD = "RouteOrderDetailDetailView";
		var sOrderMaintenance = oEvent.getSource().getProperty("text");
		var sNextLayout = "EndColumnFullScreen";
		
		this.oRouter.navTo( oRouterOD, {
			noteMaintenance: this._noteMaintenance,
			layout: sNextLayout,
			orderMaintenance: sOrderMaintenance
		});
	},
	onPressEditSecundaryOrder: function (codOrdem) {
		this.getView().setBusy(true);

		var oModelECC = this.getView().getModel("oModelCockpitOM"),
			oModelOrder = this.getView().getModel("OrderMaintenanceDetail"),
			sPath = "/OrdemParamGravacaoSet('" + codOrdem + "')";

		var filter = [new Filter("CodOrdem", FilterOperator.EQ, codOrdem)];
		oModelECC.read("/OrdemParamGravacaoSet", {
			method: "GET",
			filters: filter,
			success: function (oData) {
				oData = oData.results[0];

				if (oData === undefined) {
					this.navToFillOrderDetailOnViewOrderPress(codOrdem);
				} else if (oData.AcaoGravada === "") {
					MessageBox.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageBoxShow1"))
				} else {
					this.navToFillOrderDetailOnViewOrderPress(codOrdem);
				}
			}.bind(this),
			error: function () {
				MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("MessageBoxError1"));
				this.getView().setBusy(false);
			}.bind(this)
		}, this);
	},
	navToFillOrderDetailOnViewOrderPress: function (codOrdem) {
			var oModelECC = this.getView().getModel("oModelCockpitOM"),
				sPath = "/OrdemManutencaoSet('" + codOrdem + "')",
				oNextUIState = "";

			this.getOwnerComponent().getHelper().then(function (oHelper) {
				oNextUIState = oHelper.getNextUIState(3);
				//Início - Gabriel Aquino - C0621885 - 13/05/2024 - Correção de erro na rota.
				this.oRouter.navTo("RouteFillOrderDetailOrderDetailView", {
				//Fim - Gabriel Aquino - C0621885 - 13/05/2024 - Correção de erro na rota.
					layout: oNextUIState.layout,
					order: codOrdem
				});
			}.bind(this));
		},
	// Fim - Gabriel Aquino - C0621885 - 17/04/2024 - Navegação para ordens dependentes 
	
		
		
	});
});