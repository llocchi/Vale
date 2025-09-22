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

	return Controller.extend("OrderMaintenance.OM-Cockpit-OrderMaintenance.controller.Base", {
		onInit: function () {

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
			var oModel;

			if (this.getView().getProperty("viewName") === "OrderMaintenance.OM-Cockpit-OrderMaintenance.view.List") {
				oModel = this.getView().getModel("filterOrder");
			} else {
				oModel = this.getView().getModel("filterNote");
			}

			return oModel;
		},

		_getFragmentName: function (fragmentName) {
			if (this.getView().getProperty("viewName") === "OrderMaintenance.OM-Cockpit-OrderMaintenance.view.List") {
				return fragmentName + "DialogOrder";
			} else {
				return fragmentName + "Dialog";
			}
		},
		
		_getModelECC: function () {
			return this.getView().getModel("oModelCockpitOM");
		},

		// _getMultiComboBoxUserStatus: function () {
		// 	if (this.getView().getProperty("viewName") === "OrderMaintenance.OM-Cockpit-OrderMaintenance.view.List") {
		// 		return this.getView().byId("orderUserStatusCombo");
		// 	} else {
		// 		return this.getView().byId("noteSystemStatusCombo");
		// 	}
		// },

		// _getMultiComboBoxSystemStatus: function () {
		// 	if (this.getView().getProperty("viewName") === "OrderMaintenance.OM-Cockpit-OrderMaintenance.view.List") {
		// 		return this.getView().byId("orderSystemStatusCombo");
		// 	} else {
		// 		return this.getView().byId("noteSystemStatusCombo");
		// 	}
		// },

		_isRanger: function (key) {
			var format = /([*!])/g;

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

			obj.OrderNumber = (oModel.getProperty("/OrderNumber") === undefined ? "" : oModel.getProperty("/OrderNumber"));
			obj.LocationCenter = (oModel.getProperty("/LocationCenter") === undefined ? "" : oModel.getProperty("/LocationCenter"));
			obj.LocationInstallation = (oModel.getProperty("/LocationInstallation") === undefined ? "" : oModel.getProperty(
				"/LocationInstallation"));
			obj.WorkCenter = (oModel.getProperty("/WorkCenter") === undefined ? "" : oModel.getProperty("/WorkCenter"));
			obj.CenterWorkCenter = (oModel.getProperty("/CenterWorkCenter") === undefined ? "" : oModel.getProperty("/CenterWorkCenter"));
			obj.Review = (oModel.getProperty("/Review") === undefined ? "" : oModel.getProperty("/Review"));
			obj.CenterPlanningGroup = (oModel.getProperty("/CenterPlanningGroup") === undefined ? "" : oModel.getProperty(
				"/CenterPlanningGroup"));
			obj.PlanningGroup = (oModel.getProperty("/PlanningGroup") === undefined ? "" : oModel.getProperty("/PlanningGroup"));
			obj.UserStatus = (oModel.getProperty("/UserStatus") === undefined ? "" : oModel.getProperty("/UserStatus"));
			obj.SystemStatus = (oModel.getProperty("/SystemStatus") === undefined ? "" : oModel.getProperty("/SystemStatus"));
			obj.OrderType = (oModel.getProperty("/OrderType") === undefined ? "" : oModel.getProperty("/OrderType"));

			// Início - Marcell Abreu (C0615452) - 03/08/2020 - Inclusão do campo Ativo Crítico (Task 90684)
			obj.AtivoCritico = (oModel.getProperty("/AtivoCritico") === undefined ? "" : oModel.getProperty("/AtivoCritico"));
			// Fim - Marcell Abreu (C0615452) - 03/08/2020 - Inclusão do campo Ativo Crítico (Task 90684)
			// Início - Raphael Barros  (C0615451) - 16/10/2020 - Inclusão dos campos de gerencia 
            obj.DirExec = (oModel.getProperty("/DirExec") === undefined ? "" : oModel.getProperty("/DirExec"));
            obj.Dir  = (oModel.getProperty("/Dir") === undefined ? "" : oModel.getProperty("/Dir"));
            obj.GerExec = (oModel.getProperty("/GerExec") === undefined ? "" : oModel.getProperty("/GerExec"));
            obj.GerArea = (oModel.getProperty("/GerArea") === undefined ? "" : oModel.getProperty("/GerArea"));
            obj.Superv = (oModel.getProperty("/Superv") === undefined ? "" : oModel.getProperty("/Superv"));
            // Fim - Raphael Barros (C0615451) - 16/10/2020 - Inclusão dos campos de gerencia
            
            // Início - Gabriel Aquino - C0621885 - 11/01/2021 - Backlog 413939.
			obj.Equipamento = (oModel.getProperty("/Equipment") === undefined ? "" : oModel.getProperty("/Equipment"));
			// Fim - Gabriel Aquino - C0621885 - 11/01/2021 - Backlog 413939.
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

			oFilter.push(new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"));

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

			this[dialogName] = sap.ui.xmlfragment("OrderMaintenance.OM-Cockpit-OrderMaintenance.view.fragments_filter." + fragmentName, this);
			this.getView().addDependent(this[dialogName]);
			jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this[dialogName]);

			// Inicio - Marcell Abreu (C0615452) - 31/07/2020 ( Task 86038 )
			//this[dialogName].setSupportRanges(true);
			// Fim - Marcell Abreu (C0615452) - 31/07/2020 ( Task 86038 )

			this._buildDialogTable(dialogName, entity, arrayFilter);

			this.setTokens(input.getTokens(), entity, dialogName, fragmentName);

			this[dialogName].update();
			this[dialogName].open();
		},

		setTokens: function (tokens, entity, dialogName, fragmentName) {
			//Inicio - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
			tokens = this.uniqueToken(tokens);
			//Fim - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
		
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
                for(var i=0; i<columnEntity.length; i++){ 
                    if(columnEntity[i].label){ 
                       columnEntity[i].label = i18nModel.getText(columnEntity[i].label); 
                    }   
                }
                oModelTranslate.setProperty("/cols", columnEntity); 
                // Fim - Gabriel Aquino (C0621885) - 09/11/2020 - Adequação da aplicação para padrão i18n.

			this[dialogName].getTableAsync().then(function (oTable) {
				var columnList = oModelColumns.getProperty("/" + entity);

				oTable.setModel(oModel);

				// Início - Marcell Abreu (C0615452) - 23/07/2020 - Ajustes Performance (Task 90225)
				oTable.setEnableSelectAll(false);
				// Início - Marcell Abreu (C0615452) - 23/07/2020 - Ajustes Performance (Task 90225)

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
				/*
				if (oTable.bindRows) {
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

		onFilterBarSearch: function (oEvent) {
			var filterModel = this._getModelFilter();
			var dialog = filterModel.getProperty("/currentOpenDialog");
			var filters = oEvent.getParameters().selectionSet;
			var arrayFilter = [];
			
			// Início - Gabriel Aquino - (C0621885) - 20/11/2020 - Adequação do idioma nas requisições dos serviços de filtro.
            var serviceLanguage = this.getLanguageServices();
            // Fim - Gabriel Aquino - (C0621885) - 20/11/2020 - Adequação do idioma nas requisições dos serviços de filtro.
            
			// Início - Marcell Abreu (C0615452) - 03/08/2020 - Validar se campo foi informado com 12 posições (Task 86036)
			var wrongOrderNumber = false;
			var context = this;
			// Fim - Marcell Abreu (C0615452) - 03/08/2020 - Validar se campo foi informado com 12 posições (Task 86036)

			// Inicio - Marcell Abreu (C0615452) - 03/08/2020 - Inclusão do centro nas Pesquisas de ajuda (Task 91460)
			var centerWorkCenter = filterModel.getProperty("/CenterWorkCenter");
			var centerPlanningGroup = filterModel.getProperty("/CenterPlanningGroup");
			var locationCenter = filterModel.getProperty("/LocationCenter");
			var context = this;

			if (dialog === "WorkCenterDialogOrder") {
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
			
			// Início - Gabriel Aquino - (C0621885) - 20/11/2020 - Adequação do idioma nas requisições dos serviços de filtro.
            if (dialog === "UserStatusDialogOrder") {
                arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage)); 
            }
            if (dialog === "SystemStatusDialogOrder") {
                arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
            }
            // Fim - Gabriel Aquino (C0621885) - 20/11/2020 - Adequação do idioma nas requisições dos serviços de filtro.

			if (dialog === "PlanningGroupDialogOrder") {
				if (centerPlanningGroup.length > 0) {
					centerPlanningGroup.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
			}

			if (dialog === "ReviewDialogOrder") {
				if (centerPlanningGroup.length > 0) {
					centerPlanningGroup.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
			}

			if (dialog === "LocationInstallationDialogOrder") {
				if (locationCenter.length > 0) {
					locationCenter.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("CentroLocalizacao", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
			}
			// Fim - Marcell Abreu (C0615452) - 03/08/2020 - Inclusão do centro nas Pesquisas de ajuda (Task 91460)

			filters.forEach(function (filter) {
				if (filter.getValue() !== "") {
					// Início - Marcell Abreu (C0615452) - 03/08/2020 - Validar se campo foi informado com 12 posições (Task 86036)
					// Se ajuda de pesquisa é do número da nota: o Campo CodNota precisa estar preenchido com o número da nota com 12 caracteres
					if (dialog === "OrderNumberDialogOrder") {
						// Início - Gabriel Aquino - C01621885 - 21/12/2021 - Backlog 355859.
						var filterValidate = filter.getValue().toLowerCase().split(";");
						for (var i = 0; i < filterValidate.length; i++) {
							if ((filter.getProperty("name") === "CodOrdem") && (filterValidate[i].length !== 12)) {
								arrayFilter = [];
								wrongOrderNumber = true;
								MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("errorMsgWrongOrderNumber"));
								return;
							}
							if (wrongOrderNumber) { // Se codNota estiver vazio ou incompleto não popula arrayFilter com demais filtros
								return;
							}
						}

						// if ((filter.getProperty("name") === "CodOrdem") && (filter.getValue().length !== 12)) {
						// 	arrayFilter = [];
						// 	wrongOrderNumber = true;
						// 	MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("errorMsgWrongOrderNumber"));
						// 	return;
						// }
						// if (wrongOrderNumber) { // Se codNota estiver vazio ou incompleto não popula arrayFilter com demais filtros
						// 	return;
						// }
						// Fim - Gabriel Aquino - C01621885 - 21/12/2021 - Backlog 355859.
					}
					// Fim - Marcell Abreu (C0615452) - 03/08/2020 - Validar se campo foi informado com 12 posições (Task 86036)

					var filterSplit = filter.getValue().toLowerCase().split(";");

					if (filterSplit.length === 1) {
						arrayFilter.push(new Filter(filter.getName(), FilterOperator.Contains, filterSplit));
					} else {
						for (var i = 0; i < filterSplit.length; i++) {
							arrayFilter.push(new Filter(filter.getName(), FilterOperator.Contains, filterSplit[i]));
						}
					}
					// Início - Marcell Abreu (C0615452) - 03/08/2020 - Validar se campo foi informado com 12 posições (Task 86036)
				} else {
					if ((dialog === "OrderNumberDialogOrder") && (filter.getProperty("name") === "CodOrdem")) {
						arrayFilter = [];
						wrongOrderNumber = true;
						MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("errorMsgWrongOrderNumber"));
					}
				}
				// Fim - Marcell Abreu (C0615452) - 03/08/2020 - Validar se campo foi informado com 12 posições (Task 86036)
			});

			// Início -Marcell Abreu (C0615452) - 03/08/2020 - Validar se campo foi informado com 12 posições (Task 86036)
			//this._searchDialogTable(dialog, arrayFilter);
			if ((dialog === "OrderNumberDialogOrder") && (!wrongOrderNumber)) {
				this._searchDialogTable(dialog, arrayFilter);
			} else if (dialog !== "OrderNumberDialogOrder") {
				this._searchDialogTable(dialog, arrayFilter);
			}
			// Fim - Marcell Abreu (C0615452) - 03/08/2020 - Validar se campo foi informado com 12 posições (Task 86036)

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

		onDialogOkPress: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("tokens"),
				oSelectedItemSubKeys = oEvent.getSource().getKeys() === undefined ? "" : oEvent.getSource().getKeys()[0].split(";"),
				oModel = this.getView().getModel(),
				filterModel = this._getModelFilter(),
				dialog = filterModel.getProperty("/currentOpenDialog"),
				property = this._refineId(this.inputId);
			
			//Inicio - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
			oSelectedItem = this.uniqueToken(oSelectedItem);
			//Fim - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema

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
				
				// Início - Gabriel Aquino - C01621885 - 21/12/2021 - Backlog 355859.
				// if (dialog === "OrderNumberDialogOrder") {
				// 	var wrongOrderNumber;
				// 	for (var i = 0; i < arrayValues.length; i++) {
				// 		//var arrayOrderValidate = arrayValues[i].text.split("*");
				// 		var arrayOrderValidate = arrayValues[i].text.replace('*', '');
				// 		arrayOrderValidate.trim();
				// 		if (arrayOrderValidate.length !== 12) {
				// 			arrayValues = [];
				// 			wrongOrderNumber = true;
				// 			MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("errorMsgWrongOrderNumber"));
				// 			return;
				// 		}
				// 		if (wrongOrderNumber) { // Se codNota estiver vazio ou incompleto não popula arrayFilter com demais filtros
				// 			return;
				// 		}
				// 	}
				// }
				// Fim - Gabriel Aquino - C01621885 - 21/12/2021 - Backlog 355859.

				filterModel.setProperty("/" + property, arrayValues);

				filterModel.setProperty("/tokens" + property, oSelectedItem);

				// Início - Marcell Abreu (C0615452) - 04/08/2020 - Remoção da lógica para limpar multinput de campos dependentes (Task 92476)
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
				// Fim - Marcell Abreu (C0615452) - 04/08/2020 - Remoção da lógica para limpar multinput de campos dependentes	 (Task 92476)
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
			this.setDefaultSystemStatus(); // Marcell Abreu (C0615452) - 03/08/2020 - Reiniciar valor padrão de status (Task 90691)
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
				oVariantModel.setProperty("/VariantsOrder", aVariants);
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
				if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}
				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");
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
				if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}
				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");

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
				if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");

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
				if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");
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
				if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");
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
				if (!(oPersonalizationContainer.containsVariantSet("OrderMaintenanceVariants"))) {
					oPersonalizationContainer.addVariantSet("OrderMaintenanceVariants");
				}

				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("OrderMaintenanceVariants");
				fnCallback(oPersonalizationVariantSet.getVariant(sVariantKey));
			});
		},
		
		// Inicio - Raphael Barros (C0615451) - Navegação para Diligenciamento unificado (TASK 92956)
        onNavigateToDiligence: function(codOrdem){
            this.getView().setBusy(true);
            var i18nModel = this.getView().getModel("i18n").getResourceBundle();
        
            var objKeys =  [{"label": i18nModel.getText("codOrdem"),"key":    codOrdem}],
                hash = "",
                objParams = {};
            
            var filters = [];
        
            filters.push(new Filter("CodOrdem", FilterOperator.EQ, codOrdem));
            
            objParams = {
                    "cardTitle": i18nModel.getText("codOrdem"),
                    "list": "2", // 0 = RequisicaoSet || 1 = ReservaSet || 2 = Both
                    "filters": filters,
                    "formFiltersDashboard": []
                };
            
            objParams.formFiltersDashboard = objKeys.concat(objParams.formFiltersDashboard);
            this.crossAppNavigation(objParams, "DiligenceList");
        },
        
        crossAppNavigation: function (objParams, sObject) {
            var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation"),
                oAppState = oCrossAppNavigator.createEmptyAppState(this.getOwnerComponent()),
                hash = "";
        
            var date = new Date();
            var dateHour = "" + date.getDate() + date.getMonth() + date.getUTCFullYear() + date.getHours() + date.getMinutes() + date.getMilliseconds();
            var storageName = "FilterStorage" + dateHour;
            //Get Storage object to use
            var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);
            //Set data into Storage
            oStorage.put(storageName, JSON.stringify(objParams));
            // Inicio - Raphael Barros (C0615451) - 02.12.2020 - Navegação de retorno das aplicações
            var modelFilter;
            var storageNameViewFilters = "ViewFilter" + dateHour;
            
            var storageNamePlannerDashboard = null;
            var oModelNavigation = sap.ui.getCore().getModel("NavigationParameters");
                if(oModelNavigation){
                    var navigationParameters = oModelNavigation.getData();
                    if(navigationParameters){
                        //propaga o conteudo para a proxima aplicação
                        storageNamePlannerDashboard = "PlannerDashboard" + dateHour;
                        oStorage.put(storageNamePlannerDashboard, JSON.stringify(navigationParameters.filter));
                    }
                }
                if(storageNamePlannerDashboard){
                    modelFilter = this._getModelFilter().getData(); 
                }else{
                    modelFilter = this.getObjFilters(); 
                }
                oStorage.put(storageNameViewFilters, JSON.stringify(modelFilter));
            // Fim - Raphael Barros (C0615451) - 02.12.2020 - Navegação de retorno das aplicações
            hash = (oCrossAppNavigator && oCrossAppNavigator.hrefForExternal({
                target: {
                    semanticObject: sObject,
                    action: "Display"
                },
                params: {
                    "filterName": storageName,
                    "origin": "OrderMaintenance",
                    // Inicio - Raphael Barros (C0615451) - 02.12.2020 - Navegação de retorno das aplicações
                    "viewFilter": storageNameViewFilters,
                    "plannerDashboardFilter": storageNamePlannerDashboard
                // Fim - Raphael Barros (C0615451) - 02.12.2020 - Navegação de retorno das aplicações
                }
            })) || "";
            oCrossAppNavigator.toExternal({
                target: {
                    shellHash: hash
                }
            });
        },
        
        // Início - Gabriel Aquino - (C0621885) - 20/11/2020 - Adequação das aplicações no padrão i18n.
        initTipoOrdemModel: function (){ 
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
                if(oData){
                    var filters = {};
                    filters.TipoOrdem = oData.results;
                    jModelTipoOrdem.setData(filters);
                    context.getView().setModel(jModelTipoOrdem, "FiltroTipoOrdemModel");
                }
              },
              error: function (oData, response) {
                if(oData){
                } 
              }
            });
        },
        getLanguageServices: function(){
            var i18nModel = this.getOwnerComponent().getModel("i18n").getResourceBundle();
            if(i18nModel.sLocale){
                if(i18nModel.sLocale.substring(0, 2) === "pt"){
                    return "P";   
                }else{
                    return "E";
                }
            }
        },
        // Inicio - Raphael Barros (C0615451) - 02.12.2020 - Navegação de retorno das aplicações
        checkReturnNavigation: function(){
            var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);
            var filtersBeforeNavigation = oStorage.get("filtersBeforeNavigation");
            // Se existe, então se trata de um retorno de uma navegação para outra aplicação
            if(filtersBeforeNavigation){
                var objFilters = JSON.parse(filtersBeforeNavigation);
                // Deleta do storage
                oStorage.remove("filtersBeforeNavigation");
                // Recupera o model de filtros, e seta com os valores recuperados
                var oModelFilter = this.getView().getModel("filterOrder");
                oModelFilter.setData(objFilters);
                if(this.plannerDashboard){
                    this.plannerDashboard = false;
                }else{
                    this.onSearch();    
                }
                
            }
            
        },
        //Inicio - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
		uniqueToken: function(array){
		    var uniqueToken = [];
		    var uniqueTokenProperty = [];
			array.forEach(function (token){
			    if (!uniqueTokenProperty.includes(token.getProperty("key"))) {
			        uniqueTokenProperty.push(token.getProperty("key"));
			    }
			});
			array.forEach(function (token){
			    if (uniqueTokenProperty.includes(token.getProperty("key"))) {
			        uniqueToken.push(token);
					uniqueTokenProperty.splice(uniqueTokenProperty.indexOf(token.getProperty("key")), 1);
			    }
			});

			return uniqueToken;
		}
		//Fim - Ricardo Magno (C0622403) - 18/05/2022 - Ajuste tokens do status do sistema
        // Fim - Raphael Barros (C0615451) - 02.12.2020 - Navegação de retorno das aplicações
        // Fim - Gabriel Aquino - (C0621885) - 20/11/2020 - Adequação das aplicações no padrão i18n.
        // Fim - Raphael Barros (C0615451) - Navegação para Diligenciamento unificado (TASK 92956)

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