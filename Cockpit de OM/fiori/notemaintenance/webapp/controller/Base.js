sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/m/ColumnListItem",
	"sap/m/Label",
	"sap/m/Token",
	"sap/ui/comp/library",
	"sap/m/MessageToast"
], function (JSONModel, Controller, Filter, FilterOperator, ColumnListItem, Label, Token, library, MessageToast) {
	"use strict";

	return Controller.extend("NoteMaintenance.OM-Cockpit-NoteMaintenance.controller.Base", {
		onInit: function () {

		},

		///////////////////////////////// Filter /////////////////////////////////

		_getViewName: function () {
			var viewName = this.getView().getProperty("viewName"),
				myRegexp = /.view.(.*)/;

			return myRegexp.exec(viewName)[1];
		},

		_getVariantMenagment: function () {
			var variantM = "";

			if (this._getViewName() === "List") {
				variantM = this.getView().byId("variantManagement");
			} else {
				variantM = this.getView().byId("variantManagementOrder");
			}

			return variantM;
		},

		_setActualVariantSelected: function (sSelectedVariantKey) {
			if (this._getViewName() === "List") {
				this.getView().getModel().setProperty("/ActualVariantSelected", sSelectedVariantKey);
			} else {
				this.getView().getModel().setProperty("/ActualVariantSelectedOrder", sSelectedVariantKey);
			}
		},

		_getActualVariantSelected: function () {
			var selected = "";

			if (this._getViewName() === "List") {
				selected = this.getView().getModel().getProperty("/ActualVariantSelected");
			} else {
				selected = this.getView().getModel().getProperty("/ActualVariantSelectedOrder");
			}

			return selected;
		},

		_getApplicationVariant: function () {
			var variant = "";

			if (this._getViewName() === "List") {
				variant = "MyApplicationVariants";
			} else {
				variant = "MyApplicationVariantsOrder";
			}

			return variant;
		},

		_refineId: function (id) {
			var idIndexOf = 0;

			if (id.substring(0, 9) === "__xmlview") { // Prefixo apenas da primeira tela (List)
				idIndexOf = id.lastIndexOf("--") + 2;

				// Caso esteja na tela de OrderList, todos os "ID" dos filtros possuem antes um prefixo "ordem" 
				// (por isso, ele anda mais 5 casas no substring), para não entrar em conflito com
				// os "ID" que existem na tela de lista de notas
				if (this._getViewName() === "OrderList") {
					idIndexOf += 5;
				}

				return id.substring(idIndexOf, id.length);
			} else {
				if (this._getViewName() === "OrderList") {
					idIndexOf = 5;
					return id.substring(idIndexOf, id.length);
				} else if (this._getViewName() === "CreateOrder") {
					if (id.substring(0, 8) === "ListTask") {
						idIndexOf = 8;
						return id.substring(idIndexOf, id.length);
					} else { // CreateOrderList
						idIndexOf = 15;
						return id.substring(idIndexOf, id.length);
					}
				} else {
					return id;
				}
			}
		},

		_getModelFilter: function () {
			var oModel;

			if (this._getViewName() === "List") {
				oModel = this.getView().getModel("filterNote");
			} else if (this._getViewName() === "OrderList") {
				oModel = this.getView().getModel("filterOrder");
			} else if (this._getViewName() === "CreateOrder") {
				var oAuxModel = this.getView().getModel(),
					buttonPressed = oAuxModel.getProperty("/buttonPressed");

				if (buttonPressed && buttonPressed === "ListTask") {
					oModel = this.getView().getModel("listTaskModel");
				} else { // CreateOrderList
					oModel = this.getView().getModel("orderListModel");
				}
			}

			return oModel;
		},

		_getFragmentName: function (fragmentName) {
			if (this._getViewName() === "List") {
				return fragmentName + "Dialog";
			} else {
				return fragmentName + "DialogOrder";
			}
		},

		_getModelECC: function () {
			return this.getView().getModel("oModelCockpitOM");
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

			if (this._getViewName() === "List") {
				obj.NoteNumber = (oModel.getProperty("/NoteNumber") === undefined ? "" : oModel.getProperty("/NoteNumber"));
				obj.NoteType = (oModel.getProperty("/NoteType") === undefined ? "" : oModel.getProperty("/NoteType"));
			} else {
				obj.OrderNumber = (oModel.getProperty("/OrderNumber") === undefined ? "" : oModel.getProperty("/OrderNumber"));
				obj.OrderType = (oModel.getProperty("/OrderType") === undefined ? "" : oModel.getProperty("/OrderType"));
			}

			obj.LocationCenter = (oModel.getProperty("/LocationCenter") === undefined ? "" : oModel.getProperty("/LocationCenter"));
			obj.LocationInstallation = (oModel.getProperty("/LocationInstallation") === undefined ? "" : oModel.getProperty(
				"/LocationInstallation"));
			obj.WorkCenter = (oModel.getProperty("/WorkCenter") === undefined ? "" : oModel.getProperty("/WorkCenter"));
			obj.CenterWorkCenter = (oModel.getProperty("/CenterWorkCenter") === undefined ? "" : oModel.getProperty("/CenterWorkCenter"));
			obj.Review = (oModel.getProperty("/Review") === undefined ? "" : oModel.getProperty("/Review"));
			obj.CenterPlanningGroup = (oModel.getProperty("/CenterPlanningGroup") === undefined ? "" : oModel.getProperty(
				"/CenterPlanningGroup"));
			obj.PlanningGroup = (oModel.getProperty("/PlanningGroup") === undefined ? "" : oModel.getProperty("/PlanningGroup"));
			obj.AgeStatus = (oModel.getProperty("/AgeStatus") === undefined ? "" : oModel.getProperty("/AgeStatus"));
			obj.UserStatus = (oModel.getProperty("/UserStatus") === undefined ? "" : oModel.getProperty("/UserStatus"));
			obj.SystemStatus = (oModel.getProperty("/SystemStatus") === undefined ? "" : oModel.getProperty(
				"/SystemStatus"));

			// Início - Marcell Abreu (C0615452) - 30/07/2020 - Inclusão do campo Ativo Crítico (Task 90471)
			obj.AtivoCritico = (oModel.getProperty("/AtivoCritico") === undefined ? "" : oModel.getProperty("/AtivoCritico"));
			// Fim - Marcell Abreu (C0615452) - 30/07/2020 - Inclusão do campo Ativo Crítico (Task 90471)
			// Início - Raphael Barros  (C0615451) - 16/10/2020 - Inclusão dos campos de gerencia 
			obj.DirExec = (oModel.getProperty("/DirExec") === undefined ? "" : oModel.getProperty("/DirExec"));
			obj.Dir = (oModel.getProperty("/Dir") === undefined ? "" : oModel.getProperty("/Dir"));
			obj.GerExec = (oModel.getProperty("/GerExec") === undefined ? "" : oModel.getProperty("/GerExec"));
			obj.GerArea = (oModel.getProperty("/GerArea") === undefined ? "" : oModel.getProperty("/GerArea"));
			obj.Superv = (oModel.getProperty("/Superv") === undefined ? "" : oModel.getProperty("/Superv"));
			// Fim - Raphael Barros (C0615451) - 16/10/2020 - Inclusão dos campos de gerencia

			// Início - Gabriel Aquino - C0621885 - 11/01/2022 - Backlog 413939.
			obj.Equipamento = (oModel.getProperty("/Equipment") === undefined ? "" : oModel.getProperty("/Equipment"));
			// Fim - Gabriel Aquino - C0621885 - 11/01/2022 - Backlog 413939.
			return obj;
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
		onFilterWorkCenterHelpPress: function (oEvent, entity, view, base) {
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

			// if (view && view === "createOrder") {
			// 	this._dialogOpen("WorkCenterCreateOrder", oEvent.getSource(), entity, oFilter, base);
			// } else {
				this._dialogOpen("WorkCenter", oEvent.getSource(), entity, oFilter);
			// }
		},

		/* Local de instalação / Location Installation */
		onFilterLocationInstallationHelpPress: function (oEvent, entity, view, base) {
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

			if (view && view === "createOrder") {
				this._dialogOpen("LocationInstallationCreateOrder", oEvent.getSource(), entity, oFilter, base);
			} else {
				this._dialogOpen("LocationInstallation", oEvent.getSource(), entity, oFilter);
			}
		},

		onFilterEquipmentHelpPress: function (oEvent, entity, base) {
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
				locationCenter.forEach(function (center) {
					if (!this._isRanger(center.text)) {
						oFilter.push(new Filter("CentroLocalizacao", FilterOperator.EQ, center.key));
					}
				}.bind(this));
			}

			this._dialogOpen("Equipment", oEvent.getSource(), entity, oFilter, base);
		},

		/* Status de Usuário / User Status */
		onFilterUserStatusHelpPress: function (oEvent, entity) {
			this.inputId = oEvent.getSource().getId();
			// Início - Marcell Abreu (C0615452) - 02/07/2020
			this.entity = entity;
			// Fim - Marcell Abreu (C0615452) - 02/07/2020
			var oFilter = [];

			oFilter.push(new Filter("EsquemaStatus", FilterOperator.EQ, "YPMNOT"));

			this._dialogOpen("UserStatus", oEvent.getSource(), entity, oFilter);
		},

		/* Status de Usuário / User Status */
		onFilterUserStatusOrderHelpPress: function (oEvent, entity) {
			this.inputId = oEvent.getSource().getId();
			// Início - Marcell Abreu (C0615452) - 02/07/2020
			this.entity = entity;
			// Fim - Marcell Abreu (C0615452) - 02/07/2020
			var oFilter = [];

			this._dialogOpen("UserStatus", oEvent.getSource(), entity, oFilter);
		},

		/* Outros / Others */
		onFilterHelpPress: function (oEvent, entity, base) {
			this.inputId = oEvent.getSource().getId();
			// Início - Marcell Abreu (C0615452) - 02/07/2020
			this.entity = entity;
			// Fim - Marcell Abreu (C0615452) - 02/07/2020
			this._dialogOpen(this._refineId(this.inputId), oEvent.getSource(), entity, [], base);
		},

		// Ínício - Gabriel Aquino - C0621885 - 10/01/2022 - Backlog 413939.
		/*onFilterEquipmentHelpPress: function (oEvent, entity, base) {
			this.inputId = oEvent.getSource().getId();
			this.entity = entity;
			this._dialogOpen(this._refineId(this.inputId), oEvent.getSource(), entity, [], base);
		},*/
		// Fim - Gabriel Aquino - C0621885 - 10/01/2022 - Backlog 413939.

		_dialogOpen: function (fragmentName, input, entity, arrayFilter, base) {
			var dialogName = this._getFragmentName(fragmentName),
				oModelFilter = this._getModelFilter();

			oModelFilter.setProperty("/currentOpenDialog", dialogName);

			this[dialogName] = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments_filter." + fragmentName, this);
			this.getView().addDependent(this[dialogName]);
			jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this[dialogName]);

			// Inicio - Marcell Abreu (C0615452) - 30/07/2020 ( Task 86037 )
			//this[dialogName].setSupportRanges(true);
			// Fim - Marcell Abreu (C0615452) - 30/07/2020 ( Task 86037 )

			this._buildDialogTable(dialogName, entity, arrayFilter, base);

			this[dialogName].update();
			this.setTokens(input.getTokens(), entity, dialogName, fragmentName);
			this[dialogName].open();
		},

		setTokens: function (tokens, entity, dialogName, fragmentName) {
			if(dialogName === "SystemStatusDialog"){
				//Inicio - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
				tokens = this.uniqueToken(tokens);
				//Fim - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
			}
			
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

		_buildDialogTable: function (dialogName, entity, arrayFilter, base) {
			var oModel = base && base === "ecc" ? this.getView().getModel("oModelCockpitOM") : this.getView().getModel("oModelCockpitOM_BWHANA"),
				// var oModel = base && base === "ecc" ? this.getView().getModel("oModelCockpitOM") : this.getView().getModel("oModelCockpitOM"),
				oModelColumns = this.getView().getModel("oColModel"),
				colsModel = new JSONModel(),
				//Inicio - Raphael Barros (C0615451) - Adequação da aplicação para padrão i18n
				oModelTranslate = oModelColumns;
			var columnEntity = oModelColumns.getProperty("/" + entity);
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			for (var i = 0; i < columnEntity.length; i++) {
				if (columnEntity[i].label) {
					columnEntity[i].label = i18nModel.getText(columnEntity[i].label);
				}
			}
			oModelTranslate.setProperty("/cols", columnEntity);
			//Fim - Raphael Barros (C0615451) - Adequação da aplicação para padrão i18n

			this[dialogName].getTableAsync().then(function (oTable) {
				//Inicio - Raphael Barros (C0615451) - Adequação da aplicação para padrão i18n
				var columnList = oModelTranslate.getProperty("/" + entity);
				//Fim - Raphael Barros (C0615451) - Adequação da aplicação para padrão i18n

				oTable.setModel(oModel);

				// Início - Marcell Abreu (C0615452) - 23/07/2020 - Ajustes Performance (Task 90229)
				oTable.setEnableSelectAll(false);
				// Início - Marcell Abreu (C0615452) - 23/07/2020 - Ajustes Performance (Task 90229)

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
				colsModel.setProperty("/cols", columnList);

				oTable.setModel(colsModel, "columns");

				this._getModelFilter().setProperty("/currentFilter" + dialogName, arrayFilter);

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
						oTable.setBusy(false);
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

		onFilterBarSearch: function (oEvent, caseSentivelBool = false) {
			var filterModel = this._getModelFilter();
			var dialog = filterModel.getProperty("/currentOpenDialog");
			var filters = oEvent.getParameters().selectionSet;
			var arrayFilter = [];
			//Início - 18.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro 
			var serviceLanguage = this.getLanguageServices();
			//Fim - 18.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro 

			// Início - Raphael Barros (C0615451) - 30/07/2020 - Validar se campo foi informado com 12 posições (Task 86035)
			var wrongNoteNumber = false;
			var context = this;
			// Fim - Raphael Barros (C0615451) - 30/07/2020 - Validar se campo foi informado com 12 posições (Task 86035)

			//Início - Gabriel Aquino (C0621885) 04/02/2021 - Validar se campo foi informado com 12 posições.
			var wrongOrderNumber = false;
			var context = this;
			//Fim - Gabriel Aquino (C0621885) 04/02/2021 - Validar se campo foi informado com 12 posições.

			// Inicio - Marcell Abreu (C0615452) - 03/08/2020 - Inclusão do centro nas Pesquisas de ajuda (Task 90473)
			var centerWorkCenter = filterModel.getProperty("/CenterWorkCenter");
			var centerPlanningGroup = filterModel.getProperty("/CenterPlanningGroup");
			var locationCenter = filterModel.getProperty("/LocationCenter");
			var context = this;

			if (dialog === "WorkCenterDialog") {
				if (centerWorkCenter.length > 0) {
					//Início - 18.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro
					arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
					//Fim - 13.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro
					centerWorkCenter.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
			}
			//Início - 18.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro
			if (dialog === "UserStatusDialog") {
				arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			}
			if (dialog === "SystemStatusDialog") {
				arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			}
			//Fim - 13.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro

			// Início - Gabriel Aquino (C0621885) - 05/02/2021 - Adequação do idioma na chamada dos serviços de lista e detalhes.
			if (dialog === "WorkCenterDialogOrder") {
				arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			}
			if (dialog === "UserStatusDialogOrder") {
				arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			}
			if (dialog === "SystemStatusDialogOrder") {
				arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			}
			// Fim - Gabriel Aquino (C0621885) - 05/02/2021 - Adequação do idioma na chamada dos serviços de lista e detalhes.

			if (dialog === "ReviewDialog") {
				if (centerPlanningGroup.length > 0) {
					centerPlanningGroup.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
			}

			if (dialog === "LocationInstallationDialog" || dialog === "LocationInstallationCreateOrderDialog") {
				if (locationCenter.length > 0) {
					locationCenter.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("CentroLocalizacao", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
			}
			// Fim - Marcell Abreu (C0615452) - 03/08/2020 - Inclusão do centro nas Pesquisas de ajuda (Task 90473)

			filters.forEach(function (filter) {
				if (filter.getValue() !== "") {
					// Início - Raphael Barros (C0615451) - 30/07/2020 - Validar se campo foi informado com 12 posições (Task 86035)
					// Se ajuda de pesquisa é do número da nota: o Campo CodNota precisa estar preenchido com o número da nota com 12 caracteres
					if (dialog === "NoteNumberDialog") {
						// Início - Gabriel Aquino - C0621885 - 14/04/2022 - Busca por mais de uma Nota, separads por ";".
						var filterValidate = filter.getValue().toLowerCase().split(";");
						for (var i = 0; i < filterValidate.length; i++) {
						// Fim - Gabriel Aquino - C0621885 - 14/04/2022 - Busca por mais de uma Nota, separads por ";".
							if ((filter.getProperty("name") === "CodNota") && (filterValidate[i].length !== 12)) {
								arrayFilter = [];
								wrongNoteNumber = true;
								MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("errorMsgWrongNoteNumber"));
								return;
							}
							if (wrongNoteNumber) { // Se codNota estiver vazio ou incompleto não popula arrayFilter com demais filtros
								return;
							}
						}
						// Fim - Raphael Barros (C0615451) - 30/07/2020 - Validar se campo foi informado com 12 posições (Task 86035)
					}
					// Início - Gabriel Aquino (C0621885) - 04/02/2021 - Validar se campo foi informado com 12 posições.
					if (dialog === "OrderNumberDialogOrder") {
						if ((filter.getProperty("name") === "OrderNumber") && (filter.getValue().length !== 12)) {
							arrayFilter = [];
							wrongOrderNumber = true;
							MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("errorMsgWrongOrderNumber"));
							return;
						}
						if (wrongOrderNumber) { // Se codNota estiver vazio ou incompleto não popula arrayFilter com demais filtros
							return;
						}
					}
					// Fim - Gabriel Aquino (C0621885) - 04/02/2021 - Validar se campo foi informado com 12 posições.

					if (caseSentivelBool) {
						var filterSplit = filter.getValue().split(";");
					} else {
						var filterSplit = filter.getValue().toLowerCase().split(";");
					}

					var operator = FilterOperator.Contains;

					if (dialog === "ScriptTypeDialogOrder" && filter.getName() === "TipoRoteiro") {
						operator = FilterOperator.EQ;
					}

					if (filterSplit.length === 1) {
						arrayFilter.push(new Filter(filter.getName(), operator, filterSplit));
					} else {
						for (var i = 0; i < filterSplit.length; i++) {
							arrayFilter.push(new Filter(filter.getName(), operator, filterSplit[i]));
						}
					}
					// Início - Raphael Barros (C0615451) - 30/07/2020 - Validar se campo foi informado com 12 posições (Task 86035)
				} else {
					if ((dialog === "NoteNumberDialog") && (filter.getProperty("name") === "CodNota")) {
						arrayFilter = [];
						wrongNoteNumber = true;
						MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("errorMsgWrongNoteNumber"));
					} else
					// Início - Gabriel Aquino (C0621885) - 04/02/2021 - Validar se campo foi informado com 12 posições.
					{
						if ((dialog === "OrderNumberDialogOrder") && (filter.getProperty("name") === "CodOrdem")) {
							arrayFilter = [];
							wrongOrderNumber = true;
							MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("errorMsgWrongOrderNumber"));
						}
					}
					// Fim - Gabriel Aquino (C0621885) - 04/02/2021 - Validar se campo foi informado com 12 posições.
					// Fim - Raphael Barros (C0615451) - 30/07/2020 - Validar se campo foi informado com 12 posições (Task 86035)
				}
			});
			// Início - Raphael Barros (C0615451) - 30/07/2020 - Validar se campo foi informado com 12 posições (Task 86035)
			//this._searchDialogTable(dialog, arrayFilter);
			if ((dialog === "NoteNumberDialog") && (!wrongNoteNumber)) {
				this._searchDialogTable(dialog, arrayFilter);
			} else
			// Início - Gabriel Aquino (C0621885) 04/02/2021 - Validar se campo foi informado com 12 posições.
			if ((dialog !== "OrderNumberDialogOrder") && (!wrongNoteNumber)) {
				this._searchDialogTable(dialog, arrayFilter);
			} else if ((dialog !== "NoteNumberDialog") && (dialog !== "OrderNumberDialogOrder")) {
				this._searchDialogTable(dialog, arrayFilter);
			}
			// Fim - Gabriel Aquino (C0621885) 04/02/2021 - Validar se campo foi informado com 12 posições.
			// Fim - Raphael Barros (C0615451) - 30/07/2020 - Validar se campo foi informado com 12 posições (Task 86035)

			// Início - Gabriel Aquino (C0621885) 04/02/2021 - Validar se campo foi informado com 12 posições.
			if ((dialog === "OrderNumberDialogOrder") && (!wrongOrderNumber)) {
				this._searchDialogTable(dialog, arrayFilter);
			} else if ((dialog !== "OrderNumberDialogOrder") && (dialog != "NoteNumberDialog")) {
				this._searchDialogTable(dialog, arrayFilter);
			}
			// Fim - Gabriel Aquino (C0621885) 04/02/2021 - Validar se campo foi informado com 12 posições.
		},

		_searchDialogTable: function (dialogName, arrayFilter) {
			this[dialogName].getTableAsync().then(function (oTable) {

				// Início - Marcell Abreu (C0615452) - 02/07/2020
				if (oTable.bindRows) {
					oTable.bindAggregation("rows", "/" + this.entity);
				}
				// Fim - Marcell Abreu (C0615452) - 02/07/2020	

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

		onDialogOkPress: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("tokens"),
				oSelectedItemSubKeys = oEvent.getSource().getKeys() === undefined ? "" : oEvent.getSource().getKeys()[0].split(";"),
				oModel = this.getView().getModel(),
				filterModel = this._getModelFilter(),
				dialog = filterModel.getProperty("/currentOpenDialog"),
				property = this._refineId(this.inputId);
				
			if(dialog === "SystemStatusDialog"){
				//Inicio - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
				oSelectedItem = this.uniqueToken(oSelectedItem);
				//Fim - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
			}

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
						subKey: itemSubKey, // item.getCustomData()[0].getValue()["Property"]
					});
				}.bind(this));

				filterModel.setProperty("/" + property, arrayValues);

				filterModel.setProperty("/tokens" + property, oSelectedItem);

				// Início - Marcell Abreu (C0615452) - 04/08/2020 - Remoção da lógica para limpar multinput de campos dependentes (Task 92475)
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
				// Fim - Marcell Abreu (C0615452) - 04/08/2020 - Remoção da lógica para limpar multinput de campos dependentes	 (Task 92475)
			}

			this[dialog].destroy(true);
			this.fetchingVariants();
		},

		onDialogCancelPress: function () {
			var filterModel = this._getModelFilter();
			var dialog = filterModel.getProperty("/currentOpenDialog");
			this[dialog].destroy(true);
		},

		filterChanged: function (property, arrayValues) {
			var filterModel = this._getModelFilter();
			var oFieldMapModel = this.getView().getModel("oFieldMapModel");
			var fields = oFieldMapModel.getProperty("/" + property);
			// Inicio - Marcell (C0615452) - 04/08/2020 -  Limpeza dos tokens de filtros dependentes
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
					// Fim - Marcell (C0615452) - 04/08/2020 -  Limpeza dos tokens de filtros dependentes
				});
			}
		},
		// Inicio- Marcell (C0615452) - 04/08/2020 -  Limpeza dos tokens de filtros dependentes
		updateTokens: function (tokens, entity, dialogName, fragmentName) {

			var listTokens = [],
				oModelColumns = this.getView().getModel("oColModel"),
				columnList = oModelColumns.getProperty("/" + entity),
				filterModel = this._getModelFilter(),
				tokensModel = filterModel.getProperty("/tokens" + fragmentName);

			if (tokensModel && tokensModel.length > 0) {

				this[dialogName] = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments_filter." + fragmentName, this);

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
		// Fim - Marcell Abreu (C0615452) - 04/08/2020 -  Limpeza dos tokens de filtros dependentes 

		// onUserStatusChange: function (oEvent) {
		// 	var filterModel = this._getModelFilter(),
		// 		statusList = this._getObjectsFromStatus(oEvent.getParameters().selectedItems);

		// 	filterModel.setProperty("/userStatusSelected", statusList);

		// 	this.fetchingVariants();
		// },

		// onSystemStatusChange: function (oEvent) {
		// 	var filterModel = this._getModelFilter(),
		// 		statusList = this._getObjectsFromStatus(oEvent.getParameters().selectedItems);

		// 	filterModel.setProperty("/systemStatusSelected", statusList);

		// 	this.fetchingVariants();
		// },

		// onUserStatusChangeVariantManagement: function (statusList) {
		// 	var filterModel = this._getModelFilter();

		// 	filterModel.setProperty("/userStatusSelected", statusList);
		// },

		// onSystemStatusChangeVariantManagement: function (statusList) {
		// 	var filterModel = this._getModelFilter();

		// 	filterModel.setProperty("/systemStatusSelected", statusList);
		// },

		// _getObjectsFromStatus: function (statusList) {
		// 	return statusList.map(function (status) {
		// 		return {
		// 			key: status.getKey(),
		// 			text: status.getText()
		// 		};
		// 	});
		// },

		onPressClearFilterBar: function () {
			this.clearFilter();
			this.setDefaultSystemStatus(); // Marcell Abreu (C0615452) - 31/07/2020 - Reiniciar valor padrão de status (Task 90584)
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
			var oVariantMgmtControl = this._getVariantMenagment(),
				oVariantModel = new JSONModel();

			// get Variants from personalization set and set the model of variants list to variant managment control
			this.getAllVariants(function (aVariants) {
				if (this._getViewName() === "List") {
					oVariantModel.setProperty("/Variants", aVariants);
				} else {
					oVariantModel.setProperty("/VariantsOrder", aVariants);
				}

				oVariantMgmtControl.setModel(oVariantModel);
				this.checkVariantOverwrite(oVariantMgmtControl);
			}.bind(this));
		},

		fetchingVariantsDefault: function () {
			var oVariantMgmtControl = this._getVariantMenagment(),
				oVariantModel = new JSONModel();

			// get Variants from personalization set and set the model of variants list to variant managment control
			this.getAllVariants(function (aVariants) {
				if (this._getViewName() === "List") {
					oVariantModel.setProperty("/Variants", aVariants);
				} else {
					oVariantModel.setProperty("/VariantsOrder", aVariants);
				}

				oVariantMgmtControl.setModel(oVariantModel);

				if (aVariants.length > 0) {
					aVariants.forEach(function (variant) {
						if (variant.hasOwnProperty("Current")) {
							var variantManagement;

							if (this._getViewName() === "List") {
								variantManagement = this.getView().byId("variantManagement");
							} else {
								variantManagement = this.getView().byId("variantManagementOrder");
							}

							variantManagement.setInitialSelectionKey(variant.VariantKey);
							variantManagement.fireSelect({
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
			if (this._getViewName() === "List") {
				this._oPersonalizationContainer = this._oPersonalizationService.getPersonalizationContainer("MyVariantContainer");
			} else {
				this._oPersonalizationContainer = this._oPersonalizationService.getPersonalizationContainer("MyVariantContainerOrder");
			}
			this._oPersonalizationContainer.fail(function () {
				// call back function in case of fail
				fnCallBack(aExistingVariants);
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				var applicationVariant = this._getApplicationVariant();
				// check if the current variant set exists, If not, add the new variant set to the container
				if (!(oPersonalizationContainer.containsVariantSet(applicationVariant))) {
					oPersonalizationContainer.addVariantSet(applicationVariant);
				}
				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet(applicationVariant);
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
					sVariantKey = "",
					applicationVariant = this._getApplicationVariant();
				// check if the current variant set exists, If not, add the new variant set to the container
				if (!(oPersonalizationContainer.containsVariantSet(applicationVariant))) {
					oPersonalizationContainer.addVariantSet(applicationVariant);
				}
				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet(applicationVariant);

				//get if the variant exists or add new variant
				sVariantKey = oPersonalizationVariantSet.getVariantKeyByName(sVariantName);
				if (sVariantKey) {
					oVariant = oPersonalizationVariantSet.getVariant(sVariantKey);
				} else {
					oVariant = oPersonalizationVariantSet.addVariant(sVariantName);
					this._setActualVariantSelected(oVariant._oVariantKey);
					this._getVariantMenagment().oSelectedItem.setKey(oVariant._oVariantKey);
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
				variant = aVariant,
				applicationVariant = this._getApplicationVariant();
			this._oPersonalizationContainer.fail(function () {
				//handle failure case
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				if (!(oPersonalizationContainer.containsVariantSet(applicationVariant))) {
					oPersonalizationContainer.addVariantSet(applicationVariant);
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet(applicationVariant);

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
				var applicationVariant = this._getApplicationVariant();
				if (!(oPersonalizationContainer.containsVariantSet(applicationVariant))) {
					oPersonalizationContainer.addVariantSet(applicationVariant);
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet(applicationVariant);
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
				var applicationVariant = this._getApplicationVariant();

				if (!(oPersonalizationContainer.containsVariantSet(applicationVariant))) {
					oPersonalizationContainer.addVariantSet(applicationVariant);
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet(applicationVariant);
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
			var variantKey = this._getActualVariantSelected();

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
						this._setActualVariantSelected(sSelectedVariantKey);

						var objFilter = JSON.parse(oSelectedVariant._oItemMap.entries.Filter);
						// Caro desenvolvedor, os dois "setData" são aritificios técnicos utilizados para solucionar o seguinte problema:
						// Na tela, existem campos bloqueados que são desbloqueados por outros. Por isso, o primeiro setData desbloqueia os campos e o segundo setData
						// realmente 'seta' os valores nos cambos que estavam bloqueados.
						filterModel.setData(objFilter);
						filterModel.setData(objFilter);
						//Seta os valores e as seleções nos MultiComboBox dos status
						// this._setDataOnStatusModel(objFilter);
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
				var oPersonalizationVariantSet = {},
					applicationVariant = this._getApplicationVariant();

				// check if the current variant set exists, If not, add the new variant set to the container
				if (!(oPersonalizationContainer.containsVariantSet(applicationVariant))) {
					oPersonalizationContainer.addVariantSet(applicationVariant);
				}

				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet(applicationVariant);
				fnCallback(oPersonalizationVariantSet.getVariant(sVariantKey));
			}.bind(this));
		},
		//Inicio - 18.11.2020 - Raphael Barros (C0615451) - Adequação das aplicações no padrão i18n
		getLanguageServices: function () {
			// Início - Raphael Barros (C0615451) - 05.03.2021 - Ajuste na recuperação do model de i18n
			var i18nModel = this.getOwnerComponent().getModel("i18n").getResourceBundle();
			// Fim - Raphael Barros (C0615451) - 05.03.2021 - Ajuste na recuperação do model de i18n
			if (i18nModel.sLocale) {
				if (i18nModel.sLocale.substring(0, 2) === "pt") {
					return "P";
				} else {
					return "E";
				}
			}
		},
		//Fim - 18.11.2020 - Raphael Barros (C0615451) - Adequação das aplicações no padrão i18n
		//Inicio - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
		uniqueToken: function(array){
		    let uniqueToken = [];
		    let uniqueTokenProperty = [];
			array.forEach((token) => {
			    if (!uniqueTokenProperty.includes(token.getProperty("key"))) {
			        uniqueTokenProperty.push(token.getProperty("key"));
			    }
			});
			array.forEach((token) => {
			    if (uniqueTokenProperty.includes(token.getProperty("key"))) {
			        uniqueToken.push(token);
			        let firstPart = uniqueTokenProperty.splice(0, uniqueTokenProperty.indexOf(token.getProperty("key")));
			        let secondPart = uniqueTokenProperty.splice(uniqueTokenProperty.indexOf(token.getProperty("key"))+1 , uniqueTokenProperty.length);
			        uniqueTokenProperty = firstPart.concat(secondPart);
			    }
			});

			return uniqueToken;
		},
		//Fim - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
		
		
		loadLongText: function (obj, isValueHelp = false) {
			var oModel = this.getView().getModel();
				oModel.setProperty("/longTextBusy", true);
				
			var oModelECC = this.getView().getModel("oModelCockpitOM"),
				sObjectPath = "/LongTextSet(Ordem='" + obj.CodOrdem + "',OperacaoETexto='" + obj.Operacao + "')";
				
			oModelECC.read(sObjectPath, {
				method: "GET",
				success: function (odata) {
					var text = odata.OperacaoETexto.substring(odata.OperacaoETexto.indexOf("¨¨") + 2);
					
					if (text !== "") {
						obj.DescricaoLonga = text;
						oModel.setProperty("/DescricaoLonga", text);
						
						if (isValueHelp) {
							this.getView().getModel("oModelValueHelp").setProperty("/operation/DescricaoLonga", text);
							// this.getView().getModel("oModelValueHelp").setProperty("/operation/Descricao", text);
						}
					} else {
						obj.DescricaoLonga = obj.Descricao;
						oModel.setProperty("/DescricaoLonga", obj.Descricao);
						
						if (isValueHelp) {
							this.getView().getModel("oModelValueHelp").setProperty("/operation/DescricaoLonga", obj.Descricao);
						}
					}
					
					oModel.setProperty("/longTextBusy", false);
					oModel.refresh(true);
					this.getView().getModel("oModelValueHelp").refresh(true);
				}.bind(this),
				error: function (response) {
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow29"));
					oModel.setProperty("/longTextBusy", false);
				}.bind(this)
			});
		},
		
		handleCloseLongText: function () {
			this.byId("idLongTextFragment").close();
			this.byId("idLongTextFragment").destroy(true);
		},

		// _setDataOnStatusModel: function (objFilter) {
		// 	var userStatusList = [],
		// 		userStatusListObj = [],
		// 		systemStatusList = [],
		// 		systemStatusListObj = [],
		// 		multiComboBoxSystemStatus = this._getMultiComboBoxSystemStatus(),
		// 		multiComboBoxUserStatus = this._getMultiComboBoxUserStatus();

		// 	if (objFilter.SystemStatus.length > 0) {
		// 		objFilter.SystemStatus.forEach(function (status) {
		// 			systemStatusList.push(status.key);
		// 			systemStatusListObj.push({
		// 				"key": status.key,
		// 				"text": status.text
		// 			});
		// 		});

		// 		this.onSystemStatusChangeVariantManagement(systemStatusListObj);
		// 		multiComboBoxSystemStatus.setSelectedKeys(systemStatusList);
		// 	} else {
		// 		multiComboBoxSystemStatus.setSelectedKeys([]);
		// 	}
		// 	if (objFilter.UserStatus.length > 0) {
		// 		objFilter.UserStatus.forEach(function (status) {
		// 			userStatusList.push(status.key);
		// 			userStatusListObj.push({
		// 				"key": status.key,
		// 				"text": status.text
		// 			});
		// 		});

		// 		this.onUserStatusChangeVariantManagement(userStatusListObj);
		// 		multiComboBoxUserStatus.setSelectedKeys(userStatusList);
		// 	} else {
		// 		multiComboBoxUserStatus.setSelectedKeys([]);
		// 	}
		// }
	});
});