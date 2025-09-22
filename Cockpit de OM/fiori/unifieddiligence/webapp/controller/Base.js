sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",
	"./Formatter",
	"sap/m/Token",
	"sap/ui/comp/library",
	"sap/m/MessageToast",
], function (JSONModel, Controller, Filter, FilterOperator, Sorter, Formatter, Token, library, MessageToast) {
	"use strict";

	return Controller.extend("UnifiedDiligence.OM-Cockpit-UnifiedDiligence.controller.Base", {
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

			if (this.getView().getProperty("viewName") === "UnifiedDiligence.OM-Cockpit-UnifiedDiligence.view.List") {
				oModel = this.getView().getModel("filter");
			}

			return oModel;
		},

		_getFragmentName: function (fragmentName) {
			if (this.getView().getProperty("viewName") === "UnifiedDiligence.OM-Cockpit-UnifiedDiligence.view.List") {
				return fragmentName + "Dialog";
			}
		},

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
			// Início - Gabriel Aquino - C0621885 - 17/05/2022 - Inclusão do campo Revisão.
			obj.Review = (oModel.getProperty("/Review") === undefined ? "" : oModel.getProperty("/Review"));
			// Fim - Gabriel Aquino - C0621885 - 17/05/2022 - Inclusão do campo Revisão.
			obj.CenterPlanningGroup = (oModel.getProperty("/CenterPlanningGroup") === undefined ? "" : oModel.getProperty(
				"/CenterPlanningGroup"));
			obj.PlanningGroup = (oModel.getProperty("/PlanningGroup") === undefined ? "" : oModel.getProperty("/PlanningGroup"));
			obj.UserStatus = (oModel.getProperty("/UserStatus") === undefined ? "" : oModel.getProperty("/UserStatus"));
			obj.SystemStatus = (oModel.getProperty("/SystemStatus") === undefined ? "" : oModel.getProperty("/SystemStatus"));

			obj.Material = (oModel.getProperty("/Material") === undefined ? "" : oModel.getProperty("/Material"));
			obj.DischargePoint = (oModel.getProperty("/DischargePoint") === undefined ? "" : oModel.getProperty("/DischargePoint"));
			obj.Reserve = (oModel.getProperty("/Reserve") === undefined ? "" : oModel.getProperty("/Reserve"));
			obj.Request = (oModel.getProperty("/Request") === undefined ? "" : oModel.getProperty("/Request"));
			obj.Demand = (oModel.getProperty("/Demand") === undefined ? "" : oModel.getProperty("/Demand"));
			obj.Provider = (oModel.getProperty("/Provider") === undefined ? "" : oModel.getProperty("/Provider"));
			obj.Contract = (oModel.getProperty("/Contract") === undefined ? "" : oModel.getProperty("/Contract"));

			obj.Receiver = (oModel.getProperty("/Receiver") === undefined ? "" : oModel.getProperty("/Receiver"));
			obj.Requester = (oModel.getProperty("/Requester") === undefined ? "" : oModel.getProperty("/Requester"));
			obj.PartNumber = (oModel.getProperty("/PartNumber") === undefined ? "" : oModel.getProperty("/PartNumber"));

			obj.StatusStep = (oModel.getProperty("/selectedKeysStatusStep") === undefined ? "" : oModel.getProperty("/selectedKeysStatusStep"));
			 //Inicio - 16/20/2020 - Marcell Abreu (c0615452) - Adequação do filtro Status Etapa/Entrega
			 obj.StatusEntrega = (oModel.getProperty("/selectedKeysStatusEntrega") === undefined ? "" : oModel.getProperty("/selectedKeysStatusEntrega"));
			 //Fim - 16/20/2020 - Marcell Abreu (c0615452) - Adequação do filtro Status Etapa/Entrega
			obj.ShippingDate = (oModel.getProperty("/shippingDateSelected") === undefined ? "" : oModel.getProperty("/shippingDateSelected"));
			obj.Rejected = (oModel.getProperty("/Rejected") === undefined ? false : oModel.getProperty("/Rejected"));
			obj.Relevance = (oModel.getProperty("/selectedKeysRelevance") === undefined ? "" : oModel.getProperty("/selectedKeysRelevance"));
			obj.StatusQt = (oModel.getProperty("/selectedKeysStatusQt") === undefined ? "" : oModel.getProperty("/selectedKeysStatusQt"));

			// Início - Marcell Abreu (C0615452) - 10/09/2020 - Inclusão do campo Ativo Crítico (Task 109723 )
			obj.AtivoCritico = (oModel.getProperty("/AtivoCritico") === undefined ? "" : oModel.getProperty("/AtivoCritico"));
			// Fim - Marcell Abreu (C0615452) - 10/09/2020 - Inclusão do campo Ativo Crítico (Task 109723 )
			
			// Início - Marcell Abreu (C0615452) - 14/09/2020 - Inclusão do campo Tipo de Pesquisa (Task 110842 )
			obj.selectedKeysSearchType = (oModel.getProperty("/selectedKeysSearchType") === undefined ? "" : oModel.getProperty("/selectedKeysSearchType"));
			// Fim - Marcell Abreu (C0615452) - 14/09/2020 - Inclusão do campo Tipo de Pesquisa (Task 110842 )
			
			// Início - Marcell Abreu (C0615452) - 21/09/2020 - Desmembramento filtro Data Necessidade/Remessa
			//obj.fromRequirementDate = (oModel.getProperty("/dateValueDataNecessidade") === undefined ? "" : oModel.getProperty("/dateValueDataNecessidade"));
			//obj.toRequirementDate = (oModel.getProperty("/secondDateValueDataNecessidade") === undefined ? "" : oModel.getProperty("/secondDateValueDataNecessidade"));
			obj.requirementDate = (oModel.getProperty("/requirementDateSelected") === undefined ? "" : oModel.getProperty("/requirementDateSelected"));
			// Fim - Marcell Abreu (C0615452) - 21/09/2020 -  Desmembramento filtro Data Necessidade/Remessa
			
			// Início - Marcell Abreu (C0615452) - 07/10/2020 - Inclusão dos campos de gerencia (Task 127923 )
			obj.DirExec = (oModel.getProperty("/DirExec") === undefined ? "" : oModel.getProperty("/DirExec"));
			obj.Dir  = (oModel.getProperty("/Dir") === undefined ? "" : oModel.getProperty("/Dir"));
			obj.GerExec = (oModel.getProperty("/GerExec") === undefined ? "" : oModel.getProperty("/GerExec"));
			obj.GerArea = (oModel.getProperty("/GerArea") === undefined ? "" : oModel.getProperty("/GerArea"));
			obj.Superv = (oModel.getProperty("/Superv") === undefined ? "" : oModel.getProperty("/Superv"));
			// Fim - Marcell Abreu (C0615452) - 07/10/2020 - Inclusão dos campos de gerencia (Task 127923 )

			// Inicio - Ricardo Magno (C0622403) - 04/02/2022 - Inclusão do campo Centro Custo
			obj.CostCenter = (oModel.getProperty("/CostCenter") === undefined ? "" : oModel.getProperty("/CostCenter"));
			// Fim - Ricardo Magno (C0622403) - 04/02/2022 - Inclusão do campo Centro Custo
			
			// Inicio - Ricardo Ferreira - C0622403 - 15/03/2023 - Backlog 888724 - Inclusão do campo Equipamento na aplicação do Diligenciamento Unificado.
			obj.Equipamento = (oModel.getProperty("/Equipment") === undefined ? "" : oModel.getProperty("/Equipment"));
			// Fim - Ricardo Ferreira - C0622403 - 15/03/2023 - Backlog 888724 - Inclusão do campo Equipamento na aplicação do Diligenciamento Unificado.
	
			//Início - Gabriel Aquino - C0621885 - 31/01/2023 - Inclusão do campo Descr. Centro Custo.
			obj.DescCostCenter = (oModel.getProperty("/DescCostCenter") === undefined ? "" : oModel.getProperty("/DescCostCenter"));
			//Fim - Gabriel Aquino - C0621885 - 31/01/2023 - Inclusão do campo Descr. Centro Custo.
			
			//Início - Gabriel Aquino - C0621885 - 31/01/2023 - Inclusão do campo Descr. Conta Razão.
			obj.DescContaRazao = (oModel.getProperty("/DescContaRazao") === undefined ? "" : oModel.getProperty("/DescContaRazao"));
			//Fim - Gabriel Aquino - C0621885 - 31/01/2023 - Inclusão do campo Descr. Conta Razão.
			
			//Início - Gabriel Aquino - C0621885 - 26/04/2023 - Identificação do Tipo REQ/RES na exportação.
			obj.Tipo = (oModel.getProperty("/Tipo") === undefined ? "" : oModel.getProperty("/Tipo"));
			//Fim - Gabriel Aquino - C0621885 - 26/04/2023 - Identificação do Tipo REQ/RES na exportação.
			
            //Início - Gabriel Aquino - C0621885 - 10/07/2023 - Multiplicação dos campos: Valor Pedido X Item do Pedido.
            //Campo no HANA
			obj.ValorPedido = (oModel.getProperty("/ValorPedido") === undefined ? "" : oModel.getProperty("/ValorPedido"));
			//Fim - Gabriel Aquino - C0621885 - 10/07/2023 - Multiplicação dos campos: Valor Pedido X Item do Pedido.
			
			//Início - Gabriel Aquino - C0621885 - 25/07/2023 - Inclusão do campo Status de erro de processamento.
			obj.StatusProcRequisicao = (oModel.getProperty("/StatusProcRequisicao") === undefined ? "" : oModel.getProperty("/StatusProcRequisicao"));
			//Fim - Gabriel Aquino - C0621885 - 25/07/2023 - Inclusão do campo Status de erro de processamento.
			
			//Início - Gabriel Aquino - C0621885 - 03/08/2023 - Inclusão do campo Processamento do Pedido.
			obj.MsgProcPedido = (oModel.getProperty("/MsgProcPedido") === undefined ? "" : oModel.getProperty("/MsgProcPedido"));
			//Fim - Gabriel Aquino - C0621885 - 03/08/2023 - Inclusão do campo Processamento do Pedido
			
			//Início - Gabriel Aquino - C0621885 - 28/11/2023 - Inclusão do campo Tipo de Movimento.-->
			obj.TipoMovimento = (oModel.getProperty("/TipoMovimento") === undefined ? "" : oModel.getProperty("/TipoMovimento"));
			//Fim - Gabriel Aquino - C0621885 - 28/11/2023 - Inclusão do campo Tipo de Movimento
			
			//Início - Gabriel Aquino - C0621885 - 26/02/2024 - Filtro pra itens eliminados (pedido).
            obj.PedidoRejeitado = (oModel.getProperty("/PedidoRejeitado") === undefined ? "" : oModel.getProperty("/PedidoRejeitado"));
            //Fim - Gabriel Aquino - C0621885 - 26/02/2024 - Filtro pra itens eliminados (pedido).
			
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

			this[dialogName] = sap.ui.xmlfragment("UnifiedDiligence.OM-Cockpit-UnifiedDiligence.view.fragments_filter." + fragmentName, this);
			this.getView().addDependent(this[dialogName]);
			jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this[dialogName]);

			// Início - Marcell Abreu (C0615452) - 11/09/2020 - Ajustes Performance (Task 97953)
			//this[dialogName].setSupportRanges(true);
			// Fim - Marcell Abreu (C0615452) - 11/09/2020 - Ajustes Performance (Task 97953)

			this._buildDialogTable(dialogName, entity, arrayFilter);

			this.setTokens(input.getTokens(), entity, dialogName, fragmentName);
			this[dialogName].update();
			this[dialogName].open();
		},

		setTokens: function (tokens, entity, dialogName, fragmentName) {	
			//Inicio - Ricardo Magno (C0622403) - 30/03/2022 - Ajuste tokens do status do sistema
			if(dialogName === "SystemStatusDialog"){
				tokens = this.uniqueToken(tokens);
			}
			//Fim - Ricardo Magno (C0622403) - 30/03/2022 - Ajuste tokens do status do sistema
		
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
				//Inicio - Raphael Barros (C0615451) - Adequação da aplicação para padrão i18n
				oModelTranslate = oModelColumns;
				var columnEntity = oModelColumns.getProperty("/" + entity);
				var i18nModel = this.getView().getModel("i18n").getResourceBundle();
				for(var i=0; i<columnEntity.length; i++){
					if(columnEntity[i].label){
						columnEntity[i].label = i18nModel.getText(columnEntity[i].label);
					}
				}
				oModelTranslate.setProperty("/cols", columnEntity);
				//Fim - Raphael Barros (C0615451) - Adequação da aplicação para padrão i18n
			this[dialogName].getTableAsync().then(function (oTable) {
				//Inicio - Raphael Barros (C0615451) - Adequação da aplicação para padrão i18n
				//var columnList = oModelColumns.getProperty("/" + entity);
				var columnList = oModelTranslate.getProperty("/" + entity);
				//Fim - Raphael Barros (C0615451) - Adequação da aplicação para padrão i18n

				oTable.setModel(oModel);

				// Início - Marcell Abreu (C0615452) - 11/09/2020 - Ajustes Performance (Task 90229)
				oTable.setEnableSelectAll(false);
				// Início - Marcell Abreu (C0615452) - 11/09/2020 - Ajustes Performance (Task 90229)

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
				//Inicio - Raphael Barros (C0615451) - Adequação da aplicação para padrão i18n
				//colsModel.setProperty("/cols", oModelColumns.getProperty("/" + entity));
				colsModel.setProperty("/cols", oModelTranslate.getProperty("/" + entity));
				//Fim - Raphael Barros (C0615451) - Adequação da aplicação para padrão i18n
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
						oTable.setBusy(false);
					}.bind(this));
				}*/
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
			//Início - 18.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro 
			var serviceLanguage = this.getLanguageServices();
			//Fim - 18.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro 
			
			//
			var oFilter = [];
			
			// Início - Raphael Barros (C0615451) - 15/09/2020 - Validar se campo foi informado com 12 posições (Task 86035)
            var wrongNoteNumber = false;
            // Início - Gabriel Aquino (C0621885) - 21/01/2021 - Validar se campo foi preenchido com 10 posições.
            var wrongCodReserva = false;
            // Fim - Gabriel Aquino (C0621885) - 21/01/2021 - Validar se campo foi preenchido com 10 posições.
            // Início - Gabriel Aquino (C0621885) - 22/01/2021 - Validar se campo foi preenchido com 10 posições.
            var wrongCodRequisicao = false;
            // Fim - Gabriel Aquino (C0621885) - 22/01/2021 - Validar se campo foi preenchido com 10 posições.
            var context = this;
            // Fim - Raphael Barros (C0615451) - 15/09/2020 - Validar se campo foi informado com 12 posições (Task 86035)
            // Início - Raphael Barros (C0615451) - 16/09/2020 - Incluir Centro de localização no filtro (Task 113563)
            var locationCenter = filterModel.getProperty("/LocationCenter");
            // Inicio - Ricardo Magno - (C0622403) - 08/02/2022 -Inserir uma relação de Ordens no campo numero da Ordem do Diligenciamento.
            var wrongOrderNumber = false;
            // Fim - Ricardo Magno - (C0622403) - 08/02/2022 -Inserir uma relação de Ordens no campo numero da Ordem do Diligenciamento.
            
            if (dialog === "LocationInstallationDialog") {
				if (locationCenter.length > 0) {
					locationCenter.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("CentroLocalizacao", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
			}
            // Fim - Raphael Barros (C0615451) - 16/09/2020 - Incluir Centro de localização no filtro (Task 113563)
			
			// Início - Raphael Barros (C0615451) - 17/09/2020 - Incluir Centro de Planejamento no filtro (Task 113566)
			var centerWorkCenter = filterModel.getProperty("/CenterWorkCenter");
			var centerPlanningGroup = filterModel.getProperty("/CenterPlanningGroup");
			if (dialog === "PlanningGroupDialog") {
				if (centerPlanningGroup.length > 0) {
					centerPlanningGroup.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
			}
			// Fim - Raphael Barros (C0615451) - 17/09/2020 - Incluir Centro de Planejamento no filtro (Task 113566)
			
			// Início - Gabriel Aquino - C0621885 - 16/05/2022 - Filtrar pelo Centro informado.
			if (dialog === "ReviewDialog") {
				if (centerPlanningGroup.length > 0) {
					centerPlanningGroup.forEach(function (center) {
						if (!context._isRanger(center.text)) {
							arrayFilter.push(new Filter("Centro", FilterOperator.EQ, center.key));
						}
					}.bind(context));
				}
			}
			// Fim - Gabriel Aquino - C0621885 - 16/05/2022 - Filtrar pelo Centro informado.
			
			//Início - 18.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro
			if (dialog === "UserStatusDialog") {
				arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
				// Início - Gabriel Aquino - C0621885 - 03/06/2022 - Resolução do bug Filtro status de usuario duplicando valores.
				arrayFilter.push(new Filter("EsquemaStatus", FilterOperator.EQ, "YPMORD"));
				// Fim - Gabriel Aquino - C0621885 - 03/06/2022 - Resolução do bug Filtro status de usuario duplicando valores.
			}	
			if (dialog === "SystemStatusDialog") {
				arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			}
			if (dialog === "MaterialDialog") {
				arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			}
			if (dialog === "DischargePointDialog") {
				arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			}
			//Fim - 13.11.2020 - Raphael Barros (C0615451) - Adequação do idioma nas requisições dos serviços de filtro
			// Início - Gabriel Aquino - C0621885 - 22/06/2022 - Adequanção de múltiplas entradas no campo Centro Custo.
			if (dialog === "CostCenterDialog") {
				arrayFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));
			}
			// Fim - Gabriel Aquino - C0621885 - 22/06/2022 - Adequanção de múltiplas entradas no campo Centro Custo.
			// Início - Raphael Barros (C0615451) - 17/09/2020 - Incluir Centro - Centro de trabalho no filtro (113564)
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
			// Fim - Raphael Barros (C0615451) - 17/09/2020 - Incluir Centro - Centro de trabalho no filtro (113564)
			
			// Início - Marcell Abreu (C0615452) - 09/10/2020 - Inclusão dos filtros de Diretoria (Task )

			if (dialog === "DirDialog") {
				var dirExec = filterModel.getProperty("/DirExec");
				if(dirExec){
					if (dirExec.length > 0) {
						dirExec.forEach(function (dirExecValue) {
							if (!context._isRanger(dirExecValue.text)) {
								arrayFilter.push(new Filter("DirExec", FilterOperator.EQ, dirExecValue.key));
							}
						}.bind(context));
					}
				}
			}
			
			if (dialog === "GerExecDialog") {
				var dir = filterModel.getProperty("/Dir");
				if(dir){
					if (dir.length > 0) {
						dir.forEach(function (dirValue) {
							if (!context._isRanger(dirValue.text)) {
								arrayFilter.push(new Filter("Dir", FilterOperator.EQ, dirValue.key));
							}
						}.bind(context));
					}
				}
			}
			
			if (dialog === "GerAreaDialog") {
				var gerExec = filterModel.getProperty("/GerExec");
				if(gerExec){
					if (gerExec.length > 0) {
						gerExec.forEach(function (gerExecValue) {
							if (!context._isRanger(gerExecValue.text)) {
								arrayFilter.push(new Filter("GerExec", FilterOperator.EQ, gerExecValue.key));
							}
						}.bind(context));
					}
				}
			}
			
			if (dialog === "SupervDialog") {
				var gerArea = filterModel.getProperty("/GerArea");
				if(gerArea){
					if (gerArea.length > 0) {
						gerArea.forEach(function (gerAreaValue) {
							if (!context._isRanger(gerAreaValue.text)) {
								arrayFilter.push(new Filter("GerArea", FilterOperator.EQ, gerAreaValue.key));
							}
						}.bind(context));
					}
				}
			}
			// Fim - Marcell Abreu (C0615452) - 09/10/2020 - Inclusão dos filtros de Diretoria (Task )
			
			filters.forEach(function (filter) {
				if (filter.getValue() !== "") {
					// Início - Raphael Barros (C0615451) - 15/09/2020 - Validar se campo foi informado com 12 posições (Task )
					// Se ajuda de pesquisa é do número da ordem: o Campo CodOrdem precisa estar preenchido com o número da ordem com 12 caracteres
					if (dialog === "OrderNumberDialog") {
                    // Inicio - Ricardo Magno - (C0622403) - 08/02/2022 - Inserir uma relação de Ordens no campo numero da Ordem do Diligenciamento.
						var filterValidate = filter.getValue().toLowerCase().split(";");
						for (var i = 0; i < filterValidate.length; i++) {
							if ((filter.getProperty("name") === "CodOrdem") && (filterValidate[i].length !== 12)) {
								arrayFilter = [];
								wrongOrderNumber = true;
								MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("errorMsgWrongOrderNumber"));
								return;
							}
							if (wrongOrderNumber) {
								return;
							}
						}
					// Fim - Ricardo Magno - (C0622403) - 08/02/2022 - Inserir uma relação de Ordens no campo numero da Ordem do Diligenciamento.
					}
					// Fim - Raphael Barros (C0615451) - 15/09/2020 - Validar se campo foi informado com 12 posições (Task 86035)
					
					// Início - Gabriel Aquino - (C0621885) - 20/01/2021 - Validar se campo foi informado com 8 posições.
					// Se ajuda de pesquisa é do número da Reserva: o Campo codReserva precisa estar preenchido com o número da ordem com 10 caracteres.
					// if (dialog === "ReserveDialog") {
					// 	if ((filter.getProperty("name") === "CodReserva") && (filter.getValue().length <8)) {
					// 		arrayFilter = [];
					// 		wrongCodReserva = true;
					// 		MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("msgTShowQuantPosicReserv"));
					// 		return;
					// 	}
						if (wrongCodReserva) { // Se codNota estiver vazio ou incompleto não popula arrayFilter com demais filtros
							return;
						}
					// }
					// Fim - Gabriel Aquino - (C0621885) - 20/01/2021 - Validar se campo foi informado com 8 posições.
					
					// Início - Gabriel Aquino - (C0621885) - 22/01/2021 - Validar se campo foi informado com 10 posições.
					// Se ajuda de pesquisa é do número da Reserva: o Campo codReserva precisa estar preenchido com o número da ordem com 10 caracteres.
					// if (dialog === "RequestDialog") {
					// 	if ((filter.getProperty("name") === "CodRequisicao") && (filter.getValue().length !== 10)) {
					// 		arrayFilter = [];
					// 		wrongCodRequisicao = true;
					// 		MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("msgTShowQuantPosicRequis"));
					// 		return;
					// 	}
						if (wrongCodRequisicao) { // Se codNota estiver vazio ou incompleto não popula arrayFilter com demais filtros
							return;
						 }
					// }
					// Fim - Gabriel Aquino - (C0621885) - 22/01/2021 - Validar se campo foi informado com 10 posições.
					
					var filterSplit = filter.getValue().toLowerCase().split(";");

					if (filterSplit.length === 1) {
						arrayFilter.push(new Filter(filter.getName(), FilterOperator.Contains, filterSplit));
					} else {
						for (var i = 0; i < filterSplit.length; i++) {
							arrayFilter.push(new Filter(filter.getName(), FilterOperator.Contains, filterSplit[i]));
						}
					}
					
					// Início - Raphael Barros (C0615451) - 15/09/2020 - Validar se campo foi informado com 12 posições (Task 97947 )
				} else {
					if ((dialog === "OrderNumberDialog") && (filter.getProperty("name") === "CodOrdem")) {
						arrayFilter = [];
						// Início - Gabriel Aquino - C0621885 - 31/05/2023 - Correção de erro de verificação de 12 posições.
						//wrongNoteNumber = true;
						wrongOrderNumber  = true;
						// Fim - Gabriel Aquino - C0621885 - 31/05/2023 - Correção de erro de verificação de 12 posições.
						MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("errorMsgWrongOrderNumber"));
					}
					// Início - Gabriel Aquino - (C0621885) - 20/01/2021 - Validar se campo foi informado com 8 posições.
					// if ((dialog === "ReserveDialog") && (filter.getProperty("name") === "CodReserva")) {
					// 		arrayFilter = [];
					// 		wrongCodReserva = true;
					// 		MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("msgTShowQuantPosicReserv"));
					// 	}
					// Fim - Gabriel Aquino - (C0621885) - 20/01/2021 - Validar se campo foi informado com 8 posições.
					// Início - Gabriel Aquino - (C0621885) - 22/01/2021 - Validar se campo foi informado com 10 posições.
					// if ((dialog === "RequestDialog") && (filter.getProperty("name") === "CodRequisicao")) {
					// 		arrayFilter = [];
					// 		wrongCodRequisicao = true;
					// 		MessageToast.show(context.getView().getModel("i18n").getResourceBundle().getText("msgTShowQuantPosicRequis"));
					// 	}
					// Fim - Gabriel Aquino - (C0621885) - 22/01/2021 - Validar se campo foi informado com 10 posições.
				} 
				// Fim - Raphael Barros (C0615451) - 15/09/2020 - Validar se campo foi informado com 12 posições (Task 97947)
					
			});
			// Início - Raphael Barros (C0615451) - 30/07/2020 - Validar se campo foi informado com 12 posições (Task 86035)
			//this._searchDialogTable(dialog, arrayFilter);
			// Início - Gabriel Aquino - C0621885 - 31/05/2023 - Correção de erro de verificação de 12 posições.
			//if((dialog === "OrderNumberDialog") && (!wrongNoteNumber)){
			if((dialog === "OrderNumberDialog") && (!wrongOrderNumber)) {
			// Fim - Gabriel Aquino - C0621885 - 31/05/2023 - Correção de erro de verificação de 12 posições.
                this._searchDialogTable(dialog, arrayFilter);    
             } // else 
            
            // Início - Gabriel Aquino - (C0621885) - 20/01/2021 - Validar se campo foi informado com 8 posições.
			// if((dialog === "ReserveDialog") && (!wrongCodReserva)){
   //             this._searchDialogTable(dialog, arrayFilter);    
   //         }
			// Fim - Gabriel Aquino - (C0621885) - 20/01/2021 - Validar se campo foi informado com 8 posições.
			// Início - Gabriel Aquino - (C0621885) - 22/01/2021 - Validar se campo foi informado com 10 posições.
			// if((dialog === "RequestDialog") && (!wrongCodRequisicao)){
   //             this._searchDialogTable(dialog, arrayFilter);    
   //         }
			// Fim - Gabriel Aquino - (C0621885) - 22/01/2021 - Validar se campo foi informado com 10 posições. 
             else if((dialog !== "OrderNumberDialog")) { //&& (dialog !== "ReserveDialog") && (dialog !=="RequestDialog")) { 
             	this._searchDialogTable(dialog, arrayFilter);
             }
			// Fim - Raphael Barros (C0615451) - 30/07/2020 - Validar se campo foi informado com 12 posições (Task 86035)
            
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
		
			//Inicio - Ricardo Magno (C0622403) - 30/03/2022 - Ajuste tokens do status do sistema
			if(dialog === "SystemStatusDialog"){
				oSelectedItem = this.uniqueToken(oSelectedItem);
			}
			//Fim - Ricardo Magno (C0622403) - 30/03/2022 - Ajuste tokens do status do sistema
	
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

				// Início - Marcell Abreu (C0615452) - 15/09/2020 - Remoção da lógica para limpar multinput de campos dependentes (Task 97949)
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
				// Fim - Marcell Abreu (C0615452) - 15/09/2020 - Remoção da lógica para limpar multinput de campos dependentes	 (Task 97949)
			}


			this[dialog].close();
			this.fetchingVariants();
		},

		onDialogCancelPress: function () {
			var filterModel = this._getModelFilter();
			var dialog = filterModel.getProperty("/currentOpenDialog");
			this[dialog].close();
		},

		filterChanged: function (property) {
			var filterModel = this._getModelFilter();
			var oFieldMapModel = this.getView().getModel("oFieldMapModel");
			var fields = oFieldMapModel.getProperty("/" + property);

			if (fields) {
				fields.forEach(function (field) {
					filterModel.setProperty("/" + field.property, "");
				});
			}
		},

		onChangeShippingDate: function (date) {
			var arrayDate = date.getParameters().value.replace(/\s+/g, '').split("-");
			var filterModel = this._getModelFilter();

			filterModel.setProperty("/shippingDateSelected", arrayDate);

			this.fetchingVariants();
		},
        // Inicio - Marcell Abreu - 21/09/2020 - Desmembramento do campo de Data
		onChangeRequirementDate: function (date) {
			var arrayDate = date.getParameters().value.replace(/\s+/g, '').split("-");
			var filterModel = this._getModelFilter();

			filterModel.setProperty("/requirementDateSelected", arrayDate);
			
			this.fetchingVariants();
		},
		onRequirementDateChangeVariantManagement: function (list) {
			var filterModel = this._getModelFilter();

			filterModel.setProperty("/requirementDateSelected", list);

			if (list.length > 0) {
				var date1 = list[0].split("/");
				filterModel.setProperty("/dateValueDataNecessidade", new Date(date1[2], (date1[1] - 1), date1[0]));

				if (list.length > 1) {
					var date2 = list[1].split("/");
					filterModel.setProperty("/secondDateValueDataNecessidade", new Date(date2[2], (date2[1] - 1), date2[0]));
				}
			} else {
				filterModel.setProperty("/dateValueDataNecessidade", null);
				filterModel.setProperty("/secondDateValueDataNecessidade", null);
			}
		},
		// Fim - Marcell Abreu - 21/09/2020 - Desmembramento do campo de Data
		onShippingDateChangeVariantManagement: function (list) {
			var filterModel = this._getModelFilter();

			filterModel.setProperty("/shippingDateSelected", list);

			if (list.length > 0) {
				var date1 = list[0].split("/");
				filterModel.setProperty("/dateValueDataRemessa", new Date(date1[2], (date1[1] - 1), date1[0]));

				if (list.length > 1) {
					var date2 = list[1].split("/");
					filterModel.setProperty("/secondDateValueDataRemessa", new Date(date2[2], (date2[1] - 1), date2[0]));
				}
			} else {
				filterModel.setProperty("/dateValueDataRemessa", null);
				filterModel.setProperty("/secondDateValueDataRemessa", null);
			}
		},

		onRejectedChange: function (state) {
			var filterModel = this._getModelFilter();
			//Início - Gabriel Aquino - C0621885 - 26/02/2024 - Adequação do Item Rejeitado (Req).
			filterModel.setProperty("/Rejected", state.getParameters().state);
			//Fim - Gabriel Aquino - C0621885 - 26/02/2024 - Adequação do Item Rejeitado (Req).

			this.fetchingVariants();
		},

		//Início - Gabriel Aquino - C0621885 - 26/02/2024 - Adequação do Pedido Rejeitado (Ped).
		onPurchaseRejectedChange: function (state) {
			var filterModel = this._getModelFilter();
			
			filterModel.setProperty("/PedidoRejeitado", state.getParameters().state);

			this.fetchingVariants();
		},
		//Fim - Gabriel Aquino - C0621885 - 26/02/2024 - Adequação do Pedido Rejeitado (Ped).

		_getObjectsFromComboBox: function (list) {
			return list.map(function (item) {
				return {
					key: item.getKey(),
					text: item.getText()
				};
			});
		},

		onPressClearFilterBar: function () {
			this.clearFilter();
			// Início - Gabriel Aquino (C0621885) - 26/10/2020 - Campo Status Sistema com valores Default.
			this.setDefaultSystemStatus();
			// Fim - Gabriel Aquino (C0621885) - 26/10/2020 - Campo Status Sistema com valores Default.
		},

		clearFilter: function () {
			var obj = this.getObjFilters(),
				filterModel = this._getModelFilter();

			Object.getOwnPropertyNames(obj).forEach(function (prop) {
				obj[prop] = "";
			});

			filterModel.setData(obj);
			//Seta os valores e as seleções nos campos especiais dos filtros
			this._setDataOnSpecialFilters(obj);
			this.hideCustomFields();
		},

		///////////////////////////////// Variant Management /////////////////////////////////
		fetchingVariants: function () {
			var oVariantMgmtControl = this.getView().byId("variantManagement"),
				oVariantModel = new JSONModel();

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
				oVariantModel.setProperty("/VariantsDiligence", aVariants);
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
		 	 if (!(oPersonalizationContainer.containsVariantSet("DiligenceVariants"))) {
		 	 	oPersonalizationContainer.addVariantSet("DiligenceVariants");
		 	 }
		 	// get the variant set
		 	oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("DiligenceVariants");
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
				if (!(oPersonalizationContainer.containsVariantSet("DiligenceVariants"))) {
					oPersonalizationContainer.addVariantSet("DiligenceVariants");
				}
				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("DiligenceVariants");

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
			// Inicio - Raphael Barros (C0615451) - Adequação dos apontamentos dos textos
				var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// FIm -Raphael Barros (C0615451) - Adequação dos apontamentos dos textos 
	
			this._oPersonalizationContainer.fail(function () {
				MessageToast.show(i18nModel.getText("msgErroConcluirAcao"));
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				if (!(oPersonalizationContainer.containsVariantSet("DiligenceVariants"))) {
					oPersonalizationContainer.addVariantSet("DiligenceVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("DiligenceVariants");

				if (variant !== "*standard*") {
					oPersonalizationVariantSet.setCurrentVariantKey(variant);
				} else {
					oPersonalizationVariantSet.setCurrentVariantKey(null);
				}

				oPersonalizationContainer.save().fail(function () {

					fnCallback(false);
				}).done(function () {
					fnCallback(true);
				}.bind(this));
			}.bind(this));
		},

		renameVariants: function (aVariant, fnCallback) {
			var oPersonalizationVariantSet = {};
			// Inicio - Raphael Barros (C0615451) - Adequação dos apontamentos dos textos
				var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// FIm -Raphael Barros (C0615451) - Adequação dos apontamentos dos textos 
			this._oPersonalizationContainer.fail(function () {
				MessageToast.show(i18nModel.getText("msgErroConcluirAcao"));
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				if (!(oPersonalizationContainer.containsVariantSet("DiligenceVariants"))) {
					oPersonalizationContainer.addVariantSet("DiligenceVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("DiligenceVariants");
				var variant;
				aVariant.forEach(function (avariant) {
					if (avariant.name) {
						variant = oPersonalizationVariantSet.getVariant(avariant.key);
						variant._oVariantName = avariant.name;
					}
				});

				oPersonalizationContainer.save().fail(function () {
					MessageToast.show(i18nModel.getText("msgErroConcluirAcao"));
					fnCallback(false);
				}).done(function () {
					fnCallback(true);
				}.bind(this));
			}.bind(this));
		},

		deleteVariants: function (aVariantKeys, fnCallback) {
			var oPersonalizationVariantSet = {};
			// Inicio - Raphael Barros (C0615451) - Adequação dos apontamentos dos textos
				var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// FIm -Raphael Barros (C0615451) - Adequação dos apontamentos dos textos 
			this._oPersonalizationContainer.fail(function () {
				MessageToast.show(i18nModel.getText("msgErroConcluirAcao"));
			});
			this._oPersonalizationContainer.done(function (oPersonalizationContainer) {
				if (!(oPersonalizationContainer.containsVariantSet("DiligenceVariants"))) {
					oPersonalizationContainer.addVariantSet("DiligenceVariants");
				}
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("DiligenceVariants");
				for (var iCount = 0; iCount < aVariantKeys.length; iCount++) {
					if (aVariantKeys[iCount]) {
						oPersonalizationVariantSet.delVariant(aVariantKeys[iCount]);
					}
				}
				oPersonalizationContainer.save().fail(function () {
					MessageToast.show(i18nModel.getText("msgErroConcluirAcao"));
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
						//Seta os valores e as seleções nos campos especiais dos filtros
						this._setDataOnSpecialFilters(objFilter);
						// Inicio - Ricardo Magno (C0622403) - 22/03/2023 - 880349 - Atualizar campos em tela pela mudança de variants
						this.changeSearchTypes(oEvent);
						// Fim - Ricardo Magno (C0622403) - 22/03/2023 - 880349 - Atualizar campos em tela pela mudança de variants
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
				if (!(oPersonalizationContainer.containsVariantSet("DiligenceVariants"))) {
					oPersonalizationContainer.addVariantSet("DiligenceVariants");
				}

				// get the variant set
				oPersonalizationVariantSet = oPersonalizationContainer.getVariantSet("DiligenceVariants");
				fnCallback(oPersonalizationVariantSet.getVariant(sVariantKey));
			});
		},

		_setDataOnSpecialFilters: function (objFilter) {
			var oModelFilter = this._getModelFilter();

			// Inicio - Marcell Abreu - 21/09/2020 - Inclusão do campo Tipo de Pesquisa
				if (objFilter.selectedKeysSearchType.length > 0) {
				var list = [];

				objFilter.selectedKeysSearchType.forEach(function (status) {
					list.push(status);
				});

				oModelFilter.setProperty("/selectedKeysSearchType", list);
			} else if (objFilter.Relevance.length === 0) {
				oModelFilter.setProperty("/selectedKeysSearchType", []);
			}
			// Fim - Marcell Abreu - 21/09/2020 - Inclusão do campo Tipo de Pesquisa
			
			if (objFilter.Relevance.length > 0) {
				var list = [];

				objFilter.Relevance.forEach(function (status) {
					list.push(status);
				});

				oModelFilter.setProperty("/selectedKeysRelevance", list);
			} else if (objFilter.Relevance.length === 0) {
				oModelFilter.setProperty("/selectedKeysRelevance", []);
			}

			if (objFilter.StatusQt.length > 0) {
				var list = [];

				objFilter.StatusQt.forEach(function (status) {
					list.push(status);
				});

				oModelFilter.setProperty("/selectedKeysStatusQt", list);
			} else if (objFilter.StatusQt.length === 0) {
				oModelFilter.setProperty("/selectedKeysStatusQt", []);
			}

			if (objFilter.StatusStep.length > 0) {
				var list = [];

				objFilter.StatusStep.forEach(function (status) {
					list.push(status);
				});

				oModelFilter.setProperty("/selectedKeysStatusStep", list);
			} else if (objFilter.StatusQt.length === 0) {
				oModelFilter.setProperty("/selectedKeysStatusStep", []);
			}

			if (objFilter.ShippingDate.length > 0) {
				var list = [];

				objFilter.ShippingDate.forEach(function (status) {
					list.push(status);
				});

				this.onShippingDateChangeVariantManagement(list);
			} else if (objFilter.ShippingDate.length === 0) {
				this.onShippingDateChangeVariantManagement("");
			}
		},
		//Inicio - 18.11.2020 - Raphael Barros (C0615451) - Adequação das aplicações no padrão i18n
		getLanguageServices: function(){
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
            if(i18nModel.sLocale){
            	if(i18nModel.sLocale.substring(0, 2) === "pt"){
            		return "P";	
            	}else{
            		return "E";
            	}
            }
		},
		//Fim - 18.11.2020 - Raphael Barros (C0615451) - Adequação das aplicações no padrão i18n
		//Inicio - Ricardo Magno (C0622403) - 30/03/2022 - Ajuste tokens do status do sistema
		uniqueToken: function(array){
		    var uniqueToken = [];
		    var uniqueTokenProperty = [];
			array.forEach((token) => {
			    if (!uniqueTokenProperty.includes(token.getProperty("key"))) {
			        uniqueTokenProperty.push(token.getProperty("key"));
			    }
			});
			array.forEach((token) => {
			    if (uniqueTokenProperty.includes(token.getProperty("key"))) {
			        uniqueToken.push(token);
					uniqueTokenProperty.splice(uniqueTokenProperty.indexOf(token.getProperty("key")), 1);
			    }
			});

			return uniqueToken;
		}
		//Fim - Ricardo Magno (C0622403) - 30/03/2022 - Ajuste tokens do status do sistema
	});
});