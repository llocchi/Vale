sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller",
	"./Formatter",
	"sap/m/MessageBox",
	"sap/m/MessageToast",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/core/Fragment",
	"sap/m/Token"
], function (JSONModel, Controller, Formatter, MessageBox, MessageToast, Filter, FilterOperator, Fragment, Token) {
	"use strict";

	return Controller.extend("OrderMaintenance.OM-Cockpit-OrderMaintenance.controller.Detail", {
		formatter: Formatter,

		onInit: function () {
			this.oOwnerComponent = this.getOwnerComponent();

			this.oRouter = this.oOwnerComponent.getRouter();
			this.oModel = this.oOwnerComponent.getModel();

			// this.oRouter.getRoute("RouteListOrderMaintenance").attachPatternMatched(this._onOrderMaintenanceMatched, this);
			this.oRouter.getRoute("RouteDetailOrderMaintenance").attachPatternMatched(this._onOrderMaintenanceMatched, this);
		},

		_onOrderMaintenanceMatched: function (oEvent) {
			this.getView().setBusy(true);
			this._orderMaintenance = oEvent.getParameter("arguments").orderMaintenance || this.orderMaintenance || "0";
			// Inicio - Raphael Barros - 22.12.2020 - Consumo de serviços apenas na abertura do detalhe
			var listItemPress;
			var oListItemPress = sap.ui.getCore().getModel("ListItemPress");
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

		_getOrderMaintenanceMatchedByCod: function (orderMaintenance, orderMaintLang) {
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

						this.getView().setModel(oViewModel, "OrderMaintenanceDetail");
						/* Raphael Barros - C0615451 - Inicio em 09.06.2020 - Identificador de risco no header do detalhe */
						this.setRiskIndicator();
						/* Raphael Barros - C0615451 - Fim em 09.06.2020 - Identificador de risco no header do detalhe */
						if (arrayObjct[0].CodNota !== "null" && arrayObjct[0].CodNota !== undefined && arrayObjct[0].CodNota !== "" && arrayObjct[0].CodNota !==
							"0") {
							this._getNoteMaintenanceDetailByCod(arrayObjct[0].CodNota);
						}

						this._getExpandFromOrderMaintenanceByCod(arrayObjct[0], oViewModel);

						this.getView().setBusy(false);
					}.bind(this),
					function (sObjectPath) { // error function
						if (sObjectPath.includes("OrdemManutencaoSetT")) { // ECC promise error
							promiseGetOrderMaintenanceHANA.then(function (objct) {
								oViewModel = new JSONModel(objct);

								this.getView().setModel(oViewModel, "OrderMaintenanceDetail");
								/* Raphael Barros - C0615451 - Inicio em 09.06.2020 - Identificador de risco no header do detalhe */
								this.setRiskIndicator();
								/* Raphael Barros - C0615451 - Fim em 09.06.2020 - Identificador de risco no header do detalhe */
								if (arrayObjct[0].CodNota !== "null" && arrayObjct[0].CodNota !== undefined && arrayObjct[0].CodNota !== "" && arrayObjct[0]
									.CodNota !==
									"0") {
									this._getNoteMaintenanceDetailByCod(arrayObjct[0].CodNota);
								}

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

								if (objct.CodNota !== "null" && objct.CodNota !== undefined && objct.CodNota !== "" && objct
									.CodNota !==
									"0") {
									this._getNoteMaintenanceDetailByCod(objct.CodNota);
								}

								this._getExpandFromOrderMaintenanceByCod(objct, oViewModel);

								this.getView().setBusy(false);
							}.bind(this));
						}
					}.bind(this));
			} else {
				this.getView().setBusy(false);
			}
		},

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
						"$expand": "OrdemManutencaoToOrdemOrdenacao,OrdemManutencaoToOrdemComponente,OrdemManutencaoToOrdemOperacao,OrdemManutencaoToOrdemMap"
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

		_structureCleaner: function (oData) {
			//This method remove from expand property the atribute 'Results' from list structure.
			// Example:       data: { results: [ {a:1}, {b:2} ] }      =>    data: { [ {a:1}, {b:2} ] }
			var data = Object.assign({}, oData);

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

			return data;
		},

		_getNoteMaintenanceDetailByCod: function (codNote) {
			var oModel = this.getView().getModel("oModelCockpitOM_BWHANA");
			//Inicio 22/02/2021 - Marcell Abreu- Ajuste idioma na requisição dos serviços HANA
			//var sObjectPath = "/NotaManutencaoDetalheSet('" + codNote + "')";
			var serviceLanguage = this.getLanguageServices();
			var noteHana = "Language='" + serviceLanguage + "',CodNota='" + codNote + "'";
			var sObjectPath = "/NotaManutencaoDetalheSetT(" + noteHana + ")";

			//Fim 22/02/2021 - Marcell Abreu- Ajuste idioma na requisição dos serviços HANA

			oModel.read(sObjectPath, {
				method: "GET",
				success: function (oData) {
					var oViewModel = new JSONModel(oData);

					this._getNoteMaintenanceDetailByCodECC(oData.CodNota);

					this.getView().setModel(oViewModel, "NoteMaintenanceDetail");
				}.bind(this)
			}, this);
		},

		_getExpandFromOrderMaintenanceByCod: function (oData, oViewModel) {
			var auxObj = {
				"OrdemManutencaoToOrdemOrdenacao": oData.OrdemManutencaoToOrdemOrdenacao,
				"OrdemManutencaoToOrdemComponente": oData.OrdemManutencaoToOrdemComponente,
				"OrdemManutencaoToOrdemOperacao": oData.OrdemManutencaoToOrdemOperacao,
				"OrdemManutencaoToOrdemMap": oData.OrdemManutencaoToOrdemMap
			};

			var data = this._structureCleaner(auxObj);

			oViewModel.setProperty("/expandProperty", data);

			this._expandBusyOnOff(false);
		},

		_getNoteMaintenanceDetailByCodECC: function (CodNota) {
			var oModel = this.getView().getModel("oModelCockpitOM");
			var sObjectPath = "/NotaManutencaoSet('" + CodNota + "')";

			oModel.read(sObjectPath, {
				method: "GET",
				urlParameters: {
					"$select": "DuracaoParada"
				},
				success: function (oData) {
					var oModel = this.getView().getModel("NoteMaintenanceDetail");

					oModel.setProperty("/DuracaoParada", oData.DuracaoParada);
				}.bind(this)
			}, this);
		},

		_expandBusyOnOff: function (bool) {
			this.getView().byId("operationTable").setBusy(bool);
			this.getView().byId("ordenacoesTable").setBusy(bool);
			this.getView().byId("meioAuxProdTable").setBusy(bool);
			this.getView().byId("componentesTable").setBusy(bool);
		},

		// Botão editar
		onPressEditOrder: function () {
			this.getView().setBusy(true);

			var oModelECC = this.getView().getModel("oModelCockpitOM"),
				oModelOrder = this.getView().getModel("OrderMaintenanceDetail"),
				codOrdem = oModelOrder.getProperty("/CodOrdem"),
				sPath = "/OrdemParamGravacaoSet('" + codOrdem + "')";

			var filter = [new Filter("CodOrdem", FilterOperator.EQ, codOrdem)];
			oModelECC.read("/OrdemParamGravacaoSet", {
				method: "GET",
				filters: filter,
				success: function (oData) {
					oData = oData.results[0];

					if (oData === undefined) { // Ordem criada fora do portal CockpitOM, por isso não consta na tabela Z.
						this.navToFillOrderDetailOnViewOrderPress(codOrdem);
					} else if (oData.AcaoGravada === "") { // Não passou da criação da ordem
						// Início - Gabriel Aquino - (C0621885) - 18/12/2020 - Adequação de textos i18n.
						//MessageBox.show("Essa ordem não passou por todo o processo de criação. Vá até o sistema Lista de Notas para finalizar a ação.")
						MessageBox.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageBoxShow1"))
							// Fim - Gabriel Aquino - (C0621885) - 18/12/2020 - Adequação de textos i18n.	
					} else { // Passou da criação revisando os dados e clicando em salvar, a partir da revisão, ou aceitou alguma sugestão.
						this.navToFillOrderDetailOnViewOrderPress(codOrdem);
					}
				}.bind(this),
				error: function () {
					// Início - Gabriel Aquino - (C0621885) - 18/12/2020 - Adequação de textos i18n.
					//MessageBox.error("Ocorreu um erro ao determinar o fluxo desta ordem.");
					MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("MessageBoxError1"));
					// Fim - Gabriel Aquino - (C0621885) - 18/12/2020 - Adequação de textos i18n.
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
				this.oRouter.navTo("RouteFillOrderDetailDetailView", {
					layout: oNextUIState.layout,
					order: codOrdem
				});
			}.bind(this));
		},

		// Botão liberar ordem
		onPressReleaseOrder: function () {
			this._handleMessageBoxOpenReleaseOrder(
				// Início - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
				this.getView().getModel("i18n").getResourceBundle().getText("confLibOrd") + "(" + this._orderMaintenance + ")?", "information");
			// Fim - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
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

					var bus = this.getOwnerComponent().getEventBus();
					bus.publish("ChannelOrderMaintenance", "onChangeOrder"); // Atualizar a tabela

					this.getView().setBusy(false);
					// Início - Gabriel Aquino (C0621885) - 23/12/2020 - Adequação de texto i18n.
					MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("MessageBoxError2"));
					// Fim - Gabriel Aquino (C0621885) - 23/12/2020 - Adequação de texto i18n.
				}.bind(this),
				error: function (oError) { // callback function for error
					this.getView().setBusy(false);
					// Início - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
					MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("MessageBoxError2"));
					// Fim - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
				}.bind(this)
			});
		},

		// Início - Gabriel Aquino (C0621885) - 19/02/2021 - Inclusão do idioma no consumo do serviço.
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
		// Fim - Gabriel Aquino (C0621885) - 19/02/2021 - Inclusão do idioma no consumo do serviço.

		// Botão mudar status
		onPressChangeOrderStatus: function () {
			var dialogName = "dialogChangeOrderStatus",
				oModelOrder = this.getView().getModel("OrderMaintenanceDetail"),
				arrayStatus = oModelOrder.getProperty("/TxtStatusUsuario").split(" "),
				oModelFilter = this.getView().getModel("filterOrder"),
				listTokens = "",
				listObjTokens = [];

			oModelFilter.setProperty("/currentOpenDialog", dialogName);

			this[dialogName] = sap.ui.xmlfragment("OrderMaintenance.OM-Cockpit-OrderMaintenance.view.fragments.changeStatusValueHelp", this);
			this.getView().addDependent(this[dialogName]);
			jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this[dialogName]);

			// Início - Gabriel Aquino (C0621885) - 19/02/2021 - Inclusão do idioma no consumo do serviço.
			var serviceLanguage = this.getLanguageServices();
			//	var arrayFilter = [new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"), new Filter("EsquemaStatus", FilterOperator.EQ,	"YPMCOR")];
			var arrayFilter = [new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"), new Filter("EsquemaStatus", FilterOperator.EQ,
				"YPMCOR"), new Filter("Language", FilterOperator.EQ, serviceLanguage)];
			// Fim - Gabriel Aquino (C0621885) - 19/02/2021 - Inclusão do idioma no consumo do serviço.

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
							"CodOrdem": this._orderMaintenance.toString(),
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
							"CodOrdem": this._orderMaintenance.toString(),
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
							this.getView().getModel("i18n").getResourceBundle().getText("pergunta1") + "(" + this._orderMaintenance + ")?", "information",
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

		changeOrderStatus: function (arrayStatus, oModel) {
			//
			//var justifyStatusCanc = oModel.getProperty("/justifyStatusCanc");
			this.getView().setBusy(true);
			var oModelECC = this.getView().getModel("oModelCockpitOM"); // Model do ECC
			// Início - Gabriel Aquino - C0621885 - 17/12/2021 - Justificativa para Status de Usuário CANC.
			this.arrayStatus = arrayStatus;
			// Fim - Gabriel Aquino - C0621885 - 17/12/2021 - Justificativa para Status de Usuário CANC.
			var oEntry = {
				"CodOrdem": this._orderMaintenance.toString(),
				"StatusCabToStatusItem": arrayStatus

			}; //"justificativa": justifyStatusCanc

			oModelECC.create("/StatusUsuarioCabSet", oEntry, {
				"method": "POST",
				success: function (oData, response) { // callback function for success
					this._getOrderMaintenanceMatchedByCod(this._orderMaintenance); // Atualiza a ordem com os novos status
					// Início - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow5"));
					// Fim - Gabriel Aquino (C0621885) - 18/12/2020 - Adequação de texto i18n.
					this.dialogChangeOrderStatus.setBusy(false);
					this.getView().setBusy(false);
					this.onPressCloseDialog();
				}.bind(this),
				error: function (oError) { // callback function for error
					// Início - Gabriel Aquino - C0621885 - 17/12/2021 - Justificativa para Status de Usuário CANC.
					if ((JSON.parse(oError.responseText).error.message.value) = "NEED_JUST") {
						var orderCode = this._orderCode;
						this.getView().getModel().setProperty("/orderCode", orderCode);

						if (!this.statusCANCset) {
							this.statusCANCset = sap.ui.xmlfragment("OrderMaintenance.OM-Cockpit-OrderMaintenance.view.fragments.justifyCancelStatus",
								this);
							this.getView().addDependent(this.statusCANCset);
						}

						jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this.statusCANCset);
						this.statusCANCset.open();

						this.dialogChangeOrderStatus.setBusy(false);
						this.getView().setBusy(false);
					} else {
						this.dialogChangeOrderStatus.setBusy(false);
						this.getView().setBusy(false);
						MessageBox.error(JSON.parse(oError.responseText).error.message.value); // Recupera mensagem de erro do serviço.
					}
					// Fim - Gabriel Aquino - C0621885 - 17/12/2021 - Justificativa para Status de Usuário CANC.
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

		// Fim
		handleFullScreen: function () {
			var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/midColumn/fullScreen");
			this.oRouter.navTo("RouteDetailOrderMaintenance", {
				layout: sNextLayout,
				orderMaintenance: this._orderMaintenance
			});
		},

		handleExitFullScreen: function () {
			var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/midColumn/exitFullScreen");
			this.oRouter.navTo("RouteDetailOrderMaintenance", {
				layout: sNextLayout,
				orderMaintenance: this._orderMaintenance
			});
		},

		handleClose: function () {
			this.exitDetail = true;
			var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/midColumn/closeColumn");
			this.oRouter.navTo("RouteDetailOrderMaintenance", {
				layout: sNextLayout,
				orderMaintenance: this._orderMaintenance
			});
		},

		onExit: function () {
			// this.oRouter.getRoute("RouteListOrderMaintenance").detachPatternMatched(this._onOrderMaintenanceMatched, this);
			this.oRouter.getRoute("RouteDetailOrderMaintenance").detachPatternMatched(this._onOrderMaintenanceMatched, this);
		},
		/* Raphael Barros - C0615451 - Inicio em 09.06.2020 - Identificador de risco no header do detalhe */
		setRiskIndicator: function () {
			var orderDetail = this.getView().getModel("OrderMaintenanceDetail");
			if (orderDetail) {
				var riskIndicator = this.getView().byId("riskIndicator");
				if (riskIndicator.aCustomStyleClasses) {
					riskIndicator.removeStyleClass(riskIndicator.aCustomStyleClasses[0]);
				}
				var risk = Formatter.riskHighlightFormatter(orderDetail.oData.RiscoCMA);
				riskIndicator.addStyleClass(risk);

			}

		},
		/* Raphael Barros - C0615451 - Fim em 09.06.2020 - Identificador de risco no header do detalhe */

		// Início - Gabriel Aquino - C0621885 - 03/12/2021 - Justificativa para Status de Usuário CANC.
		onPressOK: function (oEvent) { // Botão Ok.
			this.changeOrderStatus(this.arrayStatus);
			this.arrayStatus = "";
		},

		onPressCancel: function (oEvent) { // Botão Cancelar.
				this.statusCANCset.close();
			}
			// Fim - Gabriel Aquino - C0621885 - 03/12/2021 - Justificativa para Status de Usuário CANC.
	});

});