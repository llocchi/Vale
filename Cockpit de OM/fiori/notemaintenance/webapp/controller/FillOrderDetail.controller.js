sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"./Base",
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"./Formatter",
	"sap/ui/core/Fragment",
	"sap/m/MessageBox",
	"sap/m/MessageToast",
	"sap/m/Dialog",
	"sap/m/DialogType",
	"sap/m/Button",
	"sap/m/library",
	"sap/m/List",
	"sap/m/StandardListItem"
], function (JSONModel, Base, Controller, Filter, FilterOperator, Formatter, Fragment, MessageBox, MessageToast, Dialog, DialogType, Button, mobileLibrary, List, StandardListItem) {
	"use strict";
	
	var ButtonType = mobileLibrary.ButtonType;

	return Base.extend("NoteMaintenance.OM-Cockpit-NoteMaintenance.controller.FillOrderDetail", {
		formatter: Formatter,

		onInit: function () {
			this.oOwnerComponent = this.getOwnerComponent();
			this.oRouter = this.oOwnerComponent.getRouter();

			this._wizard = this.byId("FillOrderDetailWizard");
			this._oNavContainer = this.byId("wizardNavContainer");
			this._oWizardContentPage = this.byId("wizardContentPage");

			this.countSteps = 0; // Contador para quando chegar na etapa 4, ao salvar automaticamente recarregar a lista de MAP, pois é necessário recuperar os "items" de cada MAP que será gerado pelo ECC.

			Fragment.load({
				name: "NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments.reviewOrderDetail",
				controller: this
			}).then(function (oWizardReviewPage) {
				this._oWizardReviewPage = oWizardReviewPage;
				this._oNavContainer.addPage(this._oWizardReviewPage);
			}.bind(this));

			var objFragments = {
				"operation": {},
				"ordination": {},
				"component": {},
				"map": {},
				"operationBulkAdjustment": {}
			};

			var jModel = new JSONModel(objFragments);
			this.getView().setModel(jModel, "oModelValueHelp");

			// var jModel = new JSONModel("/webapp/model/checklist.json");
			// this.getView().setModel(jModel, "checklistModel");

			var jModelCheckList = new JSONModel();
			this.getView().setModel(jModelCheckList, "jModelOrderMaintenanceDetailCheckList");
			
			// Início - 22.02.2021 - Raphael Barros () - recuperação de valores de checklist do backend
			//this.fillChecklist();
			// Fim - 22.02.2021 - Raphael Barros () - recuperação de valores de checklist do backend
			
			this.oRouter.getRoute("RouteFillOrderDetail").attachPatternMatched(this._onOrderMaintenanceMatched, this); // Origem: CreateOrder
			this.oRouter.getRoute("RouteFillOrderDetailDetailView").attachPatternMatched(this._onOrderMaintenanceMatchedDetailView, this); // Origem: Note Detail
			this.oRouter.getRoute("RouteFillOrderDetailOrderDetailView").attachPatternMatched(this._onOrderMaintenanceMatchedOrderDetailView, this); // Origem: Order Detail
			this.oRouter.getRoute("RouteFillOrderDetailVaees").attachPatternMatched(this._onOrderMaintenanceMatchedVaees, this); // Origem: List / Vaees
		},

		onBeforeRendering: function () {
			this.getView().byId("idSaveButton").setVisible(true);
			this.getView().byId("idReviewButton").setVisible(false);
			//this.getView().byId("idNavBackButton").setVisible(true);
			// this.oOwnerComponent.getModel().setProperty("/showFooterFillOrderDetail", false);
		},

		_onOrderMaintenanceMatched: function (oEvent) {
			this.wizardReset();
			
			this.getView().setBusy(true);

			var newOrder = oEvent.getParameter("arguments").newOrder || "0";
			var order = oEvent.getParameter("arguments").order || "0";
			var task = oEvent.getParameter("arguments").task || "0";
			var expand = oEvent.getParameter("arguments").expand || "";
			
			var codOrdem = this.getView().getModel("jModelOrderMaintenanceCreated").getProperty("/CodOrdem");
			
			this.returnView = "CreateOrder"; // Irá determinar para qual view irá retornar ao clicar no botão "Cancelar" 
			
			if (codOrdem) { // Caso o usuário tenha vindo da tela de criação de ordens e tenha atualizado a página, as informações da ordem são apagadas da memória pois elas são carregadas pela tela anterior. Caso isso ocorra, buscamos do banco de dados novamente as informações.
				this._setFillOrderDetail(order, task, expand);
			} else {
				var promise = this._setFillOrderDetailDetailViewPromise(newOrder);
				
				promise.then(function (param) {
					if (param) {
						this._getNoteMaintenance(param).then(function (response) {
							var oModelNoteDetail = this.getView().getModel("jModelNoteMaintenanceOfCreating");
		
							oModelNoteDetail.setData(response);
							
							this.getView().setBusy(false);
							
							this._setFillOrderDetail(order, task, expand);
						}.bind(this), function (param) {
							MessageBox.error(param);
						}.bind(this));
					} else { // Caso esta ordem não possua uma nota de manutenção, preencha as informações com as informações com dados da própria ordem.
						var oModelNoteDetail = this.getView().getModel("jModelNoteMaintenanceOfCreating");
	
						let auxNoteByOrder = this.buildNoteObjectByOrder(order);
						oModelNoteDetail.setData(auxNoteByOrder);
						
						this.getView().setBusy(false);
						
						this._setFillOrderDetail(order, task, expand);
					}
				}.bind(this), function (param) {
					this.getView().setBusy(false);
				}.bind(this));
			}
		},
		
		_onOrderMaintenanceMatchedOrderDetailView: function (oEvent) {
			this._onOrderMaintenanceMatchedDetailView(oEvent, "OrderDetail");
		},

		_onOrderMaintenanceMatchedDetailView: function (oEvent, origin = "NoteDetail") {
			this.wizardReset();
			
			this.getView().setBusy(true);

			this.detailView = true;

			this.returnView = origin; // Irá determinar para qual view irá retornar ao clicar no botão "Cancelar"

			var order = oEvent.getParameter("arguments").order || "0";

			var promise = this._setFillOrderDetailDetailViewPromise(order);

			promise.then(function (param) {
				if (param) {
					this._getNoteMaintenance(param).then(function (response) {
						var oModelNoteDetail = this.getView().getModel("jModelNoteMaintenanceOfCreating");
	
						oModelNoteDetail.setData(response);
						
						this.getView().setBusy(false);
					}.bind(this), function (param) {
						MessageBox.error(param);
					}.bind(this));
				} else {
					var oModelNoteDetail = this.getView().getModel("jModelNoteMaintenanceOfCreating");
	
					let auxNoteByOrder = this.buildNoteObjectByOrder(order);
					oModelNoteDetail.setData(auxNoteByOrder);
					
					this.getView().setBusy(false);
				}
			}.bind(this), function (param) {
				this.getView().setBusy(false);
			}.bind(this));
		},

		_setFillOrderDetail: function (order, task, expand) {
			var oModelECC = this.getView().getModel("oModelCockpitOM");
			var oModel = this.getView().getModel();
			
			if (order && order !== "0") { // Usuário selecionou um Ordem (Sugestão do ML ou seleção)
				var sObjectPath = "/OrdemManutencaoSet('" + order + "')";

				oModelECC.read(sObjectPath, {
					method: "GET",
					urlParameters: {
						"$expand": expand // "OrdemManutencaoToOrdemOrdenacao,OrdemManutencaoToOrdemComponente,OrdemManutencaoToOrdemOperacao,OrdemManutencaoToOrdemMap"
					},
					success: function (oData) {
						var data = this._structureCleaner(oData, order);

						var oModelOrderDetail = this.getView().getModel("jModelOrderMaintenanceCreated");
						var oModelChecklist = this.getView().getModel("jModelOrderMaintenanceDetailCheckList");

						oModelChecklist.setData({});

						oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemOrdenacao", data.OrdemManutencaoToOrdemOrdenacao);
						oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemComponente", data.OrdemManutencaoToOrdemComponente);
						oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemOperacao", data.OrdemManutencaoToOrdemOperacao);
						oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemMap", data.OrdemManutencaoToOrdemMap);

						// var data = this._structureCleaner(oData);

						// var oModelOrderDetail = this.getView().getModel("jModelOrderMaintenanceCreated");
						// oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemOrdenacao", data.OrdemManutencaoToOrdemOrdenacao);
						// oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemComponente", data.OrdemManutencaoToOrdemComponente);
						// oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemOperacao", data.OrdemManutencaoToOrdemOperacao);
						// oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemMap", data.OrdemManutencaoToOrdemMap);

						this.setInputValues();
						
						oModel.setProperty("/oCopyLongTexts", {
							"From_Ordem": order,
							"From_TipoRoteiro": "",
							"From_ListaTarefas": "",
							"From_NoListaTarefas": ""
						});
						
						this._submitChanges(true, true); // Salva a ordem
					}.bind(this)
				});
			} else if (task && task.length > 0 && task !== "0") { // Usuário selecionou um Grupo de Tarefas
				this.getView().byId("OrdemManutencaoToOrdemOperacaoTable").setBusy(true);
				this.getView().byId("OrdemManutencaoToOrdemOrdenacaoTable").setBusy(true);
				this.getView().byId("OrdemManutencaoToOrdemMapTable").setBusy(true);
				this.getView().byId("OrdemManutencaoToOrdemComponenteTable").setBusy(true);
				
				var oModelChecklist = this.getView().getModel("jModelOrderMaintenanceDetailCheckList");
				oModelChecklist.setData({});
				
				this.setInputValues();

				var arrayFilter = [];
				var oModelOrderDetail = this.getView().getModel("jModelOrderMaintenanceCreated");

				task = JSON.parse(task);

				arrayFilter.push(new Filter("ListaTarefas", FilterOperator.EQ, task.ListaTarefas));
				arrayFilter.push(new Filter("TipoRoteiro", FilterOperator.EQ, task.TipoRoteiro));
				arrayFilter.push(new Filter("NumeroGrupo", FilterOperator.EQ, task.NumeroGrupo));
				
				var arrayPromise = [];
				
				if (expand.includes("OrdemManutencaoToOrdemOperacao")) {
					arrayPromise.push(this._getOrdemOperacao(oModelOrderDetail, arrayFilter));
				} else {
					oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemOperacao", []);
					this.getView().byId("OrdemManutencaoToOrdemOperacaoTable").setBusy(false);
				}
				
				if (expand.includes("OrdemManutencaoToOrdemMap")) {
					arrayPromise.push(this._getOrdemMap(oModelOrderDetail, arrayFilter));
				} else {
					oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemMap", []);
					this.getView().byId("OrdemManutencaoToOrdemMapTable").setBusy(false);
				}
				
				if (expand.includes("OrdemManutencaoToOrdemOrdenacao")) {
					arrayPromise.push(this._getOrdemOrdenacao(oModelOrderDetail, arrayFilter));
				} else {
					oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemOrdenacao", []);
					this.getView().byId("OrdemManutencaoToOrdemOrdenacaoTable").setBusy(false);
				}
				
				if (expand.includes("OrdemManutencaoToOrdemComponente")) {
					arrayPromise.push(this._getOrdemComponente(oModelOrderDetail, arrayFilter));
				} else {
					oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemComponente", []);
					this.getView().byId("OrdemManutencaoToOrdemComponenteTable").setBusy(false);
				}
				
				Promise.all(arrayPromise).then(function (arrayObjct) {
					var obj = {
						"OrdemManutencaoToOrdemOperacao": arrayObjct[0],
						"OrdemManutencaoToOrdemMap": arrayObjct[1],
						// "OrdemManutencaoToOrdemComponente": arrayObjct[2],
						"OrdemManutencaoToOrdemOrdenacao": arrayObjct[2]
					};
					
					obj = this._structureCleaner(obj, order);
					
					oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemOperacao", obj.OrdemManutencaoToOrdemOperacao);
					oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemMap", obj.OrdemManutencaoToOrdemMap);
					oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemComponente", obj.OrdemManutencaoToOrdemComponente);
					oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemOrdenacao", obj.OrdemManutencaoToOrdemOrdenacao);

					oModel.setProperty("/oCopyLongTexts", {
						"From_Ordem": "",
						"From_TipoRoteiro": task.TipoRoteiro,
						"From_ListaTarefas": task.ListaTarefas,
						"From_NoListaTarefas": ""
					});
						
					this._submitChanges(true, true); // Salva a ordem
				}.bind(this));

			} else { // Usuário recusou todas as sugestões.
				var oModelChecklist = this.getView().getModel("jModelOrderMaintenanceDetailCheckList");
				oModelChecklist.setData({});
				
				this.setInputValues();
				
				this.auxSaveComplete = true; // Se o usuário recusou sugestões, a ordem não será salva e isso irá permitir que ele consigo liberar o botão de próxima etapa ao selecionar uma Condição de Instalação.
				
				var oModelOrderDetail = this.getView().getModel("jModelOrderMaintenanceCreated");
				oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemOrdenacao", []);
				oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemComponente", []);
				oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemOperacao", []);
				oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemMap", []);
				this.getView().setBusy(false);
				// Inicio - 27.01.2022 - Ricardo Ferreira (C0622403) - recuperação de valores da operação do backend
				var newOrder = oModelOrderDetail.getProperty("/CodOrdem");
				this._setFillOrderDetailAfterSubmit(newOrder);
				// Fim - 27.01.2022 - Ricardo Ferreira (C0622403) - recuperação de valores da operação do backend
			}

			this.setOrderFlow("X", ""); // Salva em uma tabela Z qual operação o usuário usou para chegar até aqui. Exemplo: Sugestão do Machine Learning, seleção de lista de Grupo de Tarefas e etc.
		}, /////////////

		_setFillOrderDetailDetailViewPromise: function (order) {
			return new Promise(function (resolved, rejected) {
				var oModelECC = this.getView().getModel("oModelCockpitOM");

				if (order && order !== "0") {
					var sObjectPath = "/OrdemManutencaoSet('" + order + "')";

					oModelECC.read(sObjectPath, {
						method: "GET",
						urlParameters: {
							// "$expand": "OrdemManutencaoToOrdemChecklist,OrdemManutencaoToOrdemOrdenacao,OrdemManutencaoToOrdemComponente,OrdemManutencaoToOrdemOperacao,OrdemManutencaoToOrdemMap"
								"$expand": "OrdemManutencaoToOrdemChecklist,OrdemManutencaoToOrdemOrdenacao,OrdemManutencaoToOrdemComponente,OrdemManutencaoToOrdemOperacao,OrdemManutencaoToOrdemMap,OrdemManutencaoToOrdemPTS,OrdemManutencaoToOrdemPTSControl,OrdemManutencaoToOrdemPTSOperacao,OrdemManutencaoToOrdemPtsART,OrdemManutencaoToOrdemPtsPRO"
						},
						success: function (oData) {
							var data = this._structureCleaner(oData, order);

                          	//Inicio - C0622403 - Ricardo Magno - 05/01/2022 - Pts na tela de edicao
							data = this.fillSelectedPts(data);
							//Fim - C0622403 - Ricardo Magno - 05/01/2022 - Pts na tela de edicao
							
							var oModelOrderDetail = this.getView().getModel("jModelOrderMaintenanceCreated");
							var oModelChecklist = this.getView().getModel("jModelOrderMaintenanceDetailCheckList");

							oModelOrderDetail.setData(data);

							// data.OrdemManutencaoToOrdemChecklist.EquipMoveis = data.OrdemManutencaoToOrdemChecklist.EquipMoveis === "" ? undefined :
							// 	this.formatter.keysFromComboBox(data.OrdemManutencaoToOrdemChecklist.EquipMoveis);
							// data.OrdemManutencaoToOrdemChecklist.LocRecursos = data.OrdemManutencaoToOrdemChecklist.LocRecursos === "" ? undefined :
							// 	this.formatter.keysFromComboBox(data.OrdemManutencaoToOrdemChecklist.LocRecursos);
							// data.OrdemManutencaoToOrdemChecklist.ServicosApoio = data.OrdemManutencaoToOrdemChecklist.ServicosApoio === "" ? undefined :
							// 	this.formatter.keysFromComboBox(data.OrdemManutencaoToOrdemChecklist.ServicosApoio);

							// oModelChecklist.setData(data.OrdemManutencaoToOrdemChecklist);

							this.setInputValues(data);

							resolved(oData.CodNota);
						}.bind(this),
						error: function () {
							// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
							MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxError10"));
							// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
							rejected("0");
						}.bind(this)
					});
				} else {
					rejected("0");
				}
			}.bind(this));
		},

		_updateLists: function (order) {
			return new Promise(function (resolved, rejected) {
				// this.getView().byId("OrdemManutencaoToOrdemMapTable").setBusy(false);
				
				var oModelECC = this.getView().getModel("oModelCockpitOM");
				var expand = "OrdemManutencaoToOrdemComponente,OrdemManutencaoToOrdemMap";
				
				// var aux = order.OrdemManutencaoToOrdemMap.filter(function (map) {
				// 	return (!map.Item || map.Item === "") && map.status !== "delete";
				// });
				
				// if (aux.length > 0) {
				// 	expand += ",OrdemManutencaoToOrdemMap"	;
				// }
				
				if (order) {
					var sObjectPath = "/OrdemManutencaoSet('" + order.CodOrdem + "')";

					oModelECC.read(sObjectPath, {
						method: "GET",
						urlParameters: {
							"$select": expand,
							"$expand": expand
						},
						success: function (oData) {
							// var data = this._structureCleaner(oData, order);

							resolved(oData);
						}.bind(this)
					});
				} else {
					rejected("0");
				}
			}.bind(this));
		},

		_onOrderMaintenanceMatchedVaees: function (oEvent) {
			this.getView().setBusy(true);

			// this.returnView = "Vaees"; // Irá determinar para qual view irá retornar ao clicar no botão "Cancelar"
			
			var paramsVaees = oEvent.getParameter("arguments").paramsVaees || "0";

			paramsVaees = JSON.parse(paramsVaees);

			var promise = this._setFillOrderDetailDetailViewPromise(paramsVaees.Ordem_Manutencao[0]);

			promise.then(function (param) {
				if (param) {
					this._getNoteMaintenance(param).then(function (response) {
						var oModelNoteDetail = this.getView().getModel("jModelNoteMaintenanceOfCreating");
	
						oModelNoteDetail.setData(response);
						
						this.getView().setBusy(false);
						
						this._wizard.setCurrentStep(this._wizard.getSteps()[2]);
						this._wizard.goToStep(this._wizard.getSteps()[2]); // Essa função está aqui, pouco o setCurrentStep habilita o Wizard no "Step [2]" mas não navega direito ate ele quando as listas de operação, map e ordenação estão grandes. Utitlizando o goToStep logo em seguida, ele foca corretamente no Step de Materiais. OBS.: A função goToStep só funciona quando o step já foi renderizado, e isso ocorre na linha de cima (setCurrentStep)
					
						if (window.performance.navigation.type !== 1) { // Se o usuário recarregar a página (type 1 = reload) após voltar do VAEES, não irá mais ler o retorno pois isso pode duplicar os dados se o usuário ficar atualizando a página.
							this._getReturnHanaVaees(paramsVaees);
						}
					}.bind(this), function (param) {
						MessageBox.error(param);
					}.bind(this));
				} else {
					var oModelNoteDetail = this.getView().getModel("jModelNoteMaintenanceOfCreating");
	
					let auxNoteByOrder = this.buildNoteObjectByOrder(order);
					oModelNoteDetail.setData(auxNoteByOrder);
					
					this.getView().setBusy(false);
					
					this._wizard.setCurrentStep(this._wizard.getSteps()[2]);
					this._wizard.goToStep(this._wizard.getSteps()[2]); // Essa função está aqui, pouco o setCurrentStep habilita o Wizard no "Step [2]" mas não navega direito ate ele quando as listas de operação, map e ordenação estão grandes. Utitlizando o goToStep logo em seguida, ele foca corretamente no Step de Materiais. OBS.: A função goToStep só funciona quando o step já foi renderizado, e isso ocorre na linha de cima (setCurrentStep)
				
					if (window.performance.navigation.type !== 1) { // Se o usuário recarregar a página (type 1 = reload) após voltar do VAEES, não irá mais ler o retorno pois isso pode duplicar os dados se o usuário ficar atualizando a página.
						this._getReturnHanaVaees(paramsVaees);
					}
				}
			}.bind(this), function (param) {
				this.getView().setBusy(false);
			}.bind(this));
		},
		
		buildNoteObjectByOrder: function (oOrder) {
			return {
            	"DataInicioDesejado": oOrder.DataInicioBase ? oOrder.DataInicioBase : "",
				"DataConclusaoDesejado": oOrder.DataConclusaoBase ? oOrder.DataConclusaoBase : "",
				"DataNota":  oOrder.DataNota ? oOrder.DataNota : "",
				"DataConclusaoNota":  oOrder.DataConclusaoNota ? oOrder.DataConclusaoNota : "",
				"HoraInicio": oOrder.HoraInicioBase ? oOrder.HoraInicioBase : "",
				"HoraFim": oOrder.HoraFimBase ? oOrder.HoraFimBase : "",
				"DuracaoParada": "",
				"DescPrioridade": oOrder.DescPrioridade ? oOrder.DescPrioridade : "",
				"CentroTrabalho": oOrder.CentroTrabalho ? oOrder.CentroTrabalho : "",
				"CodLocalInstalacao": oOrder.CodLocalInstalacao ? oOrder.CodLocalInstalacao : "",
				"DescGrpPlanejamento": oOrder.DescGrpPlanejamento ? oOrder.DescGrpPlanejamento : "",
				"Equipamento": oOrder.Equipamento ? oOrder.Equipamento : "",
				"Conjunto": oOrder.Conjunto ? oOrder.Conjunto : "",
			}
		},

		_getReturnHanaVaees: function (params) {
			this.getView().byId("OrdemManutencaoToOrdemComponenteTable").setBusy(true);
			var oModelHANACloud = this.getView().getModel("oModelCockpitOM_SCPHANA"),
				oModelECC = this.getView().getModel("oModelCockpitOM"),
				oDataFilters = [],
				user = params.Usuario_Solicitante[0],
				order = params.Ordem_Manutencao[0],
				operation = params.Operacao[0],
				timestamp = params.TIMESTAMP[0],
				plant = params.plant1[0];

			var path = "/ResponseTable";

			oDataFilters.push(new Filter("USUARIO_SOLICITANTE", FilterOperator.EQ, user));
			oDataFilters.push(new Filter("ORDEM_MANUTENCAO", FilterOperator.EQ, order));
			oDataFilters.push(new Filter("OPERACAO", FilterOperator.EQ, operation));
			
			var lastupdate = new Date(parseInt(timestamp, 0)),
				lastupdate_D = lastupdate.getDate() < 10 ? "0" + lastupdate.getDate() : lastupdate.getDate(),
				lastupdate_M = lastupdate.getMonth() + 1 < 10 ? "0" + (lastupdate.getMonth() + 1) : lastupdate.getMonth() + 1,
				lastupdate_Y = lastupdate.getFullYear();
				
			lastupdate = lastupdate_Y + "-" + lastupdate_M + "-" + lastupdate_D + "T" + lastupdate.toLocaleTimeString();
				
			oDataFilters.push(new Filter("LASTUPDATE", FilterOperator.GE, lastupdate));

			oModelHANACloud.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					var jModelOrderMaintenanceCreated = this.getView().getModel("jModelOrderMaintenanceCreated");
					var list = jModelOrderMaintenanceCreated.getProperty("/OrdemManutencaoToOrdemComponente");
					
					var maxItemComponent = Math.max(...list.map(function (item) {
						return item.Item;
					}));
					
					if (!isFinite(maxItemComponent)) {
						maxItemComponent = 0;
					}
					
					if (odata.results && odata.results.length > 0) {
						this.deleteVaeesResponseTable(user, order, operation, plant);
						
						var promise = this.getComplementaryDataAndJoiningDataVaees(odata.results, maxItemComponent);
						
						promise.then(function (components) {
							this.openDialogUnloadingPoint(components);
							
							list = list.concat(components);
							
							jModelOrderMaintenanceCreated.setProperty("/OrdemManutencaoToOrdemComponente", list);
							
							jModelOrderMaintenanceCreated.refresh(true);
							
							this.hasChanged = true;
						}.bind(this));
					}
					
					this.getView().byId("OrdemManutencaoToOrdemComponenteTable").setBusy(false);
				}.bind(this),
				error: function () {
					this.getView().byId("OrdemManutencaoToOrdemComponenteTable").setBusy(false);
				}.bind(this)
			});
		},
		
		getComplementaryDataAndJoiningDataVaees: function (results, maxItemComponent) {
			return new Promise(function (res, rej) { // Essa promise força o metodo aguardar o retorno dos dados complementares de cada um dos materiais.
				var components = [];
				var oDadosComplementares = {};
				var index = 0;
				
				results.forEach(async function (item) { // Percorre cada um dos materiais retornados pelo VAEES
					item.CATEGITEM = item.MATERIAL !== "" ? "L" : "N"; // É preenchido antes dos demais campos, pois ele é utilizado no metodo abaixo "getDadosComplementares"
					item.status = "new";
					
					if (item.MATERIAL !== "") {
						oDadosComplementares = await this.getDadosComplementaresMaterial(item);
					}
					
					maxItemComponent = (parseInt(maxItemComponent, 10) + 10).toString(); // Preenche a sequência do Item do Componente a partir do maior valor encontrado na lista.
					
					components.push({
						id: item.ID,
						Operacao: item.OPERACAO,
						Centro: item.CENTRO,
						ContaRazao: oDadosComplementares.ContaRazao,
						Item: this.padWithZeroes(maxItemComponent, 4),
						GpMercadoria: oDadosComplementares.GrpMercadoria,
						// Deposito: item.,
						// Reserva: item.,
						// GpCompradores: item.,
						// Lote: item.,
						// ItemReserva: item.,
						// OrgCompras: item.,
						// Recebedor: item.,
						// TipoReserva: item.,
						Contrato: item.CONTRATO,
						PontoDescarga: "",
						QtdNecessaria: item.QUANTIDADE,
						ItemContrato: item.ITEM_CONTRATO,
						CategItem: oDadosComplementares.TipoOrdem,
						Material: item.MATERIAL,
						Descricao: item.DESCRICAO,
						NumParceiro: item.PART_NUMBER,
						RelevCusto: oDadosComplementares.RelevanciaCusto,
						DescRelevanciaCusto: oDadosComplementares.TextoRelevanciaCusto,
						PrazoEntrega: item.PRAZO_ENTREGA ? item.PRAZO_ENTREGA.toString() : "",
						Fornecedor: item.ADD_FORNECEDOR,
						Requisitante: item.USUARIO_SOLICITANTE,
						// DtNecessidade: item.,
						RelevanciaReserva: oDadosComplementares.RelevanciaReserva,
						DescRelevanciaReserva: oDadosComplementares.TextoRelevanciaReserva,
						Unidade: item.UNID_MEDIDA,
						UnidadeBasica: item.UNID_MEDIDA,
						Valor: item.VALOR,
						status: item.status,
						Moeda: "",
						ReqCompra: "",
						ItemReqCompra: "",
						DescRelevanciaCusto: "",
						DescRelevanciaReserva: ""
					});
					
					index++;
					
					if (index === results.length) {
						res(components);
					}
				}.bind(this));
			}.bind(this)) ;	
		},
		
		deleteVaeesResponseTable: function (user, order, operation, plant) {
			// var aUrl = "/COCKPITOM_SCPHANA/vaees/cockpitOM/services/delete-response-table.xsjs?user='" + user + "'&plant='" + plant + "'&operation='" + operation + "'&maintenanceOrder='" + order + "'";
			var aUrl = "/COCKPITOM_SCPHANA/vaees/cockpitOM/services/delete-response-table.xsjs";
			var obj = {
				user: user,
				plant: plant,
				operation: operation,
				maintenanceOrder: order
			};
			
			jQuery.ajax({
				url: aUrl,
				method: 'POST',
				data: JSON.stringify(obj),
				dataType: 'json',
				success: function () {
					console.log("Delete response table success!");
				},
				error: function () {
					console.log("Delete response table error!");
				}
			});
		},
		
		getDadosComplementaresMaterial: async function (item) {
			return new Promise(function (res, rej) {
				var oModelECC = this.getView().getModel("oModelCockpitOM");
				
				oModelECC.read("/DadosComplementaresMaterialSet(Material='" + item.MATERIAL + "',Centro='" + item.CENTRO + "',TipoOrdem='" + item.CATEGITEM + "')", {
					success: function (oData) {
						res(oData)
					}.bind(this),
					error: function (oError) {
						rej(oError);
					}
				});
			}.bind(this));
		},
		
		openDialogUnloadingPoint: function (results = '') {
			var oModel = this.getView().getModel(),
				oBundle = this.getView().getModel("i18n").getResourceBundle();
				
			this.openDialog("UnloadingPoint"); // Abre o dialog para seleção individual dos pontos de descarga dos materiais selecionados no VAEES.
			
			var jModelOrderMaintenanceCreated = this.getView().getModel("jModelOrderMaintenanceCreated"),
			centro = jModelOrderMaintenanceCreated.getProperty("/Centro"),
			aFilters,
			list = sap.ui.getCore().byId("UnloadingPointList");

			aFilters = [new Filter("Centro", FilterOperator.EQ, centro)];
			
			list.getBinding("items").filter(aFilters);
			
			if (results && results !== '') {
				if (results[0].Material && results[0].Material !== "") {
					this.UnloadingPoint.setSubHeader(new sap.m.Bar({
						contentMiddle : [
							new sap.m.Label({
								text : oBundle.getText("titleMaterial") + "(" + results[0].Descricao + ")"
							})
						]
					}));
					
				} else {
					this.UnloadingPoint.setSubHeader(new sap.m.Bar({
						contentMiddle : [
							new sap.m.Label({
								text : oBundle.getText("titlePartNumber") + "(" + results[0].NumParceiro + ")"
							})
						]
					}));
				}
				
				oModel.setProperty("/VAEESmaterialListCounter", 0);
			} else {
				this.isUnloadingPointInput = true;
			}
		},

		_getOrdemOperacao: function (oModelOrderDetail, arrayFilter) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getView().getModel("oModelCockpitOM");
				var sObjectPath = "/OrdemOperacaoSet";

				oModel.read(sObjectPath, {
					method: "GET",
					filters: arrayFilter,
					success: function (oData) {
						this.getView().byId("OrdemManutencaoToOrdemOperacaoTable").setBusy(false);
						resolved(oData);
					}.bind(this),
					error: function (response) {
							// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
							MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxError11"));
							// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
						oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemOperacao", []);
						this.getView().byId("OrdemManutencaoToOrdemOperacaoTable").setBusy(false);
						rejected(false);
					}.bind(this)
				});
			}.bind(this));
		},

		_getOrdemMap: function (oModelOrderDetail, arrayFilter) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getView().getModel("oModelCockpitOM");
				var sObjectPath = "/OrdemMapSet";

				oModel.read(sObjectPath, {
					method: "GET",
					filters: arrayFilter,
					success: function (oData) {
						this.getView().byId("OrdemManutencaoToOrdemMapTable").setBusy(false);
						resolved(oData);
					}.bind(this),
					error: function (response) {
							// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
							MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxError12"));
							// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
						oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemMap", []);
						this.getView().byId("OrdemManutencaoToOrdemMapTable").setBusy(false);
						rejected(false);
					}.bind(this)
				});
			}.bind(this));
		},

		_getOrdemComponente: function (oModelOrderDetail, arrayFilter) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getView().getModel("oModelCockpitOM");
				var sObjectPath = "/OrdemCompontenteSet";

				oModel.read(sObjectPath, {
					method: "GET",
					filters: arrayFilter,
					success: function (oData) {
						this.getView().byId("OrdemManutencaoToOrdemComponenteTable").setBusy(false);
						resolved(oData);
					}.bind(this),
					error: function (response) {
							// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
							MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxError12"));
							// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
						oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemComponente", []);
						this.getView().byId("OrdemManutencaoToOrdemComponenteTable").setBusy(false);
						rejected(false);
					}.bind(this)
				});
			}.bind(this));
		},

		_getOrdemOrdenacao: function (oModelOrderDetail, arrayFilter) {
			return new Promise(function (resolved, rejected) {
				var oModel = this.getView().getModel("oModelCockpitOM");
				var sObjectPath = "/OrdemOrdenacaoSet";

				oModel.read(sObjectPath, {
					method: "GET",
					filters: arrayFilter,
					success: function (oData) {
						this.getView().byId("OrdemManutencaoToOrdemOrdenacaoTable").setBusy(false);
						resolved(oData);
					}.bind(this),
					error: function (response) {
						// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
						MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxError14"));
						// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
						oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemOrdenacao", []);
						this.getView().byId("OrdemManutencaoToOrdemOrdenacaoTable").setBusy(false);
						rejected(false);
					}.bind(this)
				});
			}.bind(this));
		},

		_getNoteMaintenance: function (note) {
			return new Promise (function (res,rej) {
				if (note && note.length > 0) {
					var oModelECC = this.getView().getModel("oModelCockpitOM");
					var sObjectPath = "/NotaManutencaoSet('" + note + "')";
	
					oModelECC.read(sObjectPath, {
						method: "GET",
						success: function (oData) {
							res(oData);
						}.bind(this),
						error: function (response) {
							rej(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxShow10"));
						}.bind(this)
					});
				} else {
					// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
					rej(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxShow10"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
				}
			}.bind(this));
		},

		setOrderFlow: function (AcaoGravada, AcaoFinalizada) {
			var oModelECC = this._getModelECC(),
				oModelOrderDetail = this.getView().getModel("jModelOrderMaintenanceCreated"),
				codOrdem = oModelOrderDetail.getProperty("/CodOrdem"),
				sPath = "/OrdemParamGravacaoSet";

			var obj = {
				"CodOrdem": codOrdem,
				"AcaoGravada": AcaoGravada,
				"AcaoFinalizada": AcaoFinalizada
			};

			oModelECC.create(sPath, obj, {
				error: function () {
					// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
					MessageBox.show(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxError15"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
				}.bind(this)
			}, this);
		},

		setInputValues: function (data) {
			if (data) {
				var oModelHana = this.getView().getModel("oModelCockpitOM_BWHANA"),
					oModel = this.getView().getModel("jModelOrderMaintenanceCreated"),
					revisao = data.Revisao,
					responsavel = data.CodResponsavel;

				if (revisao.length > 0) {
					oModelHana.read("/FiltroRevisaoSet", {
						method: "GET",
						urlParameters: {
							"top": "1",
							"skip": "0"
						},
						filters: [new Filter("Revisao", FilterOperator.EQ, revisao)],
						success: function (odata, response) {
							if (odata.results.length > 0) {
								oModel.setProperty("/DescRevisao", odata.results[0].DescRevisao);
							}
						}
					});
				}
				if (responsavel.length > 0) {
					oModelHana.read("/FiltroResponsavelSet", {
						method: "GET",
						urlParameters: {
							"top": "1",
							"skip": "0"
						},
						filters: [new Filter("Responsavel", FilterOperator.EQ, responsavel)],
						success: function (odata, response) {
							if (odata.results.length > 0) {
								oModel.setProperty("/Responsavel", odata.results[0].NomeResponsavel);
							}
						}
					});
				}
			} else {
				var oModel = this.getView().getModel("jModelOrderMaintenanceCreated");
				
				oModel.setProperty("/DescRevisao", "");
				oModel.setProperty("/Revisao", "");
				oModel.setProperty("/Responsavel", "");
			}
		},

		updateSuggestionItems: function (oEvent) {
			var value = oEvent.getParameters().newValue,
				oModelECC = this._getModelECC();

			if (value.length > 0) {
				var input = sap.ui.getCore().byId(oEvent.getParameters().id),
					aFilter = new Filter({
						filters: [
							new Filter("Unidade", FilterOperator.Contains, value.toString()),
							new Filter("Descricao", FilterOperator.Contains, value)
						],
						and: false,
					});

				var itemTemplate = new sap.ui.core.ListItem(); //  creating a ListItem object                  
				itemTemplate.bindProperty("key", "oModelCockpitOM>Unidade");
				itemTemplate.bindProperty("text", "oModelCockpitOM>Descricao");

				input.bindAggregation("suggestionItems", {
					path: "oModelCockpitOM>/FiltroUnidadeSet",
					filters: aFilter,
					template: itemTemplate,
					templateShareable: true,
				});

				// input.getBinding("suggestionItems").filter(aFilter);

				// oModelECC.read("/FiltroUnidadeSet", {
				// 	method: "GET",
				// 	filters: aFilters,
				// 	success: function (odata, response) {
				// input.bindAggregation("suggestionItems", {
				// 	path: "/FiltroUnidadeSet",
				// 	template: new sap.ui.core.Item({
				// 		text: "{text}"
				// 	})
				// });
				// 	},
				// 	error: function (response) {

				// 	}
				// });
			}

			// suggestionItems="{oModelCockpitOM>/FiltroUnidadeSet}"
		},

		updateSuggestionItemsChaveControle: function (oEvent) {
			var value = oEvent.getParameters().newValue,
				oModelECC = this._getModelECC();

			if (value.length > 0) {
				var input = sap.ui.getCore().byId(oEvent.getParameters().id),
					aFilter = new Filter({
						filters: [
							new Filter("ChaveControle", FilterOperator.Contains, value.toString()),
							new Filter("Descricao", FilterOperator.Contains, value.toString())
						],
						and: false,
					});

				var itemTemplate = new sap.ui.core.ListItem(); //  creating a ListItem object                  
				itemTemplate.bindProperty("key", "oModelCockpitOM>ChaveControle");
				itemTemplate.bindProperty("text", "oModelCockpitOM>Descricao");

				input.bindAggregation("suggestionItems", {
					path: "oModelCockpitOM>/FiltroChaveControleMAPSet",
					filters: aFilter,
					template: itemTemplate,
					templateShareable: true,
				});
			}
		},

		////// Operação / Operation
		 padWithZeroes: function(n, width) {
			while(n.length < width) {
				n = '0' + n;
			}
			
			return n;
		},
		onAddOperationsButtonPressed: function () {
			this.openDialog("operation");
			this.defaultValuesOperationDialog();
		},
		
		defaultValuesOperationDialog: function () {
			var oModelValueHelp = this.getView().getModel("oModelValueHelp");
			
			// Início - Gabriel Aquino - C0621885 - 12/04/2022 - Incluindo valores default nos campos.
			var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");
			var chaveControle = jModelOrder.getProperty("/ChaveControle");
			var centroPlanejamento = jModelOrder.getProperty("/Centro");
			var centroTrabalho = jModelOrder.getProperty("/CentroTrabalho");
			var localInstalacao = jModelOrder.getProperty("/CodLocalInstalacao");
			var equipamento = jModelOrder.getProperty("/Equipamento");
			
			var newOperation = 0;
			var operations = jModelOrder.getProperty("/OrdemManutencaoToOrdemOperacao").filter(function (item) { // Retona somente as operações que não foram marcadas para serem apagadas.
				return item.status !== "delete";
			});
			
			if (operations.length > 0) {
				newOperation =	parseInt(operations.slice(-1)[0].Operacao);
			}
			
			newOperation = newOperation + 10;
			
			var newOperationText = this.padWithZeroes(newOperation.toString(), 4);
			// Fim - Gabriel Aquino - C0621885 - 12/04/2022 - Incluido valores default nos campos.
			
			oModelValueHelp.setProperty("/operation/Unidade", "H");
			oModelValueHelp.setProperty("/operation/UnidDuracao", "H");
			
			// Início - Gabriel Aquino - C0621885 - 12/04/2022 - Incluido valores default nos campos.
			oModelValueHelp.setProperty("/operation/Operacao", newOperationText );
			oModelValueHelp.setProperty("/operation/ChaveControle", "PM01");
			oModelValueHelp.setProperty("/operation/Centro", centroPlanejamento);
			oModelValueHelp.setProperty("/operation/CentroTrabalho", centroTrabalho);
			oModelValueHelp.setProperty("/operation/LocalInstalacao", localInstalacao);
			oModelValueHelp.setProperty("/operation/Equipamento", equipamento);
			// Fim - Gabriel Aquino - C0621885 - 12/04/2022 - Incluindo valores default nos campos.
		},

		insertOperation: function (oEvent) {
			var oModel = this.getView().getModel(),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				operacao = oModelValueHelp.getProperty("/operation/Operacao"),
				subOperacao = oModelValueHelp.getProperty("/operation/SubOperacao");
		  
		  // Inicio - 13/04/2022 - Marcell Abreu
		  var	duracao = oModelValueHelp.getProperty("/operation/Duracao"),
				qtdeExec = oModelValueHelp.getProperty("/operation/NumCapacidade");
			if (duracao > 0 || qtdeExec > 0) {
			    var trabalho = duracao * qtdeExec;
				oModelValueHelp.setProperty("/operation/Trabalho", trabalho.toFixed(1) );
			}
		 // Fim - 13/04/2022 - Marcell Abreu	
		 
			if (this.validadeInputFieldsOperacao(oModelValueHelp)) {
				var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");

				//Inicio - Marcell Abreu - 20/01/2022 - Correção Bloqueio do campo descrição
				oModelValueHelp.getData().operation.ListaTarefas = "";
				//Fim - Marcell Abreu - 20/01/2022 - Correção Bloqueio do campo descrição
				
				var obj = Object.assign({}, oModelValueHelp.getData().operation);
				obj.status = "new";
				obj.Descricao = obj.Descricao.split('\n')[0]; // A descrição curta é somente no primeiro parágrafo
				obj.Descricao = obj.Descricao.substring(0, 40); // A descrição curta contém somente 40 caracteres
				obj.SubOperacao = obj.SubOperacao ? obj.SubOperacao : ""; // Este campo não pode ser undefined para realizar as comparações no metodo validateOperation

				var list = jModelOrder.getProperty("/OrdemManutencaoToOrdemOperacao");

				if (list && list.length > 0) {
					var index = this.validateOperation(list, operacao, subOperacao);
					
					if (index < 0) { //Não existe na tabela
						list.push(Object.assign({}, obj));

						list.sort(function (a, b) {
							a.SubOperacao = !a.SubOperacao ? "" : a.SubOperacao;
							b.SubOperacao = !b.SubOperacao ? "" : b.SubOperacao;

							return a.Operacao - b.Operacao || a.SubOperacao - b.SubOperacao; // Ordenando em ordem crescente (-) por Operação e depois por SubOperacao
						});

						oModel.setProperty("/operacaoInputOperacaoState", "None");
						jModelOrder.setProperty("/OrdemManutencaoToOrdemOperacao", list);
						this.clearDialogModel("operation");
						// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow10"));
						// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						this.closeDialog();
						
						this.hasChanged = true;
					} else {
						if (list[index].status === "delete") { // Caso o usuário esteja tentando inserir a mesma operação que ele apagou, este trecho irá voltar esse registro apagado com as novas informações que ele preencheu mas com o status "edited" ao invés de "delete", para que ao salvar a ordem não dê conflito de inserir uma operação 0010 e depois excluir a "mesma" operação 0010.
							list[index] = obj;
							list[index].status = "edited";
							
							oModel.setProperty("/operacaoInputOperacaoState", "None");
							jModelOrder.setProperty("/OrdemManutencaoToOrdemOperacao", list);
							this.clearDialogModel("operation");
							
							MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow10"));
							
							this.closeDialog();
						
							this.hasChanged = true
						} else { // A operação já existe e não foi marcada como "delete" pelo o usuário
							oModel.setProperty("/operacaoInputOperacaoState", "Error");
							// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
							MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow11"));
							// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						}
					}
				} else {
					jModelOrder.setProperty("/OrdemManutencaoToOrdemOperacao", [Object.assign({}, obj)]);
					this.clearDialogModel("operation");
					// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow11"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
					this.closeDialog();
					this.hasChanged = true;
				}

			}
		},

		insertContinueOperation: function (oEvent) {
			var oModel = this.getView().getModel(),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				operacao = oModelValueHelp.getProperty("/operation/Operacao"),
				subOperacao = oModelValueHelp.getProperty("/operation/SubOperacao");

	     // Inicio - 13/04/2022 - Marcell Abreu
		  var	duracao = oModelValueHelp.getProperty("/operation/Duracao"),
				qtdeExec = oModelValueHelp.getProperty("/operation/NumCapacidade");
			if (duracao > 0 || qtdeExec > 0) {
			    var trabalho = duracao * qtdeExec;
				oModelValueHelp.setProperty("/operation/Trabalho", trabalho.toFixed(1) );
			}
		 // Fim - 13/04/2022 - Marcell Abreu
		 
			if (this.validadeInputFieldsOperacao(oModelValueHelp)) {
				var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");

				var obj = Object.assign({}, oModelValueHelp.getData().operation);
				obj.status = "new";
				obj.Descricao = obj.Descricao.split('\n')[0]; // A descrição curta é somente no primeiro parágrafo
				obj.Descricao = obj.Descricao.substring(0, 40); // A descrição curta contém somente 40 caracteres

				var list = jModelOrder.getProperty("/OrdemManutencaoToOrdemOperacao");

				if (list && list.length > 0) {
					var index = this.validateOperation(list, operacao, subOperacao);
					if (index < 0) { //Não existe na tabela
						list.push(Object.assign({}, obj));

						list.sort(function (a, b) {
							a.SubOperacao = !a.SubOperacao ? "" : a.SubOperacao;
							b.SubOperacao = !b.SubOperacao ? "" : b.SubOperacao;

							return a.Operacao - b.Operacao || a.SubOperacao - b.SubOperacao; // Ordenando em ordem crescente (-) por Operação e depois por SubOperacao
						});

						oModel.setProperty("/operacaoInputOperacaoState", "None");
						jModelOrder.setProperty("/OrdemManutencaoToOrdemOperacao", list);
						MessageToast.show("Operação incluída com sucesso!");
						this.clearDialogModel("operation");
						
						this.defaultValuesOperationDialog();
						
						this.hasChanged = true;
					} else {
						if (list[index].status === "delete") { // Caso o usuário esteja tentando inserir a mesma operação que ele apagou, este trecho irá voltar esse registro apagado com as novas informações que ele preencheu mas com o status "edited" ao invés de "delete", para que ao salvar a ordem não dê conflito de inserir uma operação 0010 e depois excluir a "mesma" operação 0010.
							list[index] = obj;
							list[index].status = "edited";
							
							oModel.setProperty("/operacaoInputOperacaoState", "None");
							jModelOrder.setProperty("/OrdemManutencaoToOrdemOperacao", list);
							this.clearDialogModel("operation");
							
							MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow10"));
							
							this.hasChanged = true;
						} else { // A operação já existe e não foi marcada como "delete" pelo o usuário
							oModel.setProperty("/operacaoInputOperacaoState", "Error");
							// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
							MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow11"));
							// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						}
					}
				} else {
					jModelOrder.setProperty("/OrdemManutencaoToOrdemOperacao", [Object.assign({}, obj)]);
					// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow10"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
					this.clearDialogModel("operation");
					this.hasChanged = true;
				}

			}
		},

		validadeInputFieldsOperacao: function (oModelValueHelp) {
			var aux = true,
				oModel = this.getView().getModel(),
				operacao = oModelValueHelp.getProperty("/operation/Operacao"),
				descricao = oModelValueHelp.getProperty("/operation/Descricao"),
				chaveControle = oModelValueHelp.getProperty("/operation/ChaveControle"),
				centro = oModelValueHelp.getProperty("/operation/Centro"),
				centroTrabalho = oModelValueHelp.getProperty("/operation/CentroTrabalho");

	// Inicio - 13/04/2022 - Marcell Abreu 
	if(chaveControle == 'PM01' || chaveControle == 'YPM1' ){
	  var	duracao = oModelValueHelp.getProperty("/operation/Duracao"),
				qtdeExec = oModelValueHelp.getProperty("/operation/NumCapacidade");
			
			if (duracao > 0) {
				oModel.setProperty("/operacaoInputDuracaoState", "None");
				oModel.setProperty("/operacaoInputDuracaoStateText", "");
			} else {
				aux = false;
				oModel.setProperty("/operacaoInputDuracaoState", "Error");
				oModel.setProperty("/operacaoInputDuracaoStateText", 
				this.getView().getModel("i18n").getResourceBundle().getText("campoObrig"));
			}
			if (qtdeExec > 0) {
				oModel.setProperty("/operacaoInputNumCapacidadeState", "None");
				oModel.setProperty("/operacaoInputNumCapacidadeStateText", "");
			} else {
				aux = false;
				oModel.setProperty("/operacaoInputNumCapacidadeState", "Error");
				oModel.setProperty("/operacaoInputNumCapacidadeStateText", 
				this.getView().getModel("i18n").getResourceBundle().getText("campoObrig"));
			}
	}
			// Fim - 13/04/2022 - Marcell Abreu 
			
		
		
			if (operacao > 0) {
				oModel.setProperty("/operacaoInputOperacaoState", "None");
				oModel.setProperty("/operacaoInputOperacaoStateText", "");
			} else {
				aux = false;
				oModel.setProperty("/operacaoInputOperacaoState", "Error");
				oModel.setProperty("/operacaoInputOperacaoStateText", 
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				this.getView().getModel("i18n").getResourceBundle().getText("campoObrig"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
			}

			if (descricao && descricao.replace(/\s+/g, '').length > 0) {
				oModel.setProperty("/operacaoInputDescricaoState", "None");
				oModel.setProperty("/operacaoInputDescricaoStateText", "");
			} else {
				aux = false;
				oModel.setProperty("/operacaoInputDescricaoState", "Error");
				oModel.setProperty("/operacaoInputDescricaoStateText", 
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				this.getView().getModel("i18n").getResourceBundle().getText("campoObrig"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
			}

			if (chaveControle && chaveControle.replace(/\s+/g, '').length > 0) {
				oModel.setProperty("/operacaoInputChaveControleState", "None");
				oModel.setProperty("/operacaoInputChaveControleStateText", "");
			} else {
				aux = false;
				oModel.setProperty("/operacaoInputChaveControleState", "Error");
				oModel.setProperty("/operacaoInputChaveControleStateText", 
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				this.getView().getModel("i18n").getResourceBundle().getText("campoObrig"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
			}

			if (centro && centro.replace(/\s+/g, '').length > 0) {
				oModel.setProperty("/operacaoInputCentroState", "None");
				oModel.setProperty("/operacaoInputCentroStateText", "");
			} else {
				aux = false;
				oModel.setProperty("/operacaoInputCentroState", "Error");
				oModel.setProperty("/operacaoInputCentroStateText", 
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				this.getView().getModel("i18n").getResourceBundle().getText("campoObrig"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
			}

			if (centroTrabalho && centroTrabalho.replace(/\s+/g, '').length > 0) {
				oModel.setProperty("/operacaoInputCentroTrabalhoState", "None");
				oModel.setProperty("/operacaoInputCentroTrabalhoStateText", "");
			} else {
				aux = false;
				oModel.setProperty("/operacaoInputCentroTrabalhoState", "Error");
				oModel.setProperty("/operacaoInputCentroTrabalhoStateText", 
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				this.getView().getModel("i18n").getResourceBundle().getText("campoObrig"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
			}

			return aux;
		},

		editOperation: function (oEvent) {
			var oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
			    //obj = Object.assign({}, oModelValueHelp.getData().operation),	
				sPath = oModelValueHelp.getProperty("/operationEdit");

	    // Inicio - 13/04/2022 - Marcell Abreu
		  var	duracao = oModelValueHelp.getProperty("/operation/Duracao"),
				qtdeExec = oModelValueHelp.getProperty("/operation/NumCapacidade");
			if (duracao > 0 || qtdeExec > 0) {
			    var trabalho = duracao * qtdeExec;
				oModelValueHelp.setProperty("/operation/Trabalho", trabalho.toFixed(1) );
			}
			
			var obj = Object.assign({}, oModelValueHelp.getData().operation);
		 // Fim - 13/04/2022 - Marcell Abreu
		 
			if (obj.status === "old") {
				obj.status = "edited";
			}
			
			obj.Descricao = obj.Descricao.split('\n')[0]; // A descrição curta é somente no primeiro parágrafo
			obj.Descricao = obj.Descricao.substring(0, 40); // A descrição curta contém somente 40 caracteres
			
			if (this.validadeInputFieldsOperacao(oModelValueHelp)) {
				jModelOrder.setProperty(sPath, Object.assign({}, obj));

				this.clearDialogModel("operation");
				this.closeDialog();
				
				this.hasChanged = true;
			}
		},

		onDeleteOperationsButtonPressed: function (oEvent) {
			MessageBox.warning(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxWarning1"), {
				actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],
				emphasizedAction: MessageBox.Action.OK,
				onClose: function (sAction) {
					if (sAction !== "CANCEL") {
						this.handleDeletionOperation();
					}
				}.bind(this)
			}, this);
		},
		
		handleDeletionOperation: function () {
			var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				list = jModelOrder.getProperty("/OrdemManutencaoToOrdemOperacao"),
				table = this.getView().byId("OrdemManutencaoToOrdemOperacaoTable"),
				selectedSPath = table.getSelectedContextPaths(),
				index = -1,
				obj = "";

			if (selectedSPath.length > 0) {
				for (var i = selectedSPath.length - 1; i >= 0; i--) {
					obj = jModelOrder.getProperty(selectedSPath[i]);
					
					if (obj.status && obj.status === "old" || obj.status === "edited") {
						obj.status = "delete";
					} else {
						var regex = new RegExp("([0-9]+)");
	
						index = regex.exec(selectedSPath[i]);
	
						list.splice(index[0], 1);
					}
					
					//Remoção de todas as Ordenações, MAPs e Materiais/Componentes relacionados a operação
					jModelOrder.getProperty("/OrdemManutencaoToOrdemOrdenacao").map(function (item) {
						if (item.Operacao === obj.Operacao) {
							if (item.status && item.status === "old" || item.status === "edited") {
								item.status = "deleteByOperation"; // Este status significa que quando a operação for deletada, o SAP automaticamente irá remover esta orndenação. Logo, não é necessário entrar no fluxo do status "delete" ao salvar.
								return item;
							}
						}
					});
					
					jModelOrder.getProperty("/OrdemManutencaoToOrdemMap").map(function (item) {
						if (item.Operacao === obj.Operacao) {
							if (item.status && item.status === "old" || item.status === "edited") {
								item.status = "deleteByOperation"; // Este status significa que quando o MAP for deletado, o SAP automaticamente irá remover este MAP. Logo, não é necessário entrar no fluxo do status "delete" ao salvar.
								return item;
							}
						}
					});
					
					jModelOrder.getProperty("/OrdemManutencaoToOrdemComponente").map(function (item) {
						if (item.Operacao === obj.Operacao) {
							if (item.status && item.status === "old" || item.status === "edited") {
								item.status = "deleteByOperation"; // Este status significa que quando o Material/Componente for deletado, o SAP automaticamente irá remover este Material/Componente. Logo, não é necessário entrar no fluxo do status "delete" ao salvar.
							} else {
								var regex = new RegExp("([0-9]+)");
	
								index = regex.exec(selectedSPath[i]);
			
								list.splice(index[0], 1);
							}
						}
						return item;
					});
				}
				
				table.removeSelections();
				jModelOrder.refresh(true);
				
				this.hasChanged = true;
			}
		},

		onEditOperationsButtonPressed: function (oEvent) {
			var sPath = oEvent.getSource().getEventingParent().getBindingContextPath(),
				oModel = this.getView().getModel("jModelOrderMaintenanceCreated"),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				row = oModel.getProperty(sPath);
				
			if (row.status === "old" && !row.DescricaoLonga) {
				this.loadLongText(row, true);
			}
			
			oModelValueHelp.setProperty("/operation", Object.assign({}, row));
			oModelValueHelp.setProperty("/operationEdit", sPath);
			
			this.openDialog("operation", "Edit");
		},

		onBulkAdjustmentOperationsButtonPressed: function (oEvent) {
			this.openDialog("operationBulkAdjustment");
		},

		bulkAdjustmentOperations: function (oEvent) {
			var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				list = jModelOrder.getProperty("/OrdemManutencaoToOrdemOperacao"),
				jModelValueHelp = this.getView().getModel("oModelValueHelp"),
				localInstalacao = jModelValueHelp.getProperty("/operationBulkAdjustment/localInstalacaoInputOperacao"),
				equipamento = jModelValueHelp.getProperty("/operationBulkAdjustment/Equipamento"),
				chaveControle = jModelValueHelp.getProperty("/operationBulkAdjustment/ChaveControle"),
				centroCentroTrabalho = jModelValueHelp.getProperty("/operationBulkAdjustment/Centro"),
				centroTrabalho = jModelValueHelp.getProperty("/operationBulkAdjustment/CentroTrabalho");

			if (list.length > 0) {
				list.map(function (item) {
					if (localInstalacao && localInstalacao.length > 0) {
						item.LocalInstalacao = localInstalacao;
					}
					if (equipamento && equipamento.length > 0) {
						item.Equipamento = equipamento;
					}
					if (chaveControle && chaveControle.length > 0) {
						item.ChaveControle = chaveControle;
					}
					if (centroCentroTrabalho && centroCentroTrabalho.length > 0) {
						item.Centro = centroCentroTrabalho;
					}
					if (centroTrabalho && centroTrabalho.length > 0) {
						item.CentroTrabalho = centroTrabalho;
					}
				});

				jModelOrder.refresh();
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow12"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				this.clearDialogModel("operationBulkAdjustment");
				this.closeDialog();
				
				this.hasChanged = true;
			} else {
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow13"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
			}
		},
		
		updateShortDescription: function (oEvent) {
			var sValue = oEvent.getSource().getValue();
			
			sValue = sValue.split('\n')[0]; // A descrição curta é somente no primeiro parágrafo
			
			sValue = sValue.substring(0, 40); // A descrição curta contém somente 40 caracteres
			
			this.getView().getModel("oModelValueHelp").setProperty("/operation/Descricao", sValue);	
		},

		////// Ordenação / Ordination

		onAddOrdinationsButtonPressed: function () {
			this.openDialog("ordination");
		},

		insertOrdination: function (oEvent) {
			var oModel = this.getView().getModel(),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				operacao = oModelValueHelp.getProperty("/ordination/Operacao"),
				subOperacao = oModelValueHelp.getProperty("/ordination/OperacaoPredecessora");

			if (this.validadeInputFieldsOrdination(oModelValueHelp)) {
				var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");

				var obj = Object.assign({}, oModelValueHelp.getData().ordination);
				obj.status = "new";
				
				var list = jModelOrder.getProperty("/OrdemManutencaoToOrdemOrdenacao");

				if (list && list.length > 0) {
					var index = this.validateOperationOnOrditaion(list, operacao, subOperacao);
					
					if (index < 0) { //Não existe na tabela
						list.push(Object.assign({}, obj));

						list.sort(function (a, b) {
							a.OperacaoPredecessora = !a.OperacaoPredecessora ? "" : a.OperacaoPredecessora;
							b.OperacaoPredecessora = !b.OperacaoPredecessora ? "" : b.OperacaoPredecessora;

							return a.Operacao - b.Operacao || a.OperacaoPredecessora - b.OperacaoPredecessora; // Ordenando em ordem crescente (-) por Operação e depois por OperacaoPredecessora
						});

						oModel.setProperty("/operacaoInputOperacaoState", "None");
						jModelOrder.setProperty("/OrdemManutencaoToOrdemOrdenacao", list);
						this.clearDialogModel("ordination");
						// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow14"));
						// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						this.closeDialog();
						
						this.hasChanged = true;
					} else { // Existe na tabela e não esta editando o item
						if (list[index].status === "delete" || list[index].status === "deleteByOperation") { // Caso o usuário esteja tentando inserir a mesma operação que ele apagou, este trecho irá voltar esse registro apagado com as novas informações que ele preencheu mas com o status "edited" ao invés de "delete", para que ao salvar a ordem não dê conflito de inserir uma operação 0010 e depois excluir a "mesma" operação 0010.
							list[index] = obj;
							list[index].status = "edited";
							
							oModel.setProperty("/operacaoInputOperacaoState", "None");
							jModelOrder.setProperty("/OrdemManutencaoToOrdemOperacao", list);
							this.clearDialogModel("operation");
							
							MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow14"));
							
							this.hasChanged = true;
						} else { // A operação já existe e não foi marcada como "delete" pelo o usuário
							oModel.setProperty("/operacaoInputOperacaoState", "Error");
							// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
							MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow11"));
							// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						}
					}
				} else {
					jModelOrder.setProperty("/OrdemManutencaoToOrdemOrdenacao", [Object.assign({}, obj)]);
					this.clearDialogModel("ordination");
					// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow14"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
					this.closeDialog();
					this.hasChanged = true;
				}
			} else {
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow16"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				oModel.setProperty("/operacaoInputOperacaoState", "Error");
			}
		},

		insertContinueOrdination: function (oEvent) {
			var oModel = this.getView().getModel(),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				operacao = oModelValueHelp.getProperty("/ordination/Operacao"),
				subOperacao = oModelValueHelp.getProperty("/ordination/OperacaoPredecessora");

			if (this.validadeInputFieldsOrdination(oModelValueHelp)) {
				var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");

				var obj = Object.assign({}, oModelValueHelp.getData().ordination);
				obj.status = "new";
				
				var list = jModelOrder.getProperty("/OrdemManutencaoToOrdemOrdenacao");

				if (list && list.length > 0) {
					var index = this.validateOperationOnOrditaion(list, operacao, subOperacao);

					if (index < 0) { //Não existe na tabela
						list.push(Object.assign({}, obj));

						list.sort(function (a, b) {
							a.OperacaoPredecessora = !a.OperacaoPredecessora ? "" : a.OperacaoPredecessora;
							b.OperacaoPredecessora = !b.OperacaoPredecessora ? "" : b.OperacaoPredecessora;

							return a.Operacao - b.Operacao || a.OperacaoPredecessora - b.OperacaoPredecessora; // Ordenando em ordem crescente (-) por Operação e depois por OperacaoPredecessora
						});

						oModel.setProperty("/operacaoInputOperacaoState", "None");
						jModelOrder.setProperty("/OrdemManutencaoToOrdemOrdenacao", list);
						this.clearDialogModelOrdination();
						// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow14"));
						// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						
						this.hasChanged = true;
					} else { // Existe na tabela e não esta editando o item
						if (list[index].status === "delete" || list[index].status === "deleteByOperation") { // Caso o usuário esteja tentando inserir a mesma operação que ele apagou, este trecho irá voltar esse registro apagado com as novas informações que ele preencheu mas com o status "edited" ao invés de "delete", para que ao salvar a ordem não dê conflito de inserir uma operação 0010 e depois excluir a "mesma" operação 0010.
							list[index] = obj;
							list[index].status = "edited";
							
							oModel.setProperty("/operacaoInputOperacaoState", "None");
							jModelOrder.setProperty("/OrdemManutencaoToOrdemOperacao", list);
							this.clearDialogModelOrdination();
							
							MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow14"));
							
							this.hasChanged = true;
						} else { // A operação já existe e não foi marcada como "delete" pelo o usuário
							oModel.setProperty("/operacaoInputOperacaoState", "Error");
							// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
							MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow11"));
							// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						}
					}
				} else {
					jModelOrder.setProperty("/OrdemManutencaoToOrdemOrdenacao", [Object.assign({}, obj)]);
					this.clearDialogModelOrdination();
					// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow14"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
					this.hasChanged = true;
				}
			} else {
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow16"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				oModel.setProperty("/operacaoInputOperacaoState", "Error");
			}
		},
		
		validadeInputFieldsOrdination: function (oModelValueHelp) {
			var aux = true,
				oModel = this.getView().getModel(),
				operacaoSucessora = oModelValueHelp.getProperty("/ordination/Operacao"),
				operacaoPredecessora = oModelValueHelp.getProperty("/ordination/OperacaoPredecessora"),
				ordemPredecessora = oModelValueHelp.getProperty("/ordination/OrdemPredecessora");

				if (operacaoSucessora > 0) {
					oModel.setProperty("/ordinationInputOperacaoState", "None");
					oModel.setProperty("/ordinationInputOperacaoStateText", "");
				} else {
					aux = false;
					oModel.setProperty("/ordinationInputOperacaoState", "Error");
					oModel.setProperty("/ordinationInputOperacaoStateText", 
					this.getView().getModel("i18n").getResourceBundle().getText("campoObrig"));
				}
				
				if (operacaoPredecessora > 0) {
					oModel.setProperty("/ordinationInputOperacaoPredecessoraState", "None");
					oModel.setProperty("/ordinationInputOperacaoPredecessoraStateText", "");
				} else {
					aux = false;
					oModel.setProperty("/ordinationInputOperacaoPredecessoraState", "Error");
					oModel.setProperty("/ordinationInputOperacaoPredecessoraStateText", 
					this.getView().getModel("i18n").getResourceBundle().getText("campoObrig"));
				}
				
				if (ordemPredecessora > 0) {
					oModel.setProperty("/ordinationInputOrdemPredecessoraState", "None");
					oModel.setProperty("/ordinationInputOrdemPredecessoraStateText", "");
				} else {
					aux = false;
					oModel.setProperty("/ordinationInputOrdemPredecessoraState", "Error");
					oModel.setProperty("/ordinationInputOrdemPredecessoraStateText", 
					this.getView().getModel("i18n").getResourceBundle().getText("campoObrig"));
				}

			return aux;
		},

		editOrdination: function (oEvent) {
			var oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				obj = Object.assign({}, oModelValueHelp.getData().ordination),
				sPath = oModelValueHelp.getProperty("/ordinationEdit");

			jModelOrder.setProperty(sPath, Object.assign({}, obj));
			this.clearDialogModel("ordination");
			this.closeDialog();
			
			this.hasChanged = true;
		},

		onDeleteOrdinationsButtonPressed: function (oEvent) {
			var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				list = jModelOrder.getProperty("/OrdemManutencaoToOrdemOrdenacao"),
				table = this.getView().byId("OrdemManutencaoToOrdemOrdenacaoTable"),
				selectedSPath = table.getSelectedContextPaths(),
				row = {},
				index = -1,
				obj = "";
				
			if (selectedSPath.length > 0) {
				for (var i = selectedSPath.length - 1; i >= 0; i--) {
					obj = jModelOrder.getProperty(selectedSPath[i]);
					
					if (obj.status && obj.status === "old" || obj.status === "edited") {
						obj.status = "delete";
					} else {
						var regex = new RegExp("([0-9]+)");
	
						index = regex.exec(selectedSPath[i]);
	
						list.splice(index[0], 1);
					}
				}

				table.removeSelections();
				jModelOrder.refresh(true);
				
				this.hasChanged = true;
			}
		},

		onEditOrdinationsButtonPressed: function (oEvent) {
			var sPath = oEvent.getSource().getEventingParent().getBindingContextPath(),
				oModel = this.getView().getModel("jModelOrderMaintenanceCreated"),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				row = oModel.getProperty(sPath);

			oModelValueHelp.setProperty("/ordination", Object.assign({}, row));
			oModelValueHelp.setProperty("/ordinationEdit", sPath);

			this.openDialog("ordination", "Edit");
		},

		////// MAP

		onAddMapButtonPressed: function () {
			this.openDialog("map");

			var oModel = this.getView().getModel();

			oModel.setProperty("/auxTipoMap", 0);
			oModel.setProperty("/MAPVisible", true);
			oModel.setProperty("/MaterialVisible", false);
			oModel.setProperty("/EquipmentVisible", false);
			oModel.setProperty("/MAPunitEnabled", false);
		},

		insertMap: function (oEvent) {
			var oModel = this.getView().getModel(),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				operacao = oModelValueHelp.getProperty("/map/Operacao"),
				meioAuxiliar = oModelValueHelp.getProperty("/map/MeioAuxiliar"),
				material = oModelValueHelp.getProperty("/map/Material"),
				centro = oModelValueHelp.getProperty("/map/Centro"),
				equipamento = oModelValueHelp.getProperty("/map/Equipamento"),
				index = oModel.getProperty("/auxTipoMap");

			if ((operacao && operacao.replace(/\s+/g, '').length > 0) &&
				((index === 0 && meioAuxiliar) ||
				 (index === 1 && material && centro) ||
				 (index === 2 && equipamento))) {
				var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");

				var obj = Object.assign({}, oModelValueHelp.getData().map);
				obj.status = "new";
				
				var list = jModelOrder.getProperty("/OrdemManutencaoToOrdemMap");

				if (list && list.length > 0) {
					// if (this.validateOperation(list, operacao) < 0) { //Não existe na tabela
					list.push(Object.assign({}, obj));

					list.sort(function (a, b) {
						a.Operacao = !a.Operacao ? "" : a.Operacao;
						b.Operacao = !b.Operacao ? "" : b.Operacao;
						a.Item = !a.Item ? "" : a.Item;
						b.Item = !b.Item ? "" : b.Item;

						return a.Operacao - b.Operacao || a.Item - b.Item;
					});

					oModel.setProperty("/mapInputOperacaoState", "None");
					jModelOrder.setProperty("/OrdemManutencaoToOrdemMap", list);
					this.clearDialogModel("map");
						// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow17"));
						// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						
					this.closeDialog();
					
					this.hasChanged = true;
					// } else { // Existe na tabela e não esta editando o item
					// 	oModel.setProperty("/mapInputOperacaoState", "Error");
					// 	MessageToast.show("Esta operação já existe!");
					// }
				} else {
					jModelOrder.setProperty("/OrdemManutencaoToOrdemMap", [Object.assign({}, obj)]);
					this.clearDialogModel("map");
						// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow17"));
						// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
					this.closeDialog();
					this.hasChanged = true;
				}
			} else {
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow16"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				oModel.setProperty("/mapInputOperacaoState", "Error");
			}
		},

		insertContinueMap: function (oEvent) {
			var oModel = this.getView().getModel(),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				operacao = oModelValueHelp.getProperty("/map/Operacao"),
				meioAuxiliar = oModelValueHelp.getProperty("/map/MeioAuxiliar"),
				material = oModelValueHelp.getProperty("/map/Material"),
				centro = oModelValueHelp.getProperty("/map/Centro"),
				equipamento = oModelValueHelp.getProperty("/map/Equipamento"),
				index = oModel.getProperty("/auxTipoMap");

			if ((operacao && operacao.replace(/\s+/g, '').length > 0) &&
				((index === 0 && meioAuxiliar) ||
				 (index === 1 && material && centro) ||
				 (index === 2 && equipamento))) {
				var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");

				var obj = Object.assign({}, oModelValueHelp.getData().map);
				obj.status = "new";
				
				var list = jModelOrder.getProperty("/OrdemManutencaoToOrdemMap");

				if (list && list.length > 0) {
					// if (this.validateOperation(list, operacao) < 0) { //Não existe na tabela
					list.push(Object.assign({}, obj));

					list.sort(function (a, b) {
						a.Operacao = !a.Operacao ? "" : a.Operacao;
						b.Operacao = !b.Operacao ? "" : b.Operacao;
						a.Item = !a.Item ? "" : a.Item;
						b.Item = !b.Item ? "" : b.Item;

						return a.Operacao - b.Operacao || a.Item - b.Item;
					});

					oModel.setProperty("/mapInputOperacaoState", "None");
					jModelOrder.setProperty("/OrdemManutencaoToOrdemMap", list);
					this.clearDialogModel("map");
						// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow17"));
						// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
					this.hasChanged = true;
					// } else { // Existe na tabela e não esta editando o item
					// 	oModel.setProperty("/mapInputOperacaoState", "Error");
					// 	MessageToast.show("Esta operação já existe!");
					// }
				} else {
					jModelOrder.setProperty("/OrdemManutencaoToOrdemMap", [Object.assign({}, obj)]);
					this.clearDialogModel("map");
						// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow17"));
						// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
					this.hasChanged = true;
				}
			} else {
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow16"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				oModel.setProperty("/mapInputOperacaoState", "Error");
			}
		},

		editMap: function (oEvent) {
			var oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				obj = Object.assign({}, oModelValueHelp.getData().map),
				sPath = oModelValueHelp.getProperty("/mapEdit");
				
			if (obj.status === "old") {
				obj.status = "edited";
			}

			jModelOrder.setProperty(sPath, Object.assign({}, obj));
			this.clearDialogModel("map");
			this.closeDialog();
			
			this.hasChanged = true;
		},

		onDeleteMapButtonPressed: function (oEvent) {
			var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				list = jModelOrder.getProperty("/OrdemManutencaoToOrdemMap"),
				table = this.getView().byId("OrdemManutencaoToOrdemMapTable"),
				selectedSPath = table.getSelectedContextPaths(),
				row = {},
				index = -1,
				obj = "";

			if (selectedSPath.length > 0) {
				for (var i = selectedSPath.length - 1; i >= 0; i--) {
					obj = jModelOrder.getProperty(selectedSPath[i]);
					
					if (obj.status && obj.status === "old" || obj.status === "edited") {
						obj.status = "delete";
					} else {
						var regex = new RegExp("([0-9]+)");
	
						index = regex.exec(selectedSPath[i]);
	
						list.splice(index[0], 1);
					}
				}

				table.removeSelections();
				jModelOrder.refresh();
				
				this.hasChanged = true;
			}
		},

		onEditMapButtonPressed: function (oEvent) {
			var sPath = oEvent.getSource().getEventingParent().getBindingContextPath(),
				oModel = this.getView().getModel(),
				oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				row = oModelOrder.getProperty(sPath);
				
			this.mapEdit = 0;
			
			if (row.status === "old" || row.status === "edited") {
				oModel.setProperty("/mapEditable", false);
			} else {
				oModel.setProperty("/mapEditable", true);
			}
			
			if (row.Material && row.Material !== "") {
				oModel.setProperty("/auxTipoMap", 1);
				oModel.setProperty("/MaterialVisible", true);
				oModel.setProperty("/MAPVisible", false);
				oModel.setProperty("/EquipmentVisible", false);
				oModel.setProperty("/MAPunitEnabled", false);
			} else if (row.Equipamento && row.Equipamento !== "") {
				oModel.setProperty("/auxTipoMap", 2);
				oModel.setProperty("/EquipmentVisible", true);
				oModel.setProperty("/MAPVisible", false);
				oModel.setProperty("/MaterialVisible", false);
				oModel.setProperty("/MAPunitEnabled", true);
			} else {
				oModel.setProperty("/auxTipoMap", 0);
				oModel.setProperty("/MAPVisible", true);
				oModel.setProperty("/MaterialVisible", false);
				oModel.setProperty("/EquipmentVisible", false);
				oModel.setProperty("/MAPunitEnabled", false);
			}

			oModelValueHelp.setProperty("/map", Object.assign({}, row));
			oModelValueHelp.setProperty("/mapEdit", sPath);

			this.openDialog("map", "Edit");
		},

		////// Materiais / Materials | Componentes / Components

		onAddComponentsButtonPressed: function () {
			this.openDialog("component");
		},

		insertComponent: function (oEvent) {
			var oModel = this.getView().getModel(),
				jModelOrderMaintenanceCreated = this.getView().getModel("jModelOrderMaintenanceCreated"),
				operation = jModelOrderMaintenanceCreated.getProperty("/selectedOperacaoKey");

			if (operation && operation.replace(/\s+/g, '').length > 0) {
				oModel.setProperty("/componentBusy", true);
				oModel.setProperty("/operacaoInputOperacaoState", "None");
				//Salvar toda a ordem!
				this._submitChanges(true, false, true);
			} else {
				oModel.setProperty("/operacaoInputOperacaoState", "Error");
				MessageToast.show("Preencher a Operação!");
			}
		},
		
		navToVAEES: function () {
			var user = sap.ushell.Container.getService("UserInfo").getUser(),
				jModelOrderMaintenanceCreated = this.getView().getModel("jModelOrderMaintenanceCreated"),
				operation = jModelOrderMaintenanceCreated.getProperty("/selectedOperacaoKey"),
				codOrder = jModelOrderMaintenanceCreated.getProperty("/CodOrdem"),
				timestamp = new Date().getTime(),
				centro = jModelOrderMaintenanceCreated.getProperty("/Centro");

			var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
			var hash = (oCrossAppNavigator && oCrossAppNavigator.hrefForExternal({
				target: {
					semanticObject: "valescpcatalog",
					action: "Display"
				},
				params: {
					'/bs/plant1': centro,
					'/bs/Ordem_Manutencao': codOrder,
					// '/bs/Centro': "1058",
					'/bs/Usuario_Solicitante': user.getId(),
					// '/bs/Usuario_Solicitante': "c0638174",
					'/bs/Operacao': operation,
					'/bs/TIMESTAMP': timestamp,
					'/bs/semanticObject': "NoteList"
				}
			})) || "";

			hash = hash.replace(/%252F/g, "/");

			oCrossAppNavigator.toExternal({
				target: {
					shellHash: hash
				}
			});	
		},
		
		onEditComponenstButtonPress: function (oEvent) {
			var sPath = oEvent.getSource().getEventingParent().getBindingContextPath(),
				oModel = this.getView().getModel(),
				jModelOrderMaintenanceCreated = this.getView().getModel("jModelOrderMaintenanceCreated"),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				row = jModelOrderMaintenanceCreated.getProperty(sPath);

			oModelValueHelp.setProperty("/component", Object.assign({}, row));
			oModelValueHelp.setProperty("/componentEdit", sPath);
			
			if (row.CategItem === "L") {
				oModel.setProperty("/purchaseDataVisible", false);
			} else {
				oModel.setProperty("/purchaseDataVisible", true);
			}
			
			this.openDialog("component", "Edit");
		},
		
		editComponent: function (oEvent) {
			var oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				obj = Object.assign({}, oModelValueHelp.getData().component),
				sPath = oModelValueHelp.getProperty("/componentEdit");

			// if (this.validadeInputFieldsOperacao(oModelValueHelp)) {
				jModelOrder.setProperty(sPath, Object.assign({}, obj));

				this.clearDialogModel("component");
				this.closeDialog();
				
				this.hasChanged = true;
			// }
		},
		
		onChangeRelevCusto: function (oEvent) {
			var oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				obj = oModelValueHelp.getData().component,
				sPath = oModelValueHelp.getProperty("/componentEdit"),
				sValue = oEvent.getParameters().selectedItem.getText();
				
			obj.DescRelevanciaCusto = sValue;
		},
		
		onDeleteComponentsButtonPressed: function (oEvent) {
			var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				list = jModelOrder.getProperty("/OrdemManutencaoToOrdemComponente"),
				table = this.getView().byId("OrdemManutencaoToOrdemComponenteTable"),
				selectedSPath = table.getSelectedContextPaths(),
				row = {},
				index = -1,
				obj = "";

			if (selectedSPath.length > 0) {
				for (var i = selectedSPath.length - 1; i >= 0; i--) {
					obj = jModelOrder.getProperty(selectedSPath[i]);
					
					if (obj.status && obj.status === "old" || obj.status === "edited") {
						obj.status = "delete";
					} else {
						var regex = new RegExp("([0-9]+)");
	
						index = regex.exec(selectedSPath[i]);
	
						list.splice(index[0], 1);
					}
				}

				table.removeSelections();
				jModelOrder.refresh();
				
				this.hasChanged = true;
			}
		},

		onAttachmentButtonPress: function (oEvent) {
			var sPath = oEvent.getSource().getEventingParent().getBindingContextPath(),
				oModel = this.getView().getModel("jModelOrderMaintenanceCreated"),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				row = oModel.getProperty(sPath);

			oModelValueHelp.setProperty("/component", Object.assign({}, row));

			this.openDialog("attachment");

			if (row.CodMaterial) {
				this._getFilesByMaterial(row.CodMaterial);
			}
		},

		////// Fim Materiais / Materials

		////// ANEXOS

		_getFilesByMaterial: function (IdMaterial) {
			var oModelECC = this.getView().getModel("oModelCockpitOM");
			var sFilter = "( Idmaterial eq " + IdMaterial + " )";
			var oUploadCollectionComponent = this.getView().byId("UploadCollection");

			if (oUploadCollectionComponent === undefined) {
				return;
			}

			oUploadCollectionComponent.setBusy(true);

			//Buscando arquivos por fornecedor
			oModelECC.read("/AnexosSet", {
				urlParameters: {
					$filter: sFilter,
					$inlinecount: "allpages"
				},
				success: function (oData) {
					if (oData.results.length > 0) {
						var oObjectViewModel = this.getView().getModel("objectView");
						var oObjectViewModelData = oObjectViewModel.getData();
						oObjectViewModelData.Anexos = [];

						for (var i = 0; i < oData.results.length; i++) {
							var oFileItem = new Object();
							oFileItem.Idmaterial = oData.results[i].Idmaterial;
							oFileItem.Filename = oData.results[i].Filename;
							oFileItem.Filedata = oData.results[i].Filedata;
							oFileItem.Filemimetype = oData.results[i].Filemimetype;
							oFileItem.selected = false;

							oFileItem.url = oS4Model.sServiceUrl + "/AnexosSet(Idmaterial=" + oFileItem.Idmaterial + ",Filename='" + oFileItem.Filename +
								"')/$value";

							oObjectViewModelData.Anexos.push(oFileItem);
						}

						oObjectViewModel.setData(oObjectViewModelData);

						this.getView().byId("UploadCollection").setBusy(false);
					} else {
						this.getView().byId("UploadCollection").setBusy(false);
					}
				}.bind(this),
				error: function (oError) {
					// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow19"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				}
			});
		},

		onFileDeleted: function (oEvent) {
			var objectViewModel = this.getView().getModel("objectView");
			var objectViewModelData = objectViewModel.getData();
			var sNomeArquivo = oEvent.getParameter("documentId");
			var idMaterial = this.getView()
				.getModel()
				.getData().IdMaterial;
			var sPath = "/AnexosSet(Idmaterial=" + idMaterial + ",Filename='" + sNomeArquivo + "')";

			try {
				var oS4Model = this.getView().getModel("ModelS4Hana");
				oS4Model.remove(sPath);
				var index;
				for (var i = 0; i < objectViewModelData.Anexos.length; i++) {
					if (objectViewModelData.Anexos[i].Filename === sNomeArquivo) {
						index = i;
						break;
					}
				}

				if (index !== undefined) {
					objectViewModelData.Anexos.splice(index, 1);
				}

				objectViewModel.setData(objectViewModelData);

				MessageToast.show(
					// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
					this.getView().getModel("i18n").getResourceBundle().getText("msgToastShowArquivo") + sNomeArquivo + " " +
					this.getView().getModel("i18n").getResourceBundle().getText("msgToastShowRemovSucess"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
			} catch (err) {
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgToastError16"), 
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				{
					details: err
				});
			}
		},

		onFilenameLengthExceed: function (oControlEvent) {
			// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
			MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow20"));
			// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
		},

		onFileChange: function (oEvent) {
			var oS4Model = this.getView().getModel("ModelS4Hana");
			var oUploadCollection = oEvent.getSource();
			var sToken = oS4Model.getSecurityToken();

			oUploadCollection.setUploadUrl(oS4Model.sServiceUrl + "/AnexosSet");

			var oCustomerHeaderToken = new UploadCollectionParameter({
				name: "x-csrf-token",
				value: sToken
			});
			oUploadCollection.addHeaderParameter(oCustomerHeaderToken);
		},

		onFileSizeExceed: function (oControlEvent) {
			// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
			MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow21"));
			// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
		},

		onFileUploadComplete: function (oEvent) {
			// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
			MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShowUpFi"));
			// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
			this._getFilesByMaterial(this.getModel().getData().IdMaterial);
			this.getView().byId("UploadCollection").setBusy(false);
		},

		onFileBeforeUploadStarts: function (oEvent) {
			var oUpload = this.getView().byId("UploadCollection");
			oUpload.setBusy(true);

			var oMaterial = this.getView()
				.getModel()
				.getData();

			oEvent.getParameters().addHeaderParameter(
				new sap.m.UploadCollectionParameter({
					name: "Idmaterial",
					value: oMaterial.IdMaterial
				})
			);

			oEvent.getParameters().addHeaderParameter(
				new sap.m.UploadCollectionParameter({
					name: "Filename",
					value: oEvent.getParameter("fileName")
				})
			);

			var oCustomerHeaderSlug = new sap.m.UploadCollectionParameter({
				name: "slug",
				value: oEvent.getParameter("fileName")
			});

			oEvent.getParameters().addHeaderParameter(oCustomerHeaderSlug);
		},

		onFileUploadTerminated: function () {
			this.getView()
				.byId("UploadCollection")
				.setBusy(false);
		},

		///// FIM ANEXOS

		openDialog: function (fragmentName, editView) {
			var edit = editView !== undefined ? editView : "";
			this[fragmentName] = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments." + fragmentName + edit, this);
			this.getView().addDependent(this[fragmentName]);
			jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this[fragmentName]);

			this.currentValueHelp = fragmentName;

			if (edit === "") {
				this.clearDialogModel(fragmentName);
			}

			this[fragmentName].open();
		},

		closeDialog: function (oEvent) {
			var name = this.currentValueHelp;
			if (this[name]) {
				this[name].destroy();
			}
		},

		clearDialogModel: function (obj) {
			this.getView().getModel("oModelValueHelp").setProperty("/" + obj, {});
		},
		
		clearDialogModelOrdination: function () {
			var firstItem = sap.ui.getCore().byId("TipoOrdenacao").getItems()[0];
			
			this.getView().getModel("oModelValueHelp").setProperty("/ordination", {"TipoOrdenacao": firstItem.getKey()});
		},

		validateOperation: function (list, codOperation, codSubOperation) {
			// codSubOperation = "";
			return list.findIndex(function (item) {
				return item.Operacao + item.SubOperacao === codOperation + codSubOperation;
			});
		},

		validateOperationOnOrditaion: function (list, codOperation, codSubOperation) {
			// codSubOperation = "";
			return list.findIndex(function (item) {
				return item.Operacao + item.OperacaoPredecessora === codOperation + codSubOperation;
			});
		},

		changeFilterOrderType: function () {
			var tipoOrdem = this.getView().getModel("jModelOrderMaintenanceCreated").getProperty("/TipoOrdem"),
				comboBox = sap.ui.getCore().byId("TipoAtividade");

			comboBox.getBinding("items").filter([new Filter("TipoOrdem", FilterOperator.EQ, tipoOrdem)]);
		},

	handleSuggest: function(oEvent, centro, paramFilter1, paramFilter2 = "") {
		    var sValue = oEvent.getParameter("suggestValue");
		    var aFilters = [];
		    
		    if (sValue) {
				aFilters = new Filter({
					filters: [
						new Filter(paramFilter1, sap.ui.model.FilterOperator.Contains, sValue.toString())
					],
					and: false
				});
				
				if (paramFilter2 !== "") {
					aFilters.aFilters.push(new Filter(paramFilter2, FilterOperator.Contains, sValue.toString()));
				}
				
				if (centro) { // true or false
					var jModelOrderMaintenanceCreated = this.getView().getModel("jModelOrderMaintenanceCreated"),
						centro = jModelOrderMaintenanceCreated.getProperty("/Centro");
						
					aFilters = new Filter ({
						filters: [
							new Filter("Centro", FilterOperator.EQ, centro),
							aFilters
						],
						and: true,
					});
				}
				
		    	oEvent.getSource().getBinding("suggestionItems").filter(aFilters);
		    }
		},

		handleValueHelp: function (oEvent, nameValueHelp) {
			this._valueHelpDialog = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments_fillOrderDetail." +
				nameValueHelp, this);
			this.getView().addDependent(this._valueHelpDialog);

			this.currentInputValueHelp = oEvent.getSource().getId();
	//Início - Ricardo Ferreira - C0622403 - 05/01/2022 - Filtro para Centro de Trabalho na pop-up Centro emitente PTS.
			var arbplEmit = this.getView().getModel("jModelOrderMaintenanceCreated").getData().OrdemManutencaoToOrdemPTSControl[0].ARBPL_EMIT;
			var serviceLanguage = this.getLanguageServices();
			var oFilter = [];

			if (nameValueHelp === "PTSCentroTrabalhoValueHelp") {
				oFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));

				if (arbplEmit) {
					oFilter.push(new Filter("CentroTrb", FilterOperator.EQ,
						arbplEmit));
				} else {
					oFilter.push(new Filter("TipoCentroTrb", FilterOperator.EQ, '0016'));
				}
				this._valueHelpDialog.getBinding("items").filter(oFilter);
				this._valueHelpDialog.getBinding("items").refresh();
			}
			//Fim - Ricardo Ferreira - C0622403 - 05/01/2022 - Filtro para Centro de Trabalho na pop-up Centro emitente PTS.


			// open value help dialog filtered by the input value
			this._valueHelpDialog.open();
		},
		
		handleValueHelpCenterFilter: function (oEvent, nameValueHelp) {
			this._valueHelpDialog = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments_fillOrderDetail." +
				nameValueHelp, this);
			this.getView().addDependent(this._valueHelpDialog);

			this.currentInputValueHelp = oEvent.getSource().getId();
			
			var jModelOrderMaintenanceCreated = this.getView().getModel("jModelOrderMaintenanceCreated"),
				centro = jModelOrderMaintenanceCreated.getProperty("/Centro"),
				aFilters;

			aFilters = [new Filter("Centro", FilterOperator.EQ, centro)];
			
			this._valueHelpDialog.getBinding("items").filter(aFilters);

			// open value help dialog filtered by the input value
			this._valueHelpDialog.open();
		},

		handleValueHelpWorkCenter: function (oEvent, nameValueHelp) {
			this.currentInputValueHelp = oEvent.getSource().getId();
			
			Fragment.load({
				name: "NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments_fillOrderDetail." + nameValueHelp,
				controller: this
			}).then(function (oFragment) {
				var centroCentroTrabalho = this.getView().getModel("oModelValueHelp").getProperty("/" + this.currentValueHelp + "/Centro");

				this._oValueHelpDialog = oFragment;
				this.getView().addDependent(this._oValueHelpDialog);
				
				var serviceLanguage = this.getLanguageServices();
			
				// Create a filter for the binding
				var aFilters = new Filter ({
					filters: [
						new Filter("Language", FilterOperator.EQ, serviceLanguage),
						new Filter("Centro", FilterOperator.EQ, centroCentroTrabalho)
					],
					and: true,
				});
				
				this._oValueHelpDialog.getBinding("items").filter(aFilters);
					
				// Open ValueHelpDialog filtered by the input's value
				this._oValueHelpDialog.open();
			}.bind(this));
		},
		
		handleValueHelpReview: function (oEvent, nameValueHelp) {
			Fragment.load({
				name: "NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments_fillOrderDetail." + nameValueHelp,
				controller: this
			}).then(function (oFragment) {
				var centroPlanejamento = this.getView().getModel("jModelOrderMaintenanceCreated").getProperty("/Centro");

				this._oValueHelpDialog = oFragment;
				this.getView().addDependent(this._oValueHelpDialog);

				// Create a filter for the binding
				this._oValueHelpDialog.getBinding("items")
					.filter([new Filter("Centro", FilterOperator.EQ, centroPlanejamento)]);
				// Open ValueHelpDialog filtered by the input's value
				this._oValueHelpDialog.open();
			}.bind(this));
		},
		
		handleValueHelpReview: function (oEvent, nameValueHelp) {
			Fragment.load({
				name: "NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments_fillOrderDetail." + nameValueHelp,
				controller: this
			}).then(function (oFragment) {
				var centroPlanejamento = this.getView().getModel("jModelOrderMaintenanceCreated").getProperty("/Centro");

				this._oValueHelpDialog = oFragment;
				this.getView().addDependent(this._oValueHelpDialog);

				// Create a filter for the binding
				this._oValueHelpDialog.getBinding("items")
					.filter([new Filter("Centro", FilterOperator.EQ, centroPlanejamento)]);
				// Open ValueHelpDialog filtered by the input's value
				this._oValueHelpDialog.open();
			}.bind(this));
		},

		_handleValueHelpSearch: function (oEvent, paramFilter1, paramFilter2 = "") {
			var sValue = oEvent.getParameter("value"),
				aFilters = [];

			if (sValue && sValue !== "") {
				aFilters = new Filter({
					filters: [
						new Filter(paramFilter1, FilterOperator.Contains, sValue.toLowerCase()),
					],
					and: false,
				});
				
				if (paramFilter2 !== "") {
					aFilters.aFilters.push(
						new Filter(paramFilter2, FilterOperator.Contains, sValue.toLowerCase())
					)
				}
			}
			
			oEvent.getSource().getBinding("items").filter(aFilters);
		},
		
		_handleValueHelpSearchCenterFilter: function (oEvent, paramFilter1, paramFilter2 = "") {
			var sValue = oEvent.getParameter("value"),
				jModelOrderMaintenanceCreated = this.getView().getModel("jModelOrderMaintenanceCreated"),
				centro = jModelOrderMaintenanceCreated.getProperty("/Centro"),
				aFilters;
			
			aFilters = new Filter ({
				filters: [
					new Filter("Centro", FilterOperator.EQ, centro)
				],
				and: true,
			});
			
			if (sValue && sValue !== "") {
				var auxFilters = new Filter({
					filters: [
						new Filter(paramFilter1, FilterOperator.Contains, sValue.toLowerCase())
					],
					and: false,
				});
				
				if (paramFilter2 !== "") {
					auxFilters.aFilters.push(
						new Filter(paramFilter2, FilterOperator.Contains, sValue.toLowerCase())
					)
				}
				
				aFilters.aFilters.push(auxFilters);
			}

			oEvent.getSource().getBinding("items").filter(aFilters);
		},
		
		_handleValueHelpSearchWorkCenter: function (oEvent, paramFilter1, paramFilter2 = "") {
			var sValue = oEvent.getParameter("value"),
				oModel = this.getView().getModel("oModelValueHelp"),
				centroCentroTrabalho = oModel.getProperty("/operation/Centro") ? oModel.getProperty("/operation/Centro") : oModel.getProperty("/operationBulkAdjustment/Centro"),
				serviceLanguage = this.getLanguageServices(),
				aFilters = [];
				
			aFilters = new Filter ({
				filters: [
					new Filter("Language", FilterOperator.EQ, serviceLanguage),
					new Filter("Centro", FilterOperator.EQ, centroCentroTrabalho)
				],
				and: true,
			});
			
			if (sValue && sValue !== "") {
				var auxFilters = new Filter({
					filters: [
						new Filter(paramFilter1, FilterOperator.Contains, sValue.toLowerCase())
					],
					and: false,
				});
				
				if (paramFilter2 !== "") {
					auxFilters.aFilters.push(
						new Filter(paramFilter2, FilterOperator.Contains, sValue.toLowerCase())
					)
				}
				
				aFilters.aFilters.push(auxFilters);
			}

			oEvent.getSource().getBinding("items").filter(aFilters);
		},

		_handleValueHelpSearchResponsible: function (oEvent, paramFilter1, paramFilter2) {
			var sValue = oEvent.getParameter("value"),
				aFilters = [];
			
			if (sValue && sValue !== "") {
				aFilters = new Filter({
					filters: [
						new Filter(paramFilter1, FilterOperator.Contains, sValue),
						new Filter(paramFilter2, FilterOperator.Contains, sValue.toLowerCase())
					],
					and: false,
				});
			}
			
			oEvent.getSource().getBinding("items").filter(aFilters);
		},

		_handleValueHelpSearchReview: function (oEvent, paramFilter1, paramFilter2) {
			var sValue = oEvent.getParameter("value"),
				centroPlanejamento = this.getView().getModel("jModelOrderMaintenanceCreated").getProperty("/Centro"),
				aFilters = [new Filter("Centro", FilterOperator.EQ, centroPlanejamento)];
			
			if (sValue && sValue !== "") {
				aFilters.push(new Filter({
					filters: [
						new Filter(paramFilter1, FilterOperator.Contains, sValue.toLowerCase()),
						new Filter(paramFilter2, FilterOperator.Contains, sValue.toLowerCase())
					],
					and: false,
				}));
			}
			
			oEvent.getSource().getBinding("items").filter(aFilters);
		},
	//Início - Ricardo Ferreira - C0622403 - 05/01/2022 - Busca PTS considerando constante 0016 e o centro.
		_handleValueHelpSearchPTS: function (oEvent, paramFilter1, paramFilter2) {
			var sValue = oEvent.getParameter("value"),
				aFilters;
			var centroPlanejamento = this.getView().getModel("jModelOrderMaintenanceCreated").getProperty("/Centro");
			var serviceLanguage = this.getLanguageServices();

			aFilters = [new Filter({
				filters: [
					new Filter(paramFilter1, FilterOperator.Contains, sValue),
					new Filter(paramFilter2, FilterOperator.Contains, sValue)
				],
				and: false,
			})];
			aFilters.push(new Filter("TipoCentroTrb", FilterOperator.EQ, '0016'));
			aFilters.push(new Filter("Centro", FilterOperator.EQ, centroPlanejamento));
			aFilters.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));

			oEvent.getSource().getBinding("items").filter(aFilters);
		},
		//Fim - Ricardo Ferreira - C0622403 - 05/01/2022 - Busca PTS considerando constante 0016 e o centro.

		_handleValueHelpSelected: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem");
			if (oSelectedItem) {
				var oModel = this.getView().getModel("oModelValueHelp"),
					input = this.currentInputValueHelp,
					value = oSelectedItem.getTitle();

				oModel.setProperty("/" + this.currentValueHelp + "/" + input, value); // ->   setProperty("/fragment/inputX", value)

				if (input === "Operacao") {
					oModel.setProperty("/" + this.currentValueHelp + "/Descricao", oSelectedItem.getDescription());
				}
			}
			oEvent.getSource().getBinding("items").filter([]);
		},
		
		//Início - Ricardo Ferreira - C0622403 - 05/01/2022 - Input considerando item marcado na lista de Centro Emitente PTS.
		_handleValueHelpSelectedPTS: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem");
			if (oSelectedItem) {
				var oModel = this.getView().getModel("jModelOrderMaintenanceCreated"),
					input = this.currentInputValueHelp;

				oModel.setProperty("/OrdemManutencaoToOrdemPTSControl/0/ARBPL_EMIT", oSelectedItem.getTitle());
				this.getView().getModel().setProperty("/jModelOrderMaintenanceCreated>/OrdemManutencaoToOrdemPTSControl/0/ARBPL_EMIT",
					oSelectedItem.getDescription());
			}
		},
		//Fim - Ricardo Ferreira - C0622403 - 05/01/2022 - Input considerando item marcado na lista de Centro Emitente PTS.

		_handleValueHelpSelectedWorkCenter: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem");
			if (oSelectedItem) {
				var oModel = this.getView().getModel("oModelValueHelp"),
					input = this.currentInputValueHelp;

				oModel.setProperty("/" + this.currentValueHelp + "/" + input, oSelectedItem.getTitle()); // ->   setProperty("/fragment/inputX", value)

				oModel.setProperty("/" + this.currentValueHelp + "/CentroTrabalho", "");
			}
			oEvent.getSource().getBinding("items").filter([]);
		},

		_handleValueHelpSelectedResponsible: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem");
			if (oSelectedItem) {
				var oModel = this.getView().getModel("jModelOrderMaintenanceCreated");
				
				oModel.setProperty("/CodResponsavel", oSelectedItem.getTitle());
				oModel.setProperty("/Responsavel", oSelectedItem.getDescription());
				
				this.hasChanged = true;
			}
		},

		_handleValueHelpSelectedReview: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem");
			if (oSelectedItem) {
				var oModel = this.getView().getModel("jModelOrderMaintenanceCreated");

				oModel.setProperty("/Revisao", oSelectedItem.getTitle());
				oModel.setProperty("/DescRevisao", oSelectedItem.getDescription());
				
				this.hasChanged = true;
			}
		},

		_handleValueHelpSelectedUnity: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem");
			if (oSelectedItem) {
				var oModel = this.getView().getModel("oModelValueHelp");

				oModel.setProperty("/" + this.currentValueHelp + "/Unidade", oSelectedItem.getTitle());
				// oModel.setProperty("/" + this.currentValueHelp + "/UnidadeDesc", oSelectedItem.getDescription());
				// this.getView().getModel().setProperty("/Unidade", oSelectedItem.getTitle());
			}
		},

		_handleValueHelpSelectedOrdination: function (oEvent) {
			this._handleValueHelpSelected(oEvent);
			this.populateOperationDescriptionOrdination();
		},
		
		_handleValueHelpSelectedUnloadingPoint: function (oEvent) {
			var selectedItem = oEvent.getSource().getSelectedItem();
			var oModel = this.getView().getModel();
			var jModelOrderMaintenanceCreated = this.getView().getModel("jModelOrderMaintenanceCreated");
			
			if (!this.isUnloadingPointInput) {
				var list = jModelOrderMaintenanceCreated.getProperty("/OrdemManutencaoToOrdemComponente");       
				var counter = oModel.getProperty("/VAEESmaterialListCounter");       
				var oBundle = this.getView().getModel("i18n").getResourceBundle();
				
				list = list.filter(function (item) {
					if (item.id) {
						return item;
					}
				});
				
				list[counter].PontoDescarga = selectedItem.getTitle();
				
				oEvent.getSource().removeSelections();
					
				counter += 1;
				
				if (counter < list.length) {
					MessageToast.show(oBundle.getText("msgToastShow30"));
					
					if (list[0].Material && list[0].Material !== "") {
						this.UnloadingPoint.setSubHeader(new sap.m.Bar({
							contentMiddle : [
								new sap.m.Label({
									text : oBundle.getText("titleMaterial") + " (" + list[counter].Descricao + ")"
								})
							]
						}));
						
					} else {
						this.UnloadingPoint.setSubHeader(new sap.m.Bar({
							contentMiddle : [
								new sap.m.Label({
									text : oBundle.getText("titlePartNumber") + " (" + list[counter].NumParceiro + ")"
								})
							]
						}));
					}
					
					oModel.setProperty("/VAEESmaterialListCounter", counter);
				} else {
					this.hasChanged = true;
					this.UnloadingPoint.close();
					this.UnloadingPoint.destroy(true);
					jModelOrderMaintenanceCreated.refresh(true);
				}
			} else {
				var oModel = this.getView().getModel("oModelValueHelp");
				oModel.setProperty("/component/PontoDescarga", selectedItem.getTitle());
				this.UnloadingPoint.close();
				this.UnloadingPoint.destroy(true);
			}
		},
		
		_onUnloadingPointSearch: function (oEvent) {
			var sValue = oEvent.getSource().getValue(),
				jModelOrderMaintenanceCreated = this.getView().getModel("jModelOrderMaintenanceCreated"),
				aFilters;

			aFilters = new Filter({
				filters: [
					new Filter("PontoDescarga", FilterOperator.Contains, sValue)
				],
				and: true,
			});

			sap.ui.getCore().byId("UnloadingPointList").getBinding("items").filter(aFilters, true);
		},
		
		_onUnloadingPointClose: function () {
			var oModel = this.getView().getModel();
			var jModelOrderMaintenanceCreated = this.getView().getModel("jModelOrderMaintenanceCreated");
			var list = jModelOrderMaintenanceCreated.getProperty("/OrdemManutencaoToOrdemComponente");       
			var counter = oModel.getProperty("/VAEESmaterialListCounter");       
			var oBundle = this.getView().getModel("i18n").getResourceBundle();
			
			list = list.filter(function (item) {
				if (item.id) {
					return item;
				}
			});
			
			if (counter < list.length) {
				if (list[0].Material && list[0].Material !== "") {
					this.UnloadingPoint.setSubHeader(new sap.m.Bar({
						contentMiddle : [
							new sap.m.Label({
								text : oBundle.getText("titleMaterial") + " (" + list[counter].Descricao + ")"
							})
						]
					}));
					
				} else {
					this.UnloadingPoint.setSubHeader(new sap.m.Bar({
						contentMiddle : [
							new sap.m.Label({
								text : oBundle.getText("titlePartNumber") + " (" + list[counter].NumParceiro + ")"
							})
						]
					}));
				}
				
				counter += 1;
				
				if (counter === list.length) {
					this.UnloadingPoint.close();
					this.UnloadingPoint.destroy(true);
					jModelOrderMaintenanceCreated.refresh(true);
				} else {
					oModel.setProperty("/VAEESmaterialListCounter", counter);
				}
			} else {
				this.UnloadingPoint.close();
				this.UnloadingPoint.destroy(true);
			}
		},

		// liveChangeResponsavel: function (oEvent) {
		// 	var value = oEvent.getParameters().newValue,
		// 		input = this.getView().byId("CodResponsavel");

		// 	var aFilter = [new Filter("Nome", FilterOperator.Contains, value)];

		// 	var itemTemplate = new sap.ui.core.Item(); //  creating a ListItem object                  
		// 	itemTemplate.bindProperty("key", "oModelCockpitOM>CodResponsavel");
		// 	itemTemplate.bindProperty("text", "oModelCockpitOM>Nome");

		// 	input.bindAggregation("suggestionItems", {
		// 		path: "oModelCockpitOM>/FiltroResponsavelSet",
		// 		filters: aFilter,
		// 		template: itemTemplate,
		// 		templateShareable: true
		// 	});
		// },

		liveChangeRevisao: function (oEvent) {
			var value = oEvent.getParameters().newValue,
				input = this.getView().byId("Revisao");

			var aFilter = [new Filter("DescRevisao", FilterOperator.Contains, value)];

			var itemTemplate = new sap.ui.core.Item(); //  creating a ListItem object                  
			itemTemplate.bindProperty("key", "oModelCockpitOM>Revisao");
			itemTemplate.bindProperty("text", "oModelCockpitOM>DescRevisao");

			input.bindAggregation("suggestionItems", {
				path: "oModelCockpitOM>/FiltroRevisaoSet",
				filters: aFilter,
				template: itemTemplate,
				templateShareable: true
			});
		},

		onChangeTipoMAP: function (oEvent) {
			var option = oEvent.getParameters().selectedIndex,
				oModel = this.getView().getModel(),
				oModelValueHelp = this.getView().getModel("oModelValueHelp");

			switch (option) {
			case 0: // Meio Auxiliar de Produção
				oModelValueHelp.setProperty("/map/Material", "");
				oModelValueHelp.setProperty("/map/Equipamento", "");
				oModelValueHelp.setProperty("/map/Centro", "");
				oModelValueHelp.setProperty("/map/Unidade", "");

				oModel.setProperty("/MAPVisible", true);
				oModel.setProperty("/MaterialVisible", false);
				oModel.setProperty("/EquipmentVisible", false);
				oModel.setProperty("/MAPunitEnabled", false);
				break;
			case 1: // Material
				oModelValueHelp.setProperty("/map/MeioAuxiliar", "");
				oModelValueHelp.setProperty("/map/Equipamento", "");
				oModelValueHelp.setProperty("/map/Unidade", "");

				oModel.setProperty("/MaterialVisible", true);
				oModel.setProperty("/MAPVisible", false);
				oModel.setProperty("/EquipmentVisible", false);
				oModel.setProperty("/MAPunitEnabled", false);
				break;
			case 2: // Equipamento
				oModelValueHelp.setProperty("/map/MeioAuxiliar", "");
				oModelValueHelp.setProperty("/map/Material", "");
				oModelValueHelp.setProperty("/map/Centro", "");
				oModelValueHelp.setProperty("/map/Unidade", "");

				oModel.setProperty("/EquipmentVisible", true);
				oModel.setProperty("/MAPVisible", false);
				oModel.setProperty("/MaterialVisible", false);
				oModel.setProperty("/MAPunitEnabled", true);
				break;
			}
		},

		// onChangeTipoMAPOnEdit: function (oEvent) {
		// 	var option = oEvent.getParameters().selectedIndex,
		// 		oModel = this.getView().getModel(),
		// 		oModelValueHelp = this.getView().getModel("oModelValueHelp");

		// 	switch (option) {
		// 	case 0:
		// 		if (this.mapEdit === 1) {
		// 			oModelValueHelp.setProperty("/map/Material", "");
		// 			oModelValueHelp.setProperty("/map/Equipamento", "");
		// 		}
		// 		oModel.setProperty("/MAPVisible", true);
		// 		oModel.setProperty("/MaterialVisible", false);
		// 		oModel.setProperty("/EquipmentVisible", false);
		// 		break;
		// 	case 1:
		// 		if (this.mapEdit === 1) {
		// 			oModelValueHelp.setProperty("/map/MeioAuxiliar", "");
		// 			oModelValueHelp.setProperty("/map/Equipamento", "");
		// 		}
		// 		oModel.setProperty("/MaterialVisible", true);
		// 		oModel.setProperty("/MAPVisible", false);
		// 		oModel.setProperty("/EquipmentVisible", false);
		// 		break;
		// 	case 2:
		// 		if (this.mapEdit === 1) {
		// 			oModelValueHelp.setProperty("/map/MeioAuxiliar", "");
		// 			oModelValueHelp.setProperty("/map/Material", "");
		// 		}
		// 		oModel.setProperty("/EquipmentVisible", true);
		// 		oModel.setProperty("/MAPVisible", false);
		// 		oModel.setProperty("/MaterialVisible", false);
		// 		break;
		// 	}

		// 	this.mapEdit = 1;
		// },

		onChangeOperacaoMap: function (oEvent) {
			var index = oEvent.getSource()._getSelectedItemText().indexOf(" - ") + 3, // 0010 - ABCD
				length = oEvent.getSource()._getSelectedItemText().length,
				descricao = oEvent.getSource()._getSelectedItemText().substring(index, length);

			var oModel = this.getView().getModel("oModelValueHelp");

			oModel.setProperty("/map/Descricao", descricao);
		},

		populateDescription: function (oEvent) {
			var text = oEvent.getParameters().selectedItem.getAdditionalText() ? oEvent.getParameters().selectedItem.getAdditionalText() : "";

			var oModel = this.getView().getModel("oModelValueHelp");

			oModel.setProperty("/" + this.currentValueHelp + "/Descricao", text); // ->   setProperty("/fragment/Descricao", value)
		},

		populateOperationDescriptionOrdination: function (oEvent) {
			var oModelECC = this._getModelECC(),
				oModel = this.getView().getModel("oModelValueHelp"),
				operation = oModel.getProperty("/ordination/OperacaoPredecessora"),
				order = oModel.getProperty("/ordination/OrdemPredecessora"),
				filter = [];

			if (order && order.length > 0) {
				filter.push(new Filter("Operacao", FilterOperator.EQ, operation));
				filter.push(new Filter("Ordem", FilterOperator.EQ, order));

				oModelECC.read("/FiltroOperacaoSet", { // PEDIR NATAEL PRA IMPLEMENTAR O GET ENTITY ENTIDADE('123')
					method: "GET",
					urlParameters: {
						"$top": "1",
						"$skip": "0"
					},
					filters: filter,
					success: function (odata, response) {
						oModel.setProperty("/" + this.currentValueHelp + "/Descricao", odata.Descricao); // ->   setProperty("/fragment/Descricao", value)
					}.bind(this),
					error: function (response) {
						oModel.setProperty("/" + this.currentValueHelp + "/Descricao", ""); // ->   setProperty("/fragment/Descricao", value)
					}.bind(this)
				});
			}
		},
		
		wizardReset: function () {
			var oFirstStep = this._wizard.getSteps()[0];
			this._wizard.discardProgress(oFirstStep);
			// scroll to top
			this._wizard.goToStep(oFirstStep);
		},
		
		wizardLastStep: function () {
			var fnAfterNavigate = function () {
				this._wizard.goToStep(this._wizard.getSteps()[2]);
				this._wizard.setCurrentStep(this._wizard.getSteps()[2]);
				this._oNavContainer.detachAfterNavigate(fnAfterNavigate);
			}.bind(this);
			
			this._oNavContainer.attachAfterNavigate(fnAfterNavigate);
			this.backToWizardContent();
		},

		wizardCompletedHandler: function () {
			this._oNavContainer.to(this._oWizardReviewPage);
		},

		handlePreviewCancel: function () {
			this._handleMessageBoxCancel(
				// Início - Gabriel Aquino (C0621885) - 30/12/2020 - Adequação de texto i18n.
				this.getView().getModel("i18n").getResourceBundle().getText("msgBoxCancel"), "warning");
				// Fim - Gabriel Aquino (C0621885) - 30/12/2020 - Adequação de texto i18n.
		},

		_handleMessageBoxCancel: function (sMessage, sMessageBoxType) {
			MessageBox[sMessageBoxType](sMessage, {
				actions: [MessageBox.Action.YES, MessageBox.Action.NO],
				onClose: function (oAction) {
					if (oAction === MessageBox.Action.YES) {
						this._navBackToStep(0);
					}
				}.bind(this)
			});
		},

		_navBackToStep: function (step) {
			var fnAfterNavigate = function () {
				this._wizard.goToStep(this._wizard.getSteps()[step]);
				this._oNavContainer.detachAfterNavigate(fnAfterNavigate);
			}.bind(this);

			this._oNavContainer.attachAfterNavigate(fnAfterNavigate);
			this.backToWizardContent();
		},

		backToWizardContent: function () {
			this._oNavContainer.backToPage(this._oWizardContentPage.getId());
		},

		handleWizardStepSubmit: function (oEvent) {
		this._wizard.setShowNextButton(false);

			this.countSteps += 1;
			
			if (this.countSteps >= 2) {
				// this.getView().getModel().setProperty("/showFooterFillOrderDetail", true);
				this.getView().byId("idReviewButton").setVisible(true);
			}
			
			if (this.hasChanged) { // Se houver alguma alteração na model da ordem, será salvo, caso contrário passará direto
				this.hasChanged = false;
				this._submitChanges(true);
			} else {
				this._wizard.setShowNextButton(true);
			}
		},
		
		wizardSaveButtonHandler: function () {
			this.hasChanged = false;
			this._submitChanges(true);
		},
		
		wizardNavBackButtonHandler: function () {
				
		},

		validateMAPWithoutItem: function (oModelOrderDetail) {
			return oModelOrderDetail.getProperty("/OrdemManutencaoToOrdemMap").filter(function (map) {
				if (!map.Item || map.Item === "") {
					return true;
				}
			});
		},

		handleWizardSubmit: function () {
			this._handleMessageBoxSubmit(
				// Início - Gabriel Aquino (C0621885) - 30/12/2020 - Adequação de texto i18n.
				this.getView().getModel("i18n").getResourceBundle().getText("msgBoxSubmit"), "information");
				// Fim - Gabriel Aquino (C0621885) - 30/12/2020 - Adequação de texto i18n.
		},

		_handleMessageBoxSubmit: function (sMessage, sMessageBoxType) {
			MessageBox[sMessageBoxType](sMessage, {
				actions: [MessageBox.Action.YES, MessageBox.Action.NO],
				onClose: function (oAction) {
					if (oAction === MessageBox.Action.YES) {
						this.getView().setBusy(true);
						this._submitChanges();
					}
				}.bind(this)
			});
		},

		_submitChanges: function (wizardStepSubmit, submitCloningLongText = undefined, navToVaees = undefined) {
			this.getView().setBusy(true);
			
			var	oModelOrderCreated = this.getView().getModel("jModelOrderMaintenanceCreated"),
				oOrder = oModelOrderCreated.getData(),
				oAuxOrder = this.buildOrderObject(oOrder),
				oModelECC = this.getView().getModel("oModelCockpitOM");
				oModelECC.create("/OrdemManutencaoSet", oAuxOrder, {
					success: function (oData, response) {
						this._saveLongTexts(oOrder.OrdemManutencaoToOrdemOperacao, oOrder.CodOrdem)
						.then(function (result1) {
							return this._deleteOperation(oOrder.OrdemManutencaoToOrdemOperacao, oOrder.CodOrdem);
						}.bind(this))
						.then(function (result2) {
							return this._deleteOrdination(oOrder.OrdemManutencaoToOrdemOrdenacao, oOrder.CodOrdem);
						}.bind(this))
						.then(function (result3) {
							return this._deleteMAP(oOrder.OrdemManutencaoToOrdemMap, oOrder.CodOrdem);
						}.bind(this))
						.then(function (result4) {
							return this._deleteComponent(oOrder.OrdemManutencaoToOrdemComponente, oOrder.CodOrdem);
						}.bind(this))
						.then(function (result5) {
							return this._updateLists(oOrder);
						}.bind(this))
						.then(function (result6) {
							if (submitCloningLongText) { // Se o usuário durante a criação da ordem clonou uma ordem ou uma lista de tarefas, entrará neste if para clonar os textos longos das operações clonadas.
								MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow23"));
								
								this._copyLongTexts(oOrder.CodOrdem);
							} else if (!wizardStepSubmit) { // Ordem gravada na revisão dos dados da Ordem.
								this.setOrderFlow("X", "X"); // Salva em uma tabela Z qual operação o usuário usou para chegar até aqui. Exemplo: Sugestão do Machine Learning, seleção de lista de Grupo de Tarefas e etc.
								
								var oNextUIState;
								var note = this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CodNota");
								
								this._navBackToStep(0); // Fecha a tela de review
								
								this.getOwnerComponent().getHelper().then(function (oHelper) {
									oNextUIState = oHelper.getNextUIState(3);
									this.oRouter.navTo("RouteOrderDetailDetailView", {
										layout: oNextUIState.layout,
										orderMaintenance: oOrder.CodOrdem,
										noteMaintenance: note
									});
								}.bind(this));
								
								// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
								MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow22"));
								// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
							} else { // Ordem salva automaticamente
								// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
								MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow23"));
								// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
								
								if (navToVaees) {
									this.getView().getModel().setProperty("/componentBusy", false);
									this.navToVAEES();
								}
							}
							
							if (result6 && result6.OrdemManutencaoToOrdemMap && result6.OrdemManutencaoToOrdemMap.results && result6.OrdemManutencaoToOrdemMap.results.length > 0) {
								oModelOrderCreated.setProperty("/OrdemManutencaoToOrdemMap", result6.OrdemManutencaoToOrdemMap.results);
							} else {
								oModelOrderCreated.setProperty("/OrdemManutencaoToOrdemMap", []);
							}
							
							if (result6 && result6.OrdemManutencaoToOrdemComponente && result6.OrdemManutencaoToOrdemComponente.results && result6.OrdemManutencaoToOrdemComponente.results.length > 0) {
								oModelOrderCreated.setProperty("/OrdemManutencaoToOrdemComponente", result6.OrdemManutencaoToOrdemComponente.results);
							} else {
								oModelOrderCreated.setProperty("/OrdemManutencaoToOrdemComponente", []);
							}
							
							this._updateListInfo(oOrder, oOrder.CodOrdem); // Coloca o status de "old" em todos os itens das listas que foram gravados no backend. Pois caso o usuário queira apagar um operação que ele acabou de inserir e gravou no back-end, ela será enviada no serviço de deletar.
							
							this.getView().byId("OrdemManutencaoToOrdemMapTable").setBusy(false);
							
							if (this.countSteps === 0) {
								this.auxSaveComplete = true; // Auxiliar que representa quando a requisição da ordem esta completa, para não liberar o botão da próxima etapa antes da hora ao selecionar uma Condição de instalação
								
								var orderModel = this.getView().getModel("jModelOrderMaintenanceCreated");
								
								if (orderModel.getProperty("/CondicaoInstalacao") && orderModel.getProperty("/CondicaoInstalacao").length > 0) {
									this._wizard.setShowNextButton(true);
								} else {
									this._wizard.setShowNextButton(false);
									
									var oModel = this.getView().getModel();
									oModel.setProperty("/CondicaoInstalacaoState", "Error");
									oModel.setProperty("/CondicaoInstalacaoStateText", 
									// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
									this.getView().getModel("i18n").getResourceBundle().getText("campoObrig"));
									// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
								}
							} else {
								this._wizard.setShowNextButton(true);
								
								var oModel = this.getView().getModel();
								oModel.setProperty("/CondicaoInstalacaoState", "None");
								oModel.setProperty("/CondicaoInstalacaoStateText", "");
							}
							
							oModelOrderCreated.refresh(true);
							this.getView().setBusy(false);
						}.bind(this))
						.catch(function (error) {
							this.getView().setBusy(false);
							MessageBox.error(error); 
						}.bind(this));
					}.bind(this),
					error: function (response) {
						if (response && response.responseText && response.responseText.indexOf("<") < 0 && response.responseText.indexOf(">") < 0) {
							var objResponse = JSON.parse(response.responseText);
		
							if (!wizardStepSubmit && objResponse.error.message.values) {
								MessageBox.error(objResponse.error.message.value);
							} else if (objResponse.error.message.value){
								// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
								MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxError16") + objResponse.error.message.value);
								// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
							} else {
								// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
								MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxError16")); 
								// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
							}
						} else {
							// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
							MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxError16")); 
							// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						}
						
						if (navToVaees) {
							this.getView().getModel().setProperty("/componentBusy", false);
						}
						
						if (this.countSteps === 0) {
							this.auxSaveComplete = true; // Auxiliar que representa quando a requisição da ordem esta completa, para não liberar o botão da próxima etapa antes da hora ao selecionar uma Condição de instalação
							var orderModel = this.getView().getModel("jModelOrderMaintenanceCreated");
							
							if (orderModel.getProperty("/CondicaoInstalacao") && orderModel.getProperty("/CondicaoInstalacao").length > 0) {
								this._wizard.setShowNextButton(true);
							} else {
								var oModel = this.getView().getModel();
								
								oModel.setProperty("/CondicaoInstalacaoState", "Error");
								oModel.setProperty("/CondicaoInstalacaoStateText", 
								// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
								this.getView().getModel("i18n").getResourceBundle().getText("campoObrig"));
								// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
								
								// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
								MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow24"));
								// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
								
								this._wizard.setShowNextButton(false);
							}
						} else {
							this._wizard.setShowNextButton(true);
							
							var oModel = this.getView().getModel();
							oModel.setProperty("/CondicaoInstalacaoState", "None");
							oModel.setProperty("/CondicaoInstalacaoStateText", "");
						}
	
						this.getView().setBusy(false);
					}.bind(this)
				});
			
		},
		
		buildOrderObject: function (oOrder) {
			var oModelNoteMaintenanceOfCreating = this.getView().getModel("jModelNoteMaintenanceOfCreating"),
				oModelOrderCreated = this.getView().getModel("jModelOrderMaintenanceCreated"),
				oModelOrderDetailCheckList = this.getView().getModel("jModelOrderMaintenanceDetailCheckList");

			// var oOrder = Object.assign({}, oOrder),
			var oOrder = JSON.parse(JSON.stringify(oOrder)),
				oNote = oModelNoteMaintenanceOfCreating.getData();
				
			oOrder.DataInicioBase = this.formatter.inputDateFormatterToSubmit(oNote.DataInicioDesejado); // Transforma a data no padrão do ECC
			oOrder.DataConclusaoBase = this.formatter.inputDateFormatterToSubmit(oNote.DataConclusaoDesejado); // Transforma a data no padrão do ECC
			oOrder.DataNota = this.formatter.inputDateFormatterToSubmit(oNote.DataNota); // Transforma a data no padrão do ECC
			oOrder.DataConclusaoNota = this.formatter.inputDateFormatterToSubmit(oNote.DataConclusaoNota); // Transforma a data no padrão do ECC
			oOrder.OrdemManutencaoToOrdemOperacao = oOrder.OrdemManutencaoToOrdemOperacao && oOrder.OrdemManutencaoToOrdemOperacao.length > 0 ?	this.convertData(oOrder.OrdemManutencaoToOrdemOperacao, oOrder.CodOrdem) : []; // Se a lista estiver vazia, envio apenas um objeto vazio na lista.
			oOrder.OrdemManutencaoToOrdemMap = oOrder.OrdemManutencaoToOrdemMap && oOrder.OrdemManutencaoToOrdemMap.length > 0 ? oOrder.OrdemManutencaoToOrdemMap : []; // Se a lista estiver vazia, envio apenas um objeto vazio na lista.
			oOrder.OrdemManutencaoToOrdemComponente = oOrder.OrdemManutencaoToOrdemComponente && oOrder.OrdemManutencaoToOrdemComponente.length > 0 ? oOrder.OrdemManutencaoToOrdemComponente : []; // Se a lista estiver vazia, envio apenas um objeto vazio na lista.
			oOrder.OrdemManutencaoToOrdemOrdenacao = oOrder.OrdemManutencaoToOrdemOrdenacao && oOrder.OrdemManutencaoToOrdemOrdenacao.length > 0 ? this.changeCodOrdem(oOrder.OrdemManutencaoToOrdemOrdenacao, oOrder.CodOrdem) : []; // Se a lista estiver vazia, envio apenas um objeto vazio na lista.

			if (!oOrder.CodResponsavel || oOrder.CodResponsavel === "" || parseInt(oOrder.CodResponsavel) === 0) {
				delete oOrder.CodResponsavel;
			}

			delete oOrder.StatusSistema; // Remove do objeto o Status de Sistema, pois a entidade não esta preparada para receber um string maior que 5 letras e não irá 
			delete oOrder.StatusUsuario;
			delete oOrder.DescRevisao;
			delete oOrder.selectedOperacaoKey;

			// var checkList = oModelOrderDetailCheckList.getData();

			// if (!(Object.keys(checkList).length === 0 && checkList.constructor === Object)) {
			// 	var checklist = this._structureCleanerCheckList(checkList);
			// 	checklist.CodOrdem = oOrder.CodOrdem;
			// 	oOrder.OrdemManutencaoToOrdemChecklist = checklist;
			// } else {
				oOrder.OrdemManutencaoToOrdemChecklist = {
					"CodOrdem": oOrder.CodOrdem
				};
			// }
			
			if (oOrder.OrdemManutencaoToOrdemOperacao.length === 0) {
				delete oOrder.OrdemManutencaoToOrdemOperacao;
			} else {
				oOrder.OrdemManutencaoToOrdemOperacao = oOrder.OrdemManutencaoToOrdemOperacao.filter(function (item) {
					return item.status !== "delete";
				});
				
				oOrder.OrdemManutencaoToOrdemOperacao = oOrder.OrdemManutencaoToOrdemOperacao.map(function (item) {
					item.Descricao = item.Descricao
					delete item.status;
					delete item.DescricaoLonga;
					return item;
				});               
			}
			
			if (oOrder.OrdemManutencaoToOrdemMap.length === 0) {
				delete oOrder.OrdemManutencaoToOrdemMap;
			} else {
				oOrder.OrdemManutencaoToOrdemMap = oOrder.OrdemManutencaoToOrdemMap.filter(function (item) {
					return item.status !== "delete" && item.status !== "deleteByOperation";
				});
				
				oOrder.OrdemManutencaoToOrdemMap = oOrder.OrdemManutencaoToOrdemMap.map(function (item) {
					delete item.status;
					return item;
				});     
			}
			
			if (oOrder.OrdemManutencaoToOrdemComponente.length === 0) {
				delete oOrder.OrdemManutencaoToOrdemComponente;
			} else {
				oOrder.OrdemManutencaoToOrdemComponente = oOrder.OrdemManutencaoToOrdemComponente.filter(function (item) {
					return item.status !== "delete" && item.status !== "deleteByOperation";
				});
				
				oOrder.OrdemManutencaoToOrdemComponente = oOrder.OrdemManutencaoToOrdemComponente.map(function (item) {
					delete item.status;
					// delete item.DescRelevanciaReserva;
					// delete item.DescRelevanciaCusto;
					delete item.DtNecessidade;
					delete item.id;
					item.PrazoEntrega = item.PrazoEntrega ? item.PrazoEntrega.toString() : "";
					item.DataNecessidade = this.formatter.inputDateFormatterToSubmit(item.DataNecessidade);
					item.QtdNecessaria = this.formatter.inputQuantityFormatterToSubmit(item.QtdNecessaria);
					
					return item;
				}.bind(this));   
			}
			if (oOrder.OrdemManutencaoToOrdemOrdenacao.length === 0) {
				delete oOrder.OrdemManutencaoToOrdemOrdenacao;
			} else {
				oOrder.OrdemManutencaoToOrdemOrdenacao = oOrder.OrdemManutencaoToOrdemOrdenacao.filter(function (item) {
					return item.status !== "delete" && item.status !== "deleteByOperation";
				});
				
				oOrder.OrdemManutencaoToOrdemOrdenacao = oOrder.OrdemManutencaoToOrdemOrdenacao.map(function (item) {
					delete item.status;
					return item;
				});     
			}
			
				//Inicio - Ricardo Ferreira (C0622403) - 05/01/2022 - Atualização do pts
			oOrder.OrdemManutencaoToOrdemPTS = oOrder.OrdemManutencaoToOrdemPTS && oOrder.OrdemManutencaoToOrdemPTS.length >
				0 ? oOrder.OrdemManutencaoToOrdemPTS : []; // Se a lista estiver vazia, envio apenas um objeto vazio na lista.
			oOrder.OrdemManutencaoToOrdemPTSControl = oOrder.OrdemManutencaoToOrdemPTSControl && oOrder.OrdemManutencaoToOrdemPTSControl.length >
				0 ? oOrder.OrdemManutencaoToOrdemPTSControl : []; // Se a lista estiver vazia, envio apenas um objeto vazio na lista.

			oOrder.OrdemManutencaoToOrdemPtsART = oOrder.OrdemManutencaoToOrdemPtsART && oOrder.OrdemManutencaoToOrdemPtsART.length >
				0 ? oOrder.OrdemManutencaoToOrdemPtsART : []; // Se a lista estiver vazia, envio apenas um objeto vazio na lista.
			oOrder.OrdemManutencaoToOrdemPtsPRO = oOrder.OrdemManutencaoToOrdemPtsPRO && oOrder.OrdemManutencaoToOrdemPtsPRO.length >
				0 ? oOrder.OrdemManutencaoToOrdemPtsPRO : []; // Se a lista estiver vazia, envio apenas um objeto vazio na lista.

			oOrder.OrdemManutencaoToOrdemPTSOperacao = oOrder.OrdemManutencaoToOrdemPTSOperacao && oOrder.OrdemManutencaoToOrdemPTSOperacao.length >
				0 ? oOrder.OrdemManutencaoToOrdemPTSOperacao : []; // Se a lista estiver vazia, envio apenas um objeto vazio na lista.
			delete oOrder.OrdemManutencaoToOrdemOperacaoPts;
			delete oOrder.selectedItems;
			delete oOrder.OrdemManutencaoToOrdemPtsPROTemp;
			delete oOrder.OrdemManutencaoToOrdemPtsARTTemp;
			if (oOrder.OrdemManutencaoToOrdemPTS.length === 0) {
				delete oOrder.OrdemManutencaoToOrdemPTS;
			}
			if (oOrder.OrdemManutencaoToOrdemPTSControl.length === 0) {
				delete oOrder.OrdemManutencaoToOrdemPTSControl;
			}
			if (oOrder.OrdemManutencaoToOrdemPTSOperacao.length === 0) {
				delete oOrder.OrdemManutencaoToOrdemPTSOperacao;
			}
			//Fim - Ricardo Ferreira (C0622403) - 05/01/2022 - Atualização do pts
			
			return oOrder;
		},
		
		_copyLongTexts: function (To_Ordem) {
			var oModelECC = this.getView().getModel("oModelCockpitOM");
			var oModel = this.getView().getModel();
			var oCopyLongText = oModel.getProperty("/oCopyLongTexts");
			
			var sObjectPath = "/CopyLongTextsSet(To_Ordem='" + To_Ordem + "',From_Ordem='" + oCopyLongText.From_Ordem  + "',From_TipoRoteiro='" + oCopyLongText.From_TipoRoteiro + "',From_ListaTarefas='" + oCopyLongText.From_ListaTarefas + "',From_NoListaTarefas='" + oCopyLongText.From_NoListaTarefas + "')";
			
			oModelECC.read(sObjectPath, {
				method: "GET",
				error: function (response) {
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow29"));
				}.bind(this)
			});
		},
		
		_saveLongTexts: function (OrdemManutencaoToOrdemOperacao, codOrdem) {
			return new Promise(function (res,rej) {
				if (OrdemManutencaoToOrdemOperacao.length > 0) {
					var oModelECC = this.getView().getModel("oModelCockpitOM");
					var sObjectPath = "/LongTextSet";
					var text = "";
					
					OrdemManutencaoToOrdemOperacao.forEach(function (item) {
						if (item.status === "edited" || item.status === "new") {
							text += item.Operacao + "¨¨" + item.DescricaoLonga + "^^";
						}
					});
					
					text = text.slice(0, -2); // Removendo o último "^^"
					
					oModelECC.create(sObjectPath, {"Ordem": codOrdem, "OperacaoETexto": text}, {
						method: "PUT",
						success: function (odata) {
							res(true);	
						},
						error: function (response) {
							rej(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow29"));
						}.bind(this)
					});
				} else {
					res(true);
				}
			}.bind(this))
		},
		
		_deleteOperation: function (list, codOrdem) {
			return new Promise(function (res,rej) {
				if (list && list.length > 0) {
					list = list.filter(function (item) {
						return item.status && item.status === "delete";
					});
					
					if (list && list.length > 0) {
						var oModelECC = this.getView().getModel("oModelCockpitOM");
						var operacoes = "";
						
						list.forEach(function (item) {
							operacoes += item.Operacao + "-";
						}.bind(this));
						
						operacoes = operacoes.slice(0, -1); // Removendo o último "-"
						
						oModelECC.callFunction("/ExcluirOperacao", {
							"method": "POST",
							urlParameters: {
								"Ordem": codOrdem,
								"Operacoes": operacoes // Lista com todas as operações a serem excluidas, separadas por "-"   Ex: 0010-0020-0030
							},
							success: function (odata) {
								res(true);	
							},
							error: function (oError) {
								rej(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow25"));
							}.bind(this)
						});
					} else {
						res(true);
					}
				} else {
					res(true);
				}	
			}.bind(this));
		},
		
		_deleteOrdination: function (list, codOrdem) {
			return new Promise(function (res,rej) {
				if (list && list.length > 0) {
					list = list.filter(function (item) {
						return item.status && item.status === "delete";
					});
					
					if (list && list.length > 0) {
						var oModelECC = this.getView().getModel("oModelCockpitOM");
						var operacoes = "";
						
					    list = list.reduce(function (r, item) {
					        r[item.Operacao] = r[item.Operacao] || [];
					        
					        r[item.Operacao].push(item);
					        
					        return r;
					    }, Object.create(null));
					    
						Object.getOwnPropertyNames(list).forEach(function (item) {
							operacoes += item + "-";
							
							list[item].forEach(function (subitem) {
								operacoes += subitem.OrdemPredecessora + "" + subitem.OperacaoPredecessora + "" + subitem.TipoOrdenacao + "/";
							});
							
							operacoes = operacoes.slice(0, -1); // Removendo o último "/"
							
							operacoes += "^";
						}.bind(this));
						
						operacoes = operacoes.slice(0, -1); // Removendo o último "^"
						
						oModelECC.callFunction("/ExcluirServOrdenacao", {
							"method": "POST",
							urlParameters: {
								"OrdemSucessora": codOrdem,
								"OpSucessOrdPredecOpPredec": operacoes, // Lista com todas as operações a serem excluidas, separadas por "-"   Ex: 0010-0020-0030
								"nao_prencher_1": "",
								"nao_prencher_2": "",
								"nao_prencher_3": ""
							},
							success: function (odata) {
								res(true);	
							},
							error: function (oError) {
								rej(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow25"));
							}.bind(this)
						});
					} else {
						res(true);
					}
				} else {
					res(true);
				}	
			}.bind(this));
		},
		
		_deleteMAP: function (list, codOrdem) {
			return new Promise(function (res,rej) {
				if (list && list.length > 0) {
					list = list.filter(function (item) {
						return item.status && item.status === "delete";
					});
					
					if (list && list.length > 0) {
						var oModelECC = this.getView().getModel("oModelCockpitOM");
						var operacoes = "";
						
						list = list.reduce(function (r, item) {
					        r[item.Operacao] = r[item.Operacao] || [];
					        
					        r[item.Operacao].push(item);
					        
					        return r;
					    }, Object.create(null));
						
						Object.getOwnPropertyNames(list).forEach(function (item) {
							operacoes += item + "-";
							
							list[item].forEach(function (subitem) {
								operacoes += subitem.Item + "/";
							});
							
							operacoes = operacoes.slice(0, -1); // Removendo o último "/"
							
							operacoes += "^";
						}.bind(this));
						
						operacoes = operacoes.slice(0, -1); // Removendo o último "^"
						
						oModelECC.callFunction("/ExcluirMAP", {
							"method": "POST",
							urlParameters: {
								"Ordem": codOrdem,
								"Operacoes": operacoes, // Lista com todas as operações a serem excluidas, separadas por "-"   Ex: 0010-0020-0030
								"nao_preencher": "''"
							},
							success: function (odata) {
								res(true);	
							},
							error: function (oError) {
								rej(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow25"));
							}.bind(this)
						});
					} else {
						res(true);
					}
				} else {
					res(true);
				}	
			}.bind(this));
		},
		
		_deleteComponent: function (list, codOrdem) {
			return new Promise(function (res,rej) {
				if (list && list.length > 0) {
					list = list.filter(function (item) {
						return item.status && item.status === "delete";
					});
					
					if (list && list.length > 0) {
						var oModelECC = this.getView().getModel("oModelCockpitOM");
						var componentes = "";
						
						list = list.reduce(function (r, item) {
					        r[item.Operacao] = r[item.Operacao] || [];
					        
					        r[item.Operacao].push(item);
					        
					        return r;
					    }, Object.create(null));
						
						Object.getOwnPropertyNames(list).forEach(function (item) {
							componentes += item + "-";
							
							list[item].forEach(function (subitem) {
								componentes += subitem.Reserva + subitem.ItemReserva + "/";
							});
							
							componentes = componentes.slice(0, -1); // Removendo o último "/"
							
							componentes += "^";
						}.bind(this));
						
						componentes = componentes.slice(0, -1); // Removendo o último "^"
						
						oModelECC.callFunction("/ExcluirComponente", {
							"method": "POST",
							urlParameters: {
								"Ordem": codOrdem,
								"Componentes": componentes
							},
							success: function (odata) {
								res(true);	
							},
							error: function (oError) {
								rej(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow25"));
							}.bind(this)
						});
					} else {
						res(true);
					}
				} else {
					res(true);
				}	
			}.bind(this));
		},
		
		handleLongTextPopoverPress: function (oEvent) {
			var oCtx = oEvent.getSource().getBindingContext("jModelOrderMaintenanceCreated"),
				oModel = this.getView().getModel(),
				oModelOrderMaintenanceCreated = this.getView().getModel("jModelOrderMaintenanceCreated"),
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
				} else {
					oModel.setProperty("/DescricaoLonga", obj.DescricaoLonga);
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

		convertData: function (array, CodOrdem) {
			return array.map(function (item) {
				item.DataHoraRestricaoInicio = this.formatter.inputDateTimeFormatterToSubmit(item.DataHoraRestricaoInicio);
				item.DataHoraRestricaoFim = this.formatter.inputDateTimeFormatterToSubmit(item.DataHoraRestricaoFim);
				// item.CodOrdem = CodOrdem;

				if (item.UnidDuracao === "MSE") { // O SAP não possui o campo "Segundos", por isso no seu lugar, foi colocado a Key dos Milissegundos, para não dar erro no backend eu multiplico por 1000, para que na hora que o backend transformar meu número em milissegundos, salvar em segundos ;)
					if (item.Duracao.indexOf(",") >= 0) {
						item.Duracao = item.Duracao.replace(",", ".");
					}

					item.Duracao = item.Duracao * 1000;
				}

				if (item.Unidade === "MSE") { // O SAP não possui o campo "Segundos", por isso no seu lugar, foi colocado a Key dos Milissegundos, para não dar erro no backend eu multiplico por 1000, para que na hora que o backend transformar meu número em milissegundos, salvar em segundos ;)
					if (item.NumCapacidade.indexOf(",") >= 0) {
						item.NumCapacidade = item.NumCapacidade.replace(",", ".");
					}

					item.NumCapacidade = item.NumCapacidade * 1000;
				}

				return item;
			}.bind(this));
		},

		changeCodOrdem: function (array, CodOrdem) {
			return array.map(function (item) {
				item.CodOrdem = CodOrdem;
				return item;
			}.bind(this));
		},

		// removeUnityDesc: function (array) {
		// 	return array.map(function (item) {
		// 		delete item.UnidadeDesc;

		// 		return item;
		// 	}.bind(this));
		// },

		countListTasks: function () {
			var jModel = this.getView().getModel();
			var oModel = this.getView().getModel("oModelCockpitOM");

			oModel.read("/TarefaSet/$count", {
				filters: this.getFilters(),
				success: function (oData, response) {
					jModel.setProperty("/countListTasks", "(" + oData + ")");
				},
				error: function (oData, response) {
					jModel.setProperty("/countListTasks", "(0)");
				}
			});
		},

		_structureCleaner: function (oData, order) {
			//This method remove from expand property the atribute 'Results' from list structure.
			// Example:       data: { results: [ {a:1}, {b:2} ] }      =>    data: { [ {a:1}, {b:2} ] }
			var data = Object.assign({}, oData);
			var auxCodOrdem;
			
			auxCodOrdem = this.getView().getModel("jModelOrderMaintenanceCreated").getProperty("/CodOrdem");
			
			if (!auxCodOrdem) {
				auxCodOrdem = order;
			}

			if (oData.OrdemManutencaoToOrdemOrdenacao === undefined || 
				oData.OrdemManutencaoToOrdemOrdenacao.length === 0 || 
				oData.OrdemManutencaoToOrdemOrdenacao.__deferred || 
				(oData.OrdemManutencaoToOrdemOrdenacao.results && oData.OrdemManutencaoToOrdemOrdenacao.results.length === 0)) {
				data.OrdemManutencaoToOrdemOrdenacao = [];
			} else {
				data.OrdemManutencaoToOrdemOrdenacao = oData.OrdemManutencaoToOrdemOrdenacao.results.map(function (item) {
					return item;
				});
			}

			if (oData.OrdemManutencaoToOrdemComponente === undefined || 
				oData.OrdemManutencaoToOrdemComponente.length === 0 || 
				oData.OrdemManutencaoToOrdemComponente.__deferred  || 
				(oData.OrdemManutencaoToOrdemComponente.results && oData.OrdemManutencaoToOrdemComponente.results.length === 0)) {
				data.OrdemManutencaoToOrdemComponente = [];
			} else {
				data.OrdemManutencaoToOrdemComponente = oData.OrdemManutencaoToOrdemComponente.results.map(function (item) {
					return item;
				});;
			}

			if (oData.OrdemManutencaoToOrdemOperacao === undefined || 
				oData.OrdemManutencaoToOrdemOperacao.length === 0 || 
				oData.OrdemManutencaoToOrdemOperacao.__deferred  || 
				(oData.OrdemManutencaoToOrdemOperacao.results && oData.OrdemManutencaoToOrdemOperacao.results.length === 0)) {
				data.OrdemManutencaoToOrdemOperacao = [];
			} else {
				data.OrdemManutencaoToOrdemOperacao = oData.OrdemManutencaoToOrdemOperacao.results.map(function (item) {
					return item;
				});;
			}

			if (oData.OrdemManutencaoToOrdemMap === undefined || 
				oData.OrdemManutencaoToOrdemMap.length === 0 || 
				oData.OrdemManutencaoToOrdemMap.__deferred  || 
				(oData.OrdemManutencaoToOrdemMap.results && oData.OrdemManutencaoToOrdemMap.results.length === 0)) {
				data.OrdemManutencaoToOrdemMap = [];
			} else {
				data.OrdemManutencaoToOrdemMap = oData.OrdemManutencaoToOrdemMap.results.map(function (item) {
					return item;
				});;
			}
			
			this._updateListInfo(data, auxCodOrdem);
                //Inicio - Ricardo Ferreira (C0622403) - 05/11/2022 - Atualização do pts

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

			if (oData.OrdemManutencaoToOrdemPTSOperacao === undefined || oData.OrdemManutencaoToOrdemPTSOperacao.length === 0 || oData.OrdemManutencaoToOrdemPTSOperacao
				.results.length === 0) {
				data.OrdemManutencaoToOrdemPTSOperacao = [];
			} else {
				data.OrdemManutencaoToOrdemPTSOperacao = oData.OrdemManutencaoToOrdemPTSOperacao.results;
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
			//Fim - Ricardo Ferreira (C0622403) - 05/11/2022 - Atualização do pts
			return data;
		},
		
		_updateListInfo: function (data, CodOrdem) {
			data.OrdemManutencaoToOrdemOrdenacao = data.OrdemManutencaoToOrdemOrdenacao.map(function (item) {
				item.CodOrdem = CodOrdem;
				
				if (!item.status || (item.status !== "delete" && item.status !== "deleteByOperation")) {
					item.status = "old";
				}
				
				return item;
			});
			
			data.OrdemManutencaoToOrdemComponente = data.OrdemManutencaoToOrdemComponente.map(function (item) {
				item.CodOrdem = CodOrdem; 
				
				if (!item.status || (item.status !== "delete" && item.status !== "deleteByOperation")) {
					item.status = "old";
				}
				
				return item;
			});
			
			data.OrdemManutencaoToOrdemOperacao = data.OrdemManutencaoToOrdemOperacao.map(function (item) {
				item.CodOrdem = CodOrdem; 
				
				if (!item.status || item.status !== "delete") {
					item.status = "old";
				}
				
				return item;
			});
			
			data.OrdemManutencaoToOrdemMap = data.OrdemManutencaoToOrdemMap.map(function (item) {
				item.CodOrdem = CodOrdem; 
			
				if (!item.status || (item.status !== "delete" && item.status !== "deleteByOperation")) {
					item.status = "old";
				}
				
				return item;
			});
		},

		_structureCleanerCheckList: function (checklist) {
			Object.keys(checklist).forEach(function (item) {
				if (Array.isArray(checklist[item])) {
					var aux = "";
					for (var i = 0; i < checklist[item].length; i++) {
						if ((i + 1) !== checklist[item].length) {
							aux += checklist[item][i] + "/";
						} else {
							aux += checklist[item][i];
						}
					}

					checklist[item] = aux;
				}
			});

			return checklist;
		},
		
		onChangeCondicaoInstalacao: function () {
			this.hasChanged = true;
			
			if (this.countSteps === 0 && this.auxSaveComplete) {
				this._wizard.setShowNextButton(true);
			}
		},

		/*handleWizardCancel: function () {
			var orderModel = this.getView().getModel("jModelOrderMaintenanceCreated");
			var oModel = this.getView().getModel();

			if (orderModel.getProperty("/CondicaoInstalacao").length > 0) {
				oModel.setProperty("/CondicaoInstalacaoState", "None");
				oModel.setProperty("/CondicaoInstalacaoStateText", "");

				var sNextLayout,
					note = this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CodNota"),
					order = orderModel.getProperty("/CodOrdem");
					
				switch (this.returnView) {
					case "CreateOrder":
						sNextLayout = oModel.getProperty("/actionButtonsInfo/endColumn/closeColumn");
	
						this.oRouter.navTo("RouteCreateOrder", {
							layout: sNextLayout,
							note: note
						});
						break;
					case "OrderDetail":
						var oNextUIState = "";
	
						this.getOwnerComponent().getHelper().then(function (oHelper) {
							oNextUIState = oHelper.getNextUIState(3);
							this.oRouter.navTo("RouteOrderDetailDetailView", {
								layout: oNextUIState.layout,
								orderMaintenance: order,
								noteMaintenance: note
							});
						}.bind(this));
						break;
					case "NoteDetail":
					default:
						var oNextUIState = "";
	
						this.getOwnerComponent().getHelper().then(function (oHelper) {
							oNextUIState = oHelper.getNextUIState(3);
							this.oRouter.navTo("RouteOrderDetailDetailView", {
								layout: oNextUIState.layout,
								orderMaintenance: order,
								noteMaintenance: note
							});
						}.bind(this));
					break;
				};
			} else {
				oModel.setProperty("/CondicaoInstalacaoState", "Error");
				oModel.setProperty("/CondicaoInstalacaoStateText", 
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				this.getView().getModel("i18n").getResourceBundle().getText("campoObrig"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow24"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
			}

		},*/
		// Início - 22.02.2021 - Raphael Barros () - recuperação de valores de checklist do backend
		fillChecklist: function(){
			var oFilter = [];
			var context = this;
			var oModelchecklistParams; 
			var oModel = this.getOwnerComponent().getModel("oModelCockpitOM_BWHANA");
			var checklistParams = {
				Equipments: [],
				Scaffolding : [],
				Resources : [],
				Service : [],
				Condition : []
			};
			var checklistParamsAux = {};
			var serviceLanguage = this.getLanguageServices();
			oFilter.push(new Filter("Language", FilterOperator.EQ, serviceLanguage));

			oModel.read("/ChecklistParam", {
				filters: oFilter,
				success: function (oData, response) {
					if (oData) {
						//Scaffolding
						checklistParamsAux.key = "N";
						checklistParamsAux.text = context.getView().getModel("i18n").getResourceBundle().getText("scaffoldingNao");
						checklistParams.Scaffolding.push(checklistParamsAux);
						
						checklistParamsAux = {};
						checklistParamsAux.key = "S";
						checklistParamsAux.text = context.getView().getModel("i18n").getResourceBundle().getText("scaffoldingSim");
						checklistParams.Scaffolding.push(checklistParamsAux);
						
						for (var i = 0; i < oData.results.length; i++){
							checklistParamsAux = {};
							checklistParamsAux.text = oData.results[i].DESC_ITEM;
							switch (oData.results[i].ITEM_CHECK){
								case "Equipments":
									checklistParams.Equipments.push(checklistParamsAux);
									break;
								case "Resources":
									checklistParams.Resources.push(checklistParamsAux);
									break;
								case "Service":
									checklistParams.Service.push(checklistParamsAux);
									break;
								case "Condition":
									checklistParams.Condition.push(checklistParamsAux);
									break;	
							}	
						}
						oModelchecklistParams = new JSONModel(checklistParams);
						context.getView().setModel(oModelchecklistParams, "checklistParamsModel");
						
						
					}
				},
				error: function (oData, response) {
					if (oData) {}
				}
			});
		},
		// Fim - 22.02.2021 - Raphael Barros () - recuperação de valores de checklist do backend
		// Inicio - 27.01.2022 - Ricardo Ferreira (C0622403) - recuperação de valores da operação do backend
		_setFillOrderDetailAfterSubmit: function (order) {
			var oModelECC = this.getView().getModel("oModelCockpitOM");

			if (order && order !== "0") { // Usuário selecionou um Ordem (Sugestão do ML ou seleção)
				var sObjectPath = "/OrdemManutencaoSet('" + order + "')";

				oModelECC.read(sObjectPath, {
					method: "GET",
					urlParameters: {
						"$expand": "OrdemManutencaoToOrdemOrdenacao,OrdemManutencaoToOrdemComponente,OrdemManutencaoToOrdemOperacao,OrdemManutencaoToOrdemMap,OrdemManutencaoToOrdemPTS,OrdemManutencaoToOrdemPTSControl,OrdemManutencaoToOrdemPTSOperacao,OrdemManutencaoToOrdemPtsART,OrdemManutencaoToOrdemPtsPRO"
					},
					success: function (oData) {
						var data = this._structureCleaner(oData, order);

						var oModelOrderDetail = this.getView().getModel("jModelOrderMaintenanceCreated");
						var oModelChecklist = this.getView().getModel("jModelOrderMaintenanceDetailCheckList");

						oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemOrdenacao", data.OrdemManutencaoToOrdemOrdenacao);
						oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemComponente", data.OrdemManutencaoToOrdemComponente);
						oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemOperacao", data.OrdemManutencaoToOrdemOperacao);
						oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemMap", data.OrdemManutencaoToOrdemMap);

					}.bind(this)
				});
			}
		},
		// Fim - 27.01.2022 - Ricardo Ferreira (C0622403) - recuperação de valores da operação do backend
	
		// Inicio - C0622403 - Ricardo Magno - 05/01/2022 - Pts na tela de edição
		onSelectionChangePTS: function (oEvent) {
			var oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");
			var aItems = [];
			var selectedItems = oEvent.getSource().getSelectedItems();

			//Início - Gabriel Aquino - C0621885 - Condicionamento de campo Justificativa PTS na edição de Ordem.
			var bJustificativa = false;

			selectedItems.forEach(function (item) {
				var oSelected = oModelOrder.getProperty(item.getBindingContextPath());
				aItems.push(oSelected);
				if (oSelected.Justificativa) {
					bJustificativa = true;
				}
			});

			var oView = this.getView();
			oView.byId("justPTS").setEnabled(bJustificativa);
			oModelOrder.refresh();
			//Fim - Gabriel Aquino - C0621885 - Condicionamento de campo Justificativa PTS na edição de Ordem.

			oModelOrder.setProperty("/selectedItems", aItems);
			this.byId("ptscombobox").getBinding("items").refresh();
		},

		fillSelectedPts: function (data) {
			var aSelectedItems = data.OrdemManutencaoToOrdemPTS.filter(function (item) {
				return item.Ativo === true;
			});
			data.OrdemManutencaoToOrdemOperacaoPts = JSON.parse(JSON.stringify(data.OrdemManutencaoToOrdemOperacao));
			data.selectedItems = aSelectedItems;
			return data;
		},
		onChangePTSCurrent: function (oEvent) {
			var oView = this.getView();
			var oModelOrder = oView.getModel("jModelOrderMaintenanceCreated");
			var oData = oModelOrder.getData();
			var selectedItem = oEvent.getSource().getSelectedKey();
			var aOperations = oData.OrdemManutencaoToOrdemOperacaoPts;
			var relacaoOperacoesPts = oData.OrdemManutencaoToOrdemPTSOperacao;
			aOperations.forEach(function (item) {
				var aAtivo = relacaoOperacoesPts.find(function (relation) {
					return relation.VORNR === item.Operacao && relation.PTSID === selectedItem;
				});
				item.Ativo = false;
				if (aAtivo !== undefined) {
					item.Ativo = true;
				}
			});
			oModelOrder.refresh();
		},
		onChangeSelectCentroTrabalhoPts: function (oEvent) {
			var oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");
			var oSelect = this.getView().byId("idCentroTrabalhoPts");
			var centroPlanejamento = oModelOrder.getData().OrdemManutencaoToOrdemPTSControl[0].WERKS_EMIT;
			var aFilters = [];
			if (centroPlanejamento !== undefined) {
				aFilters.push(new sap.ui.model.Filter("Centro", sap.ui.model.FilterOperator.EQ, centroPlanejamento));
			}
			this.oTemplate = oSelect.getBindingInfo("items").template;
			oSelect.unbindAggregation("items");
			oSelect.bindItems({
				path: 'oModelCockpitOM>/FiltroCentroTrabalhoSet',
				template: this.oTemplate,
				filters: aFilters
			});
			oModelOrder.refresh();
		},
		onSelectionChangeOperationPTS: function (oEvent) {
			var oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");
			var aItems = oModelOrder.getProperty('/OrdemManutencaoToOrdemPTSOperacao');
			var selectedItems = oEvent.getSource().getSelectedItems();
			var currentPTS = this.getView().byId("ptscombobox").getSelectedKey();
			var codOrdem = oModelOrder.getProperty("/CodOrdem");
			var aOperacoesDiffPts = aItems.filter(function (item) {
				return item.PTSID !== currentPTS && item.AUFNR === codOrdem;
			});
			selectedItems.forEach(function (item) {
				var oSelected = oModelOrder.getProperty(item.getBindingContextPath());
				aOperacoesDiffPts.push({
					"AUFNR": codOrdem,
					"PTSID": currentPTS,
					"VORNR": oSelected.Operacao
				});
			});
			oModelOrder.setProperty("/OrdemManutencaoToOrdemPTSOperacao", aOperacoesDiffPts);
			oModelOrder.refresh();
		},
		onPressPtsArtPro: function () {
			var oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");
			if (!this.ptsArtPro) {
				this.ptsArtPro = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments_fillOrderDetail.PtsArtPro", this);
				this.ptsArtPro.escapeHandler = function () {
					this.ptsArtPro.close();
					this.ptsArtPro.destroy();
					this.ptsArtPro = null;
				}.bind(this);
				this.getView().addDependent(this.ptsArtPro);
			}
			this.ptsArtPro.open();
			oModelOrder.getData().OrdemManutencaoToOrdemPtsARTTemp = Array.from(oModelOrder.getData().OrdemManutencaoToOrdemPtsART);
			oModelOrder.getData().OrdemManutencaoToOrdemPtsPROTemp = Array.from(oModelOrder.getData().OrdemManutencaoToOrdemPtsPRO);
		},
		onPressAddART: function (oEvent) {
			var oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");
			var checkArt = sap.ui.getCore().byId("artCheck");
			oModelOrder.getData().OrdemManutencaoToOrdemPtsART.push({
				AUFNR: "",
				ART_ACTV: this.formatter.fPtsArtOrProActivReverse(checkArt.getSelected()),
				ART_NR: ""
			});
			var oTable = sap.ui.getCore().byId("artTable");
			oTable.getBinding("items").refresh();
		},
		onPressRemoveART: function (oEvent) {
			var oTable = sap.ui.getCore().byId("artTable");
			var aItems = oTable.getSelectedItems();
			var oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");
			var aOrdemManutencaoToOrdemPtsART = oModelOrder.getData().OrdemManutencaoToOrdemPtsART;
			var regex = new RegExp("([0-9]+)");
			aItems.sort(function (a, b) {
				return regex.exec(b.getBindingContextPath())[0] - regex.exec(a.getBindingContextPath())[0];
			});
			aItems.forEach(function (item) {
				var index = regex.exec(item.getBindingContextPath());
				aOrdemManutencaoToOrdemPtsART.splice(index[0], 1);
			});
			oTable.getBinding("items").refresh();
		},
		onPressAddPRO: function (oEvent) {
			var oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");
			var checkPro = sap.ui.getCore().byId("proCheck");
			oModelOrder.getData().OrdemManutencaoToOrdemPtsPRO.push({
				AUFNR: "",
				PRO_ACTV: this.formatter.fPtsArtOrProActivReverse(checkPro.getSelected()),
				PRO_NR: ""
			});
			var oTable = sap.ui.getCore().byId("proTable");
			oTable.getBinding("items").refresh();
		},
		onPressRemovePRO: function (oEvent) {
			var oTable = sap.ui.getCore().byId("proTable");
			var aItems = oTable.getSelectedItems();
			var oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");
			var aOrdemManutencaoToOrdemPtsPRO = oModelOrder.getData().OrdemManutencaoToOrdemPtsPRO;
			var regex = new RegExp("([0-9]+)");
			aItems.sort(function (a, b) {
				return regex.exec(b.getBindingContextPath())[0] - regex.exec(a.getBindingContextPath())[0];
			});
			aItems.forEach(function (item) {
				var index = regex.exec(item.getBindingContextPath());
				aOrdemManutencaoToOrdemPtsPRO.splice(index[0], 1);
			});
			oTable.getBinding("items").refresh();
		},
		onPressAcceptPtsArtPro: function () {
			var isValidART = this.isValidART();
			var isValidPRO = this.isValidPRO();
			if (isValidART && isValidPRO) {
				var oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");
				delete oModelOrder.getData().OrdemManutencaoToOrdemPtsPROTemp;
				delete oModelOrder.getData().OrdemManutencaoToOrdemPtsPROTemp;
				this.ptsArtPro.close();
				this.ptsArtPro.destroy();
				this.ptsArtPro = null;
			}
		},
		onPressCancelARTPRO: function () {
			this.ptsArtPro.close();
			this.ptsArtPro.destroy();
			this.ptsArtPro = null;
			var oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");

			oModelOrder.getData().OrdemManutencaoToOrdemPtsART = oModelOrder.getData().OrdemManutencaoToOrdemPtsARTTemp;
			oModelOrder.getData().OrdemManutencaoToOrdemPtsPRO = oModelOrder.getData().OrdemManutencaoToOrdemPtsPROTemp;
			delete oModelOrder.getData().OrdemManutencaoToOrdemPtsPROTemp;
			delete oModelOrder.getData().OrdemManutencaoToOrdemPtsPROTemp;
		},
		onActiveHandlingPro: function (oEvent) {
			var oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");
			oModelOrder.getData().OrdemManutencaoToOrdemPtsPRO.forEach(function (item) {
				item.PRO_ACTV = this.formatter.fPtsArtOrProActivReverse(oEvent.getSource().getSelected());
			}.bind(this));
		},
		onActiveHandlingArt: function (oEvent) {
			var oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");
			oModelOrder.getData().OrdemManutencaoToOrdemPtsART.forEach(function (item) {
				item.ART_ACTV = this.formatter.fPtsArtOrProActivReverse(oEvent.getSource().getSelected());
			}.bind(this));
		},
		isValidART: function () {
			var oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");
			var aOrdemManutencaoToOrdemPtsART = oModelOrder.getData().OrdemManutencaoToOrdemPtsART;
			var checkArt = sap.ui.getCore().byId("artCheck"); //this.formatter.fPtsArtOrProActiv(aOrdemManutencaoToOrdemPtsART[0].ART_ACTV);
			if (oModelOrder.getData().ObgART) {
				if (checkArt.getSelected() && aOrdemManutencaoToOrdemPtsART.length > 0) {
					checkArt.setValueState("None");
					return true;
				} else {
					checkArt.setValueState("Error");
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("textMandatoryArt"));
					return false;
				}
			}else {
				 if (checkArt.getSelected() && aOrdemManutencaoToOrdemPtsART.length >= 1 ) {
					checkArt.setValueState("None");
					return true;
				} else {
					checkArt.setValueState("Error");
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("textMandatoryArtCheckBox"));
					return false;
				}
			}
		},
		isValidPRO: function () {
			var oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");
			var aOrdemManutencaoToOrdemPtsPRO = oModelOrder.getData().OrdemManutencaoToOrdemPtsPRO;
			var checkPro = sap.ui.getCore().byId("proCheck"); //this.formatter.fPtsArtOrProActiv(aOrdemManutencaoToOrdemPtsPRO[0].PRO_ACTV);
			
			if (checkPro.getSelected() && (aOrdemManutencaoToOrdemPtsPRO.length === undefined || aOrdemManutencaoToOrdemPtsPRO.length === 0)) {
				checkPro.setValueState("Error");
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("textMandatoryProCheckBox"));
				return false;
			} else {
				checkPro.setValueState("None");
				return true;
			}
		}
		// Fim - C0622403 - Ricardo Magno - 05/01/2022 - Pts na tela de edição
	});
});