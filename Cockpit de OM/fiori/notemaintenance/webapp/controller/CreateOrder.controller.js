sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"./Base",
	"./Formatter",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/core/mvc/Controller",
	"sap/ui/core/Fragment",
	"sap/m/MessageBox",
	"sap/m/MessageToast"
], function (JSONModel, Base, Formatter, Filter, FilterOperator, Controller, Fragment, MessageBox, MessageToast) {
	"use strict";

	return Base.extend("NoteMaintenance.OM-Cockpit-NoteMaintenance.controller.CreateOrder", {
		formatter: Formatter,

		onInit: function () {
			this.oOwnerComponent = this.getOwnerComponent();
			this.oRouter = this.oOwnerComponent.getRouter();
			this.oModel = this.oOwnerComponent.getModel();

			var jModel = new JSONModel();
			this.getView().setModel(jModel, "searchListModel");
			var jModelListTask = new JSONModel();
			this.getView().setModel(jModelListTask, "listTaskModel");
			var jModelOrder = new JSONModel();
			this.getView().setModel(jModelOrder, "orderListModel");

			this.oRouter.getRoute("RouteCreateOrder").attachPatternMatched(this._onRouteCreateOrderMatched, this);
		},

		_onRouteCreateOrderMatched: function (oEvent) {
			this.getView().setBusy(true);
			var note = oEvent.getParameter("arguments").note || "0";
			this._getNoteMaintenanceMatchedByCod(note);
		},

		_getNoteMaintenanceMatchedByCod: function (note) {
			if (note && note.length > 0) {
				var oModelECC = this.getView().getModel("oModelCockpitOM");
				var sObjectPath = "/NotaManutencaoSet('" + note + "')";

				oModelECC.read(sObjectPath, {
					method: "GET",
					success: function (oData) {
						var oModelNoteDetail = this.getView().getModel("jModelNoteMaintenanceOfCreating");

						oModelNoteDetail.setData(oData);

						this.getView().setBusy(false);
					}.bind(this)
				});
			} else {
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				MessageBox.show(this.getView().getModel("i18n").getResourceBundle().getText("msgBox01"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				this.getView().setBusy(false);
			}
		},

		_getModel: function () {
			return this.getView().getModel("searchListModel");
		},

		onListTaskPress: function (oEvent, entity) {
			var oAuxModel = this.getView().getModel(),
				buttonPressed = oAuxModel.setProperty("/buttonPressed", "ListTask");

			// Início - Gabriel Aquino - C0621886 - 19/04/2022 - Incluindo valores default nos campos.
			var oModelListTask = this.getView().getModel("listTaskModel"),
				token1 = { //Centro de Planejamento
					text: this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/Centro"),
					key: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/Centro"),
					editable: false
				},
				token2 = { //Grupo de Planejamento
					text: this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/GrpPlanejamento"),
					key: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/GrpPlanejamento"),
					editable: false
				},
				token3 = { //Centro do Centro de Trabalho
					text: this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroCentroTrabalho"),
					key: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroCentroTrabalho"),
					editable: false
				},
				token4 = { //Centro de Trabalho
					text: this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroTrabalho"),
					key: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroTrabalho"),
					subKey: [
						this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroTrabalho"),
						this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroCentroTrabalho"),
					],
					editable: false
				},
				token5 = { //Local de Instalação
					text: this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CodLocalInstalacao"),
					key: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CodLocalInstalacao"),
					subKey: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroLocalizacao"),
					editable: false
				},
				token6 = { //Centro Localização
					text: this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroLocalizacao"),
					key: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroLocalizacao"),
					editable: false
				},
				// Início - Gabriel Aquino - C0621885 - 03/05/2022 - Inclusão do campo Equipamento.
				token13 = { //Equipamento
					text: this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/Equipamento"),
					key: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/Equipamento"),
					editable: false
				};
			// Fim - Gabriel Aquino - C0621885 - 03/05/2022 - Inclusão do campo Equipamento.
			// Fim - Gabriel Aquino - C0621886 - 19/04/2022 - Incluindo valores default nos campos.
			
			// Início - Gabriel Aquino - C0621885 - 09/05/20022 - Limpar os models da popup Lista de Tarefas.
			this._getModelFilter().setData({});
			// Fim - Gabriel Aquino - C0621885 - 09/05/20022 - Limpar os models da popup Lista de Tarefas.
			
			// Início - Gabriel Aquino - C0621886 - 19/04/2022 - Incluindo valores default nos campos.
			if (this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/Centro") !== "") {
				oModelListTask.setProperty("/CenterPlanningGroup", [token1]); //Centro de Planejamento
			}
			// if (this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/GrpPlanejamento") !== "") {
			// 	oModelListTask.setProperty("/PlanningGroup", [token2]); //Grupo de Planejamento
			// }
			// if (this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroCentroTrabalho") !== "") {
			// 	oModelListTask.setProperty("/CenterWorkCenter", [token3]); //Centro do Centro de Trabalho
			// }
			// if (this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroTrabalho") !== "") {
			// 	oModelListTask.setProperty("/WorkCenter", [token4]); //Centro de Trabalho
			// }
			if (this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CodLocalInstalacao") !== "") {
				oModelListTask.setProperty("/LocationInstallation", [token5]); //Local Instalação
			}
			if (this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroLocalizacao") !== "") {
				oModelListTask.setProperty("/LocationCenter", [token6]); //Centro Localização
			}
			// Início - Gabriel Aquino - C0621885 - 03/05/2022 - Inclusão do campo Equipamento.
			// if (this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/Equipamento") !== "") {
			// 	oModelListTask.setProperty("/Equipment", [token13]); //Equipamento
			// }
			// Fim - Gabriel Aquino - C0621885 - 03/05/2022 - Inclusão do campo Equipamento.
			// Fim - Gabriel Aquino - C0621886 - 19/04/2022 - Incluindo valores default nos campos.

			// Inicio - Ricardo Ferreira - C0621886 - 06/05/2022 - Trocando o destino do serviço para o hana.
			this._dialogFillOrderDetailOpen("searchListTask", entity, "hana");
			// Fim - Ricardo Ferreira - C0621886 - 06/05/2022 - Trocando o destino do serviço para o hana.
		},

		onOrderListPress: function (oEvent, entity) {
			var oAuxModel = this.getView().getModel(),
				buttonPressed = oAuxModel.setProperty("/buttonPressed", "CreatedOrderList");
			var oModelOrderCreated = this.getView().getModel("jModelOrderMaintenanceCreated");
			var arrayFilter = [];
			
			// Início - Gabriel Aquino - C0621886 - 19/04/2022 - Incluindo valores default nos campos.
			var oModelOrderList = this.getView().getModel("orderListModel"),
				token7 = { //Centro de Planejamento
					text: this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/Centro"),
					key: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/Centro"),
					editable: false
				},
				token8 = { //Grupo de Planejamento
					text: this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/GrpPlanejamento"),
					key: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/GrpPlanejamento"),
					editable: false
				},
				token9 = { //Centro Localização
					text: this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroLocalizacao"),
					key: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroLocalizacao"),
					editable: false
				},
				token10 = { //Local de Instalação
					text: this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CodLocalInstalacao"),
					key: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CodLocalInstalacao"),
					subKey: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroLocalizacao"),
					editable: false
				},
				token11 = { //Centro do Centro de Trabalho
					text: this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroCentroTrabalho"),
					key: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroCentroTrabalho"),
					editable: false
				},
				token12 = { //Centro de Trabalho
					text: this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroTrabalho"),
					key: this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroTrabalho"),
					subKey: [
						this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroTrabalho"),
						this.getOwnerComponent().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroCentroTrabalho"),
					],
					editable: false
				};
			// Fim - Gabriel Aquino - C0621886 - 19/04/2022 - Incluindo valores default nos campos.

			arrayFilter.push(new Filter("TipoOrdem", FilterOperator.EQ, oModelOrderCreated.getProperty("/TipoOrdem")));
			arrayFilter.push(new Filter("TipoAtividade", FilterOperator.EQ, oModelOrderCreated.getProperty("/TipoAtividade")));
			
			// Início - Gabriel Aquino - C0621885 - 09/05/20022 - Limpar os models da popup Busca de OM.
			this._getModelFilter().setData({});
			// Fim - Gabriel Aquino - C0621885 - 09/05/20022 - Limpar os models da popup Busca de OM.
			
			// Início - Gabriel Aquino - C0621886 - 19/04/2022 - Incluindo valores default nos campos.
			if (this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/Centro") !== "") {
				oModelOrderList.setProperty("/CenterPlanningGroup", [token7]); //Centro de Planejamento
			}
			// if (this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/GrpPlanejamento") !== "") {
			// 	oModelOrderList.setProperty("/PlanningGroup", [token8]); //Grupo de Planejamento
			// }
			// if (this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroLocalizacao") !== "") {
			// 	oModelOrderList.setProperty("/LocationCenter", [token9]); //Centro Localização
			// }
			if (this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CodLocalInstalacao") !== "") {
				oModelOrderList.setProperty("/LocationInstallation", [token10]); //Local Instalação
			}
			if (this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroCentroTrabalho") !== "") {
				oModelOrderList.setProperty("/CenterWorkCenter", [token11]); //Centro do Centro de Trabalho
			}
			if (this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CentroTrabalho") !== "") {
				oModelOrderList.setProperty("/WorkCenter", [token12]); //Centro Trabalho
			}
			// Fim - Gabriel Aquino - C0621886 - 19/04/2022 - Incluindo valores default nos campos.

			this._dialogFillOrderDetailOpen("searchOrder", entity, "hana");
		},

		_dialogFillOrderDetailOpen: function (fragmentName, entity, base, arrayFilter) {
			var model = this._getModel();
			model.setProperty("/currentOpenDialog", fragmentName);

			this[fragmentName] = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments." + fragmentName, this);
			this.getView().addDependent(this[fragmentName]);
			jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this[fragmentName]);

			////////////////////////////////////// CRIAR FILTRO A PARTIR DO TIPO DE ORDEM E ATIVIDADE DA ORDEM 

			this.entity = entity;

			this._buildDialogTableFillOrderDetail(fragmentName, entity, base, arrayFilter); // Enviar o arrayFilter quando o comentário acima estiver concluído

			this[fragmentName].open();

		},

		_buildDialogTableFillOrderDetail: function (dialogName, entity, base, arrayFilter) {
			var oModel = base === "hana" ? this.getView().getModel("oModelCockpitOM_BWHANA") : this.getView().getModel("oModelCockpitOM"),
				oModelColumns = this.getView().getModel("oColModel"),
				colsModel = new JSONModel(),

				// Inicio - Marcell Abreu (C0615452) - 04/03/2021 - Adequação da aplicação para padrão i18n.
				oModelTranslate = oModelColumns;
			var columnEntity = oModelColumns.getProperty("/" + entity);
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			for (var i = 0; i < columnEntity.length; i++) {
				if (columnEntity[i].label) {
					columnEntity[i].label = i18nModel.getText(columnEntity[i].label);
				}
			}
			oModelTranslate.setProperty("/cols", columnEntity);
			// Fim - Marcell Abreu (C0615452) - 04/03/2021 - Adequação da aplicação para padrão i18n.

			this[dialogName].getTableAsync().then(function (oTable) {
				oTable.setModel(oModel);

				//Na hora de setar a model "columns" na table, é necessário que a propriedade do data do JsonModel, tenha o nome "cols".
				colsModel.setProperty("/cols", oModelColumns.getProperty("/" + entity));

				oTable.setModel(colsModel, "columns");

				if (dialogName === "searchOrder") {
					oTable.attachRowSelectionChange(function (evt) {
						this.onSelectedOrder(evt);
					}.bind(this));
				}

				if (dialogName === "searchListTask") {
					oTable.attachRowSelectionChange(function (evt) {
						this.onSelectedTask(evt);
					}.bind(this));
				}

				// if (oTable.bindRows) {
				// 	oTable.setBusy(true);
				// 	oTable.setThreshold(0);

				// 	if (!arrayFilter) {
				// 		oTable.bindAggregation("rows", "/" + entity);
				// 	} else {
				// 		oTable.bindAggregation("rows", {
				// 			path: "/" + entity,
				// 			filters: arrayFilter
				// 		});
				// 	}

				// 	oTable.getBinding("rows").attachDataReceived(function () {
				// 		oTable.setBusy(false);
				// 	}.bind(this));
				// }
			}.bind(this));
		},

		onSearchListTask: function (oEvent) {
			var filterModel = this._getModel();
			var dialog = filterModel.getProperty("/currentOpenDialog");
			var filters = this.getFiltersListTask();

			this.entity = "GrupoTarefaSet";

			this._searchDialogTable(dialog, filters);
		},

		onSearchOrder: function (oEvent) {
			var objFilter = this.getObjFilters("OrderList");

			if (objFilter.CenterPlanningGroup.length > 0) {
				/*if (objFilter.OrderNumber.length > 0 && objFilter.OrderNumber.length !== 12) {
					// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToast01"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				} else {*/
				var filterModel = this._getModel();
				var dialog = filterModel.getProperty("/currentOpenDialog");
				var filters = this.getFiltersOrderList();

				this.entity = "OrdemManutencaoSet";

				this._searchDialogTable(dialog, filters);
			} else {
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToast02"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
			}
		},

		getObjFilters: function (entity) {
			var oModel = this._getModelFilter(),
				obj = {};

			if (entity && entity === "TaskList") {
				obj.Description = (oModel.getProperty("/Description") === undefined ? "" : oModel.getProperty("/Description"));
				obj.GroupNumerator = (oModel.getProperty("/GroupNumerator") === undefined ? "" : oModel.getProperty("/GroupNumerator"));
				obj.ScriptType = (oModel.getProperty("/ScriptType") === undefined ? "" : oModel.getProperty("/ScriptType"));
				obj.TaskListGroup = (oModel.getProperty("/TaskListGroup") === undefined ? "" : oModel.getProperty("/TaskListGroup"));
				obj.LocationInstallation = (oModel.getProperty("/LocationInstallation") === undefined ? "" : oModel.getProperty(
					"/LocationInstallation"));
				obj.WorkCenter = (oModel.getProperty("/WorkCenter") === undefined ? "" : oModel.getProperty("/WorkCenter"));
				obj.CenterWorkCenter = (oModel.getProperty("/CenterWorkCenter") === undefined ? "" : oModel.getProperty("/CenterWorkCenter"));
				obj.CenterPlanningGroup = (oModel.getProperty("/CenterPlanningGroup") === undefined ? "" : oModel.getProperty(
					"/CenterPlanningGroup"));
				obj.PlanningGroup = (oModel.getProperty("/PlanningGroup") === undefined ? "" : oModel.getProperty("/PlanningGroup"));
				// Início - Gabriel Aquino - C0621886 - 03/05/2022 - Inclusão do campo Equipamento.
				obj.Equipment = (oModel.getProperty("/Equipment") === undefined ? "" : oModel.getProperty("/Equipment"));
				// Fim - Gabriel Aquino - C0621886 - 03/05/2022 - Inclusão do campo Equipamento.
			} else if (entity && entity === "OrderList") {
				obj.OrderNumber = (oModel.getProperty("/OrderNumber") === undefined ? "" : oModel.getProperty("/OrderNumber"));
				obj.Description = (oModel.getProperty("/Description") === undefined ? "" : oModel.getProperty("/Description"));
				obj.LocationInstallation = (oModel.getProperty("/LocationInstallation") === undefined ? "" : oModel.getProperty(
					"/LocationInstallation"));
				obj.WorkCenter = (oModel.getProperty("/WorkCenter") === undefined ? "" : oModel.getProperty("/WorkCenter"));
				obj.CenterWorkCenter = (oModel.getProperty("/CenterWorkCenter") === undefined ? "" : oModel.getProperty("/CenterWorkCenter"));
				obj.CenterPlanningGroup = (oModel.getProperty("/CenterPlanningGroup") === undefined ? "" : oModel.getProperty(
					"/CenterPlanningGroup"));
				obj.PlanningGroup = (oModel.getProperty("/PlanningGroup") === undefined ? "" : oModel.getProperty("/PlanningGroup"));
			}

			return obj;
		},

		getFiltersListTask: function () {
			var objFilter = this.getObjFilters("TaskList"),
				oFilter = [],
				arrayFilterObj = [];

			if (objFilter.Description.replace(/\s+/g, '').length > 0) {
				// Início - Gabriel Aquino - C0621885 - 29/04/2022 - Mudança no nome do filtro.
				//arrayFilterObj = [new Filter("Descricao", FilterOperator.Contains, objFilter.Description)];
				arrayFilterObj = [new Filter("DescricaoFiltro", FilterOperator.Contains, objFilter.Description.toLowerCase().toString())];
				// Fim - Gabriel Aquino - C0621885 - 29/04/2022 - Mudança no nome do filtro.

				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = []; //<<<
			}
			// if (objFilter.GroupNumerator.length > 0) {
			// 	objFilter.GroupNumerator = this.getKeyFromObjFilters(objFilter.GroupNumerator);

			// 	arrayFilterObj = this.createArrayObjFilters(objFilter.GroupNumerator, "NumeroGrupo");
			// 	oFilter.push(new Filter(arrayFilterObj, false));
			// 	arrayFilterObj = [];
			// }
			if (objFilter.GroupNumerator.replace(/\s+/g, '').length > 0) {
				let aux = objFilter.GroupNumerator.toLowerCase().split(";");
				
				arrayFilterObj = aux.map(function (item) {
					return new Filter("NumeroGrupo", FilterOperator.EQ, item);
				});

				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.ScriptType.length > 0) {
				arrayFilterObj = [new Filter("TipoRoteiro", FilterOperator.EQ, objFilter.ScriptType)];

				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.TaskListGroup.length > 0) {
				let aux = objFilter.TaskListGroup.toLowerCase().split(";");
				
				arrayFilterObj = aux.map(function (item) {
					return new Filter("ListaTarefas", FilterOperator.EQ, item);
				});

				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
				
				// objFilter.TaskListGroup = this.getKeyFromObjFilters(objFilter.TaskListGroup);

				// arrayFilterObj = this.createArrayObjFilters(objFilter.TaskListGroup, "ListaTarefas");
				// oFilter.push(new Filter(arrayFilterObj, false));
				// arrayFilterObj = [];
			}
			if (objFilter.LocationInstallation.length > 0) {
				objFilter.LocationInstallation = this.getKeyFromObjFilters(objFilter.LocationInstallation);

				arrayFilterObj = this.createArrayObjFilters(objFilter.LocationInstallation, "LocalInstalacao");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			// Início - Gabriel Aquino - C0621885 - 04/05/2022 - Inclusão de campo Equipamento.
			if (objFilter.Equipment.length > 0) {
				objFilter.Equipment = this.getKeyFromObjFilters(objFilter.Equipment);

				arrayFilterObj = this.createArrayObjFilters(objFilter.Equipment, "Equipamento");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			// Fim - Gabriel Aquino - C0621885 - 04/05/2022 - Inclusão de campo Equipamento.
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
						listFilter.push(new Filter("CentroTrabalhoFiltro", FilterOperator.EQ, workCenter));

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
					oFilter.push(this.createArrayObjFilters(orRangerWorkList, "CentroTrabalhoFiltro"));
				}

				oFilter.push(aux);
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

										listFilter.push(new Filter("GrupoPlanejamento", FilterOperator.EQ, listPlanningGroup));
										listFilter.push(new Filter("CentroPlanejamento", FilterOperator.EQ, listCenter));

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

				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orPlanningGroupList, "GrupoPlanejamento"));

				arrayFilterObj = arrayFilterObj.concat(this.createArrayObjFilters(orCenterPlanningGroupList, "CentroPlanejamento")); //Este centro serve também para o filtro de Revisão (Review)

				oFilter.push(new Filter(arrayFilterObj, false));

				arrayFilterObj = [];
			}

			var oDataFilter = new Array(new Filter({
				filters: oFilter,
				and: true
			}));

			return oDataFilter;
		},

		getFiltersOrderList: function () {
			var objFilter = this.getObjFilters("OrderList"),
				oFilter = [],
				arrayFilterObj = [];

			/*	if (objFilter.OrderNumber.replace(/\s+/g, '').length > 0) {
					arrayFilterObj = [new Filter("CodOrdem", FilterOperator.Contains, objFilter.OrderNumber)];;

					oFilter.push(new Filter(arrayFilterObj, false));
					arrayFilterObj = [];
				}*/
			if (objFilter.OrderNumber.length > 0) {
				objFilter.OrderNumber = this.getKeyFromObjFilters(objFilter.OrderNumber);

				arrayFilterObj = this.createArrayObjFilters(objFilter.OrderNumber, "CodOrdem");
				oFilter.push(new Filter(arrayFilterObj, false));
				arrayFilterObj = [];
			}
			if (objFilter.Description.replace(/\s+/g, '').length > 0) {
				arrayFilterObj = [new Filter("DescOrdemFiltro", FilterOperator.Contains, objFilter.Description.toLowerCase().toString())];;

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

		onSelectedTask: function (oEvent) {
			var sPathTask = oEvent.getParameters().rowContext.sPath,
				oModelDialog = oEvent.getParameters().rowContext.oModel,
				objTask = oModelDialog.getProperty(sPathTask),
				oModel = this.getView().getModel();

			oModel.setProperty("/selectedTask", objTask);
			oModel.setProperty("/checkBoxOperacoes", true);
			oModel.setProperty("/checkBoxMAP", true);
			oModel.setProperty("/checkBoxOrdenacoes", true);
			oModel.setProperty("/checkBoxComponentes", false);

			this["messageConfirmOnSelectTaskDialog"] = sap.ui.xmlfragment(
				"NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments.messageConfirmOnSelectTaskDialog", this);
			this.getView().addDependent(this["messageConfirmOnSelectTaskDialog"]);
			jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this["messageConfirmOnSelectTaskDialog"]);

			this["messageConfirmOnSelectTaskDialog"].open();

			// this._handleMessageBoxOpen("Selecionar esta Lista de Tarefas?", "warning", "0", JSON.stringify(task));
		},

		onPressConfirmTask: function () {
			var expand = "",
				oModel = this.getView().getModel(),
				objTask = oModel.getProperty("/selectedTask");

			var operacoes = oModel.getProperty("/checkBoxOperacoes") === true ? "OrdemManutencaoToOrdemOperacao," : "";
			var map = oModel.getProperty("/checkBoxMAP") === true ? "OrdemManutencaoToOrdemMap," : "";
			var ordenacoes = oModel.getProperty("/checkBoxOrdenacoes") === true ? "OrdemManutencaoToOrdemOrdenacao," : "";
			var componentes = oModel.getProperty("/checkBoxComponentes") === true ? "OrdemManutencaoToOrdemComponente," : "";

			expand = operacoes + map + ordenacoes + componentes;
			expand = expand.slice(0, -1); // Remove o último caracter que é uma vírgula (,)

			var task = {
				"ListaTarefas": objTask.ListaTarefas,
				"NumeroGrupo": objTask.NumeroGrupo,
				"TipoRoteiro": objTask.TipoRoteiro
			};

			this["messageConfirmOnSelectTaskDialog"].destroy();
			
			if (this["searchListTask"]) {
				this["searchListTask"].destroy();
			}
			
			if (this["searchOrder"]) {
				this["searchOrder"].destroy();
			}
			
			this.navigationToRouteFillOrderDetail("0", JSON.stringify(task), expand);
		},

		onPressCancelTask: function () {
			this["messageConfirmOnSelectTaskDialog"].destroy();
		},
		
		escapeHandlerSearchListTask: function (oPromise) {
			this["searchListTask"].destroy();
			oPromise.resolve();
		},

		onSelectedOrder: function (oEvent) {
			var sPathOrder = oEvent.getParameters().rowContext.sPath,
				oModelDialog = oEvent.getParameters().rowContext.oModel,
				order = oModelDialog.getProperty(sPathOrder).CodOrdem,
				oModel = this.getView().getModel();

			oModel.setProperty("/selectedOrder", order);
			oModel.setProperty("/checkBoxOperacoes", true);
			oModel.setProperty("/checkBoxMAP", true);
			oModel.setProperty("/checkBoxOrdenacoes", true);
			oModel.setProperty("/checkBoxComponentes", false);

			this["messageConfirmOnSelectOrderDialog"] = sap.ui.xmlfragment(
				"NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments.messageConfirmOnSelectOrderDialog", this);
			this.getView().addDependent(this["messageConfirmOnSelectOrderDialog"]);
			jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this["messageConfirmOnSelectOrderDialog"]);

			this["messageConfirmOnSelectOrderDialog"].open();

			// this._handleMessageBoxOpen("Selecionar esta Ordem de manutenção?", "warning", order, "0");
		},
		
		onPressConfirmOrder: function () {
			var expand = "",
				oModel = this.getView().getModel(),
				order = oModel.getProperty("/selectedOrder");

			var operacoes = oModel.getProperty("/checkBoxOperacoes") === true ? "OrdemManutencaoToOrdemOperacao," : "";
			var map = oModel.getProperty("/checkBoxMAP") === true ? "OrdemManutencaoToOrdemMap," : "";
			var ordenacoes = oModel.getProperty("/checkBoxOrdenacoes") === true ? "OrdemManutencaoToOrdemOrdenacao," : "";
			var componentes = oModel.getProperty("/checkBoxComponentes") === true ? "OrdemManutencaoToOrdemComponente," : "";

			expand = operacoes + map + ordenacoes + componentes;
			expand = expand.slice(0, -1); // Remove o último caracter que é uma vírgula (,)

			this["messageConfirmOnSelectOrderDialog"].destroy();
			
			if (this["searchListTask"]) {
				this["searchListTask"].destroy();
			}
			
			if (this["searchOrder"]) {
				this["searchOrder"].destroy();
			}
			
			this.navigationToRouteFillOrderDetail(order, "0", expand);
		},

		onPressCancelOrder: function () {
			this["messageConfirmOnSelectOrderDialog"].destroy();
		},
		
		escapeHandlerSearchOrder: function (oPromise) {
			this["searchOrder"].destroy();
			oPromise.resolve();
		},

		// _handleMessageBoxOpen: function (sMessage, sMessageBoxType, order, task) {
		// 	MessageBox[sMessageBoxType](sMessage, {
		// 		actions: [MessageBox.Action.YES, MessageBox.Action.NO],
		// 		onClose: function (oAction) {
		// 			if (oAction === MessageBox.Action.YES) {
		// 				if (this.searchOrder) {
		// 					this.getView().getModel("orderListModel").setData({});
		// 					this.onCancelSearchCreateOrderList();
		// 				}

		// 				if (this.searchListTask) {
		// 					this.getView().getModel("listTaskModel").setData({});
		// 					this.onCancelSearchListTask();
		// 				}
		// 				this.navigationToRouteFillOrderDetail(order, task);
		// 			}
		// 		}.bind(this)
		// 	});
		// },
		
		onRejectSuggestion: function () {
			if (this["searchListTask"]) {
				this["searchListTask"].destroy();
			}
			
			if (this["searchOrder"]) {
				this["searchOrder"].destroy();
			}
			
			this.navigationToRouteFillOrderDetail("0", "0", "0");
		},

		navigationToRouteFillOrderDetail: function (codOrder, task, expand) {
			var oNextUIState;
			var oModelNoteDetail = this.getView().getModel("jModelNoteMaintenanceOfCreating");
			var codNewOrdem = oModelNoteDetail.getProperty("/CodOrdem");

			this.getOwnerComponent().getHelper().then(function (oHelper) {
				oNextUIState = oHelper.getNextUIState(3);
				this.oRouter.navTo("RouteFillOrderDetail", {
					layout: oNextUIState.layout,
					newOrder: codNewOrdem,
					order: codOrder,
					task: task,
					expand: expand
				});
			}.bind(this));
		},

		onCancelSearchCreateOrderList: function (oEvent) {
			this.searchOrder.destroy(true);
		},

		onCancelSearchListTask: function (oEvent) {
			this.searchListTask.destroy(true);
		},

		handleClose: function () {
			var note = this.getView().getModel("jModelNoteMaintenanceDetail").getProperty("/CodNota");

			var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/endColumn/closeColumn");
			this.oRouter.navTo("RouteDetailNoteMaintenance", {
				layout: sNextLayout,
				noteMaintenance: note
			});
		}
	});
});