sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"./Base",
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"./Formatter",
	"sap/ui/core/Fragment",
	"sap/m/MessageBox",
	"sap/m/MessageToast"
], function (JSONModel, Base, Controller, Filter, FilterOperator, Formatter, Fragment, MessageBox, MessageToast) {
	"use strict";

	return Base.extend("OrderMaintenance.OM-Cockpit-OrderMaintenance.controller.FillOrderDetail", {
		formatter: Formatter,

		onInit: function () {
			this.oOwnerComponent = this.getOwnerComponent();
			this.oRouter = this.oOwnerComponent.getRouter();

			this._wizard = this.byId("FillOrderDetailWizard");
			this._oNavContainer = this.byId("wizardNavContainer");
			this._oWizardContentPage = this.byId("wizardContentPage");

			this.countSteps = 0; // Contador para quando chegar na etapa 4, ao salvar automaticamente recarregar a lista de MAP, pois é necessário recuperar os "items" de cada MAP que será gerado pelo ECC.

			Fragment.load({
				name: "OrderMaintenance.OM-Cockpit-OrderMaintenance.view.fragments.reviewOrderDetail",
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

			var jModelCheckList = new JSONModel();
			this.getView().setModel(jModelCheckList, "jModelOrderMaintenanceDetailCheckList");

			// Início - 22.02.2021 - Raphael Barros () - recuperação de valores de checklist do backend
			//this.fillChecklist();
			// Fim - 22.02.2021 - Raphael Barros () - recuperação de valores de checklist do backend

			this.oRouter.getRoute("RouteFillOrderDetailDetailView").attachPatternMatched(this._onOrderMaintenanceMatchedDetailView, this); // Origem: Detail
			// this.oRouter.getRoute("RouteFillOrderDetailVaees").attachPatternMatched(this._onOrderMaintenanceMatchedVaees, this); // Origem: List / Vaees
		},

		onBeforeRendering: function () {
			this.oOwnerComponent.getModel().setProperty("/showFooterFillOrderDetail", false);
		},

		onAfterRendering: function () {

		},

		_onOrderMaintenanceMatchedDetailView: function (oEvent) {
			this.getView().setBusy(true);

			this.detailView = true;

			this.returnView = "Detail"; // Irá determinar para qual view irá retornar ao clicar no botão "Cancelar"

			var order = oEvent.getParameter("arguments").order || "0";

			var promise = this._setFillOrderDetailDetailViewPromise(order);

			promise.then(function (param) {
				if (param.CodNota && param.CodNota.length > 0) {
					this.setDateTimeText(true);
					this._getNoteMaintenance(param.CodNota);
				} else if (param.CodNota === "") {
					this.setDateTimeText(false);
					this.setNoteMaintenanceValuesWithOrderMaintenanceValues(param);
				}
			}.bind(this), function (param) {
				// Início - Gabriel Aquino - (C0621885) - 21/12/2020 - Adequação de texto i18n.
				MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("MessageBoxError01"));
				// Fim - Gabriel Aquino - (C0621885) - 21/12/2020 - Adequação de texto i18n.
				this.getView().setBusy(false);
			}.bind(this));
		},

		_setFillOrderDetailDetailViewPromise: function (order) {
			return new Promise(function (resolved, rejected) {
				var oModelECC = this.getView().getModel("oModelCockpitOM");

				if (order && order !== "0") {
					var sObjectPath = "/OrdemManutencaoSet('" + order + "')";

					oModelECC.read(sObjectPath, {
						method: "GET",
						urlParameters: {
							"$expand": "OrdemManutencaoToOrdemChecklist,OrdemManutencaoToOrdemOrdenacao,OrdemManutencaoToOrdemComponente,OrdemManutencaoToOrdemOperacao,OrdemManutencaoToOrdemMap"
						},
						success: function (oData) {
							var data = this._structureCleaner(oData);

							var oModelOrderDetail = this.getView().getModel("jModelOrderMaintenanceCreated");
							var oModelChecklist = this.getView().getModel("jModelOrderMaintenanceDetailCheckList");

							oModelOrderDetail.setData(data);

							data.OrdemManutencaoToOrdemChecklist.EquipMoveis = data.OrdemManutencaoToOrdemChecklist.EquipMoveis === "" ? undefined :
								this.formatter.keysFromComboBox(data.OrdemManutencaoToOrdemChecklist.EquipMoveis);
							data.OrdemManutencaoToOrdemChecklist.LocRecursos = data.OrdemManutencaoToOrdemChecklist.LocRecursos === "" ? undefined :
								this.formatter.keysFromComboBox(data.OrdemManutencaoToOrdemChecklist.LocRecursos);
							data.OrdemManutencaoToOrdemChecklist.ServicosApoio = data.OrdemManutencaoToOrdemChecklist.ServicosApoio === "" ? undefined :
								this.formatter.keysFromComboBox(data.OrdemManutencaoToOrdemChecklist.ServicosApoio);

							oModelChecklist.setData(data.OrdemManutencaoToOrdemChecklist);

							this.setInputValues(data);

							resolved(oData);
						}.bind(this)
					});
				} else {
					rejected("");
				}
			}.bind(this));
		},

		setDateTimeText: function (bool) {
			var oModel = this.getView().getModel();

			if (bool) {
				oModel.setProperty("/noteInitDateText",
					// Início - Gabriel Aquino - (C0621885) - 21/12/2020 - Adequação de texto i18n.
					this.getView().getModel("i18n").getResourceBundle().getText("datHoraInicDesej"));
				// Fim - Gabriel Aquino - (C0621885) - 21/12/2020 - Adequação de texto i18n.
				oModel.setProperty("/noteEndDateText",
					// Início - Gabriel Aquino - (C0621885) - 21/12/2020 - Adequação de texto i18n.
					this.getView().getModel("i18n").getResourceBundle().getText("datHoraConcDesej"));
				// Fim - Gabriel Aquino - (C0621885) - 21/12/2020 - Adequação de texto i18n.
			} else {
				oModel.setProperty("/noteInitDateText",
					// Início - Gabriel Aquino - (C0621885) - 21/12/2020 - Adequação de texto i18n.
					this.getView().getModel("i18n").getResourceBundle().getText("datHoraInicBase"));
				// Fim - Gabriel Aquino - (C0621885) - 21/12/2020 - Adequação de texto i18n.
				oModel.setProperty("/noteEndDateText",
					// Início - Gabriel Aquino - (C0621885) - 21/12/2020 - Adequação de texto i18n.
					this.getView().getModel("i18n").getResourceBundle().getText("datHoraFimBase"));
				// Fim - Gabriel Aquino - (C0621885) - 21/12/2020 - Adequação de texto i18n.
			}
		},

		setNoteMaintenanceValuesWithOrderMaintenanceValues: function (order) {
			var oModelNote = this.getView().getModel("jModelNoteMaintenanceOfCreating"),
				oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");

			oModelNote.setProperty("/DescCodificacao", "");
			oModelNote.setProperty("/DescNota", "");
			oModelNote.setProperty("/Revisao", order.Revisao);
			oModelNote.setProperty("/DescDetalhadaNota", "");
			oModelNote.setProperty("/DataInicioDesejado", order.DataInicioBase);
			oModelNote.setProperty("/HoraInicio", order.HoraInicioBase);
			oModelNote.setProperty("/DataConclusaoDesejado", order.DataConclusaoBase);
			oModelNote.setProperty("/HoraFim", order.HoraFimBase);
			oModelNote.setProperty("/DuracaoParada", "");
			oModelNote.setProperty("/DescPrioridade", order.DescPrioridade);
			oModelNote.setProperty("/CentroTrabalho", order.CentroTrabalho);
			oModelNote.setProperty("/CodLocalInstalacao", order.CodLocalInstalacao);
			oModelNote.setProperty("/DescGrpPlanejamento", order.DescGrpPlanejamento);
			oModelNote.setProperty("/Equipamento", order.Equipamento);

			this.getView().setBusy(false);
		},

		_onOrderMaintenanceMatchedVaees: function (oEvent) {
			this.getView().setBusy(true);

			this.returnView = "Vaees"; // Irá determinar para qual view irá retornar ao clicar no botão "Cancelar"

			var paramsVaees = oEvent.getParameter("arguments").paramsVaees || "0";

			paramsVaees = JSON.parse(paramsVaees);

			var promise = this._setFillOrderDetailVaeesPromise(paramsVaees.ordem_Manutencao[0]);

			promise.then(function (param) {
				this._getNoteMaintenance(param);
				this._getReturnHanaVaees(paramsVaees);
			}.bind(this), function (param) {
				this.getView().setBusy(false);
			}.bind(this));
		},

		_setFillOrderDetailVaeesPromise: function (order) {
			return new Promise(function (resolved, rejected) {
				if (order && order !== "0") {
					var oModel = this.getView().getModel("oModelCockpitOM");
					var sObjectPath = "/OrdemManutencaoSet('" + order + "')";

					oModel.read(sObjectPath, {
						method: "GET",
						urlParameters: {
							"$expand": "OrdemManutencaoToOrdemChecklist,OrdemManutencaoToOrdemOrdenacao,OrdemManutencaoToOrdemComponente,OrdemManutencaoToOrdemOperacao,OrdemManutencaoToOrdemMap"
						},
						success: function (oData) {
							var data = this._structureCleaner(oData);

							var oModel = this.getView().getModel("jModelOrderMaintenanceCreated");
							var oModelChecklist = this.getView().getModel("jModelOrderMaintenanceDetailCheckList");

							if (oData.OrdemManutencaoToOrdemChecklist === undefined || oData.OrdemManutencaoToOrdemChecklist.length === 0 || oData.OrdemManutencaoToOrdemChecklist
								.results.length === 0) {
								delete data.OrdemManutencaoToOrdemChecklist;
							} else {
								oModelChecklist.setData(data.OrdemManutencaoToOrdemChecklist.results);
							}

							oModel.setData(oData);

							this.setInputValues(data);

							resolved(oData.CodNota);
						}.bind(this),
						error: function (response) {
							rejected("0");
						}
					});
				} else {
					rejected("0");
				}
			});
		},

		_getReturnHanaVaees: function (params) {
			var oModelHANACloud = this.getView().getModel("oModelCockpitOM_HANACloud"),
				oDataFilters = [];

			var path = "/ResponseTable";

			oDataFilters.push(new Filter("CENTRO", FilterOperator.EQ, params.centro[0]));
			oDataFilters.push(new Filter("USUARIO_SOLICITANTE", FilterOperator.EQ, params.usuario_Requisitante[0]));
			oDataFilters.push(new Filter("ORDEM_MANUTENCAO", FilterOperator.EQ, params.ordem_Manutencao[0]));
			oDataFilters.push(new Filter("OPERACAO", FilterOperator.EQ, params.operacao[0]));

			oModelHANACloud.read(path, {
				filters: oDataFilters,
				success: function (odata, response) {
					this.getView().getModel().setProperty("/orderMaintenanceChartRiskAGMTCount", odata);
				}.bind(this),
				error: function () {
					this.getView().getModel().setProperty("/orderMaintenanceChartRiskAGMTCount", 0);
				}.bind(this)
			});
		},

		_getNoteMaintenance: function (note) {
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
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Aquação de texto i18n.
				MessageBox.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageBoxShow01"));
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Aquação de texto i18n.
				this.getView().setBusy(false);
			}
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
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Aquação de texto i18n.
					MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("MessageBoxError02"));
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Aquação de texto i18n.
				}.bind(this)
			}, this);
		},

		setInputValues: function (data) {
			if (data) {
				var oModelHana = this.getView().getModel("oModelCockpitOM_BWHANA"),
					oModel = this.getView().getModel(),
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
								oModel.setProperty("/Revisao", odata.results[0].DescRevisao);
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
			}
		},

		updateSuggestionItems: function (oEvent) {
			var value = oEvent.getParameters().newValue,
				oModelECC = this._getModelECC();

			if (value.length > 0) {
				var input = sap.ui.getCore().byId(oEvent.getParameters().id),
					aFilter = new Filter({
						filters: [
							new Filter("Unidade", FilterOperator.Contains, value.toString().toUpperCase()),
							new Filter("Unidade", FilterOperator.Contains, value.toString().toLowerCase()),
							new Filter("Descricao", FilterOperator.Contains, value.toUpperCase()),
							new Filter("Descricao", FilterOperator.Contains, value.toLowerCase())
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

		onAddOperationsButtonPressed: function () {
			var oModelValueHelp = this.getView().getModel("oModelValueHelp");

			this.openDialog("operation");

			oModelValueHelp.setProperty("/operation/Unidade", "H");
			oModelValueHelp.setProperty("/operation/UnidDuracao", "H");
		},

		insertOperation: function (oEvent) {
			var oModel = this.getView().getModel(),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				operacao = oModelValueHelp.getProperty("/operation/Operacao"),
				subOperacao = oModelValueHelp.getProperty("/operation/SubOperacao");

			if (this.validadeInputFieldsOperacao(oModelValueHelp)) {
				var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");

				var obj = Object.assign({}, oModelValueHelp.getData().operation);

				var list = jModelOrder.getProperty("/OrdemManutencaoToOrdemOperacao");

				if (list && list.length > 0) {
					if (this.validateOperation(list, operacao, subOperacao) < 0) { //Não existe na tabela
						list.push(Object.assign({}, obj));

						list.sort(function (a, b) {
							a.SubOperacao = !a.SubOperacao ? "" : a.SubOperacao;
							b.SubOperacao = !b.SubOperacao ? "" : b.SubOperacao;

							return a.Operacao - b.Operacao || a.SubOperacao - b.SubOperacao; // Ordenando em ordem crescente (-) por Operação e depois por SubOperacao
						});

						oModel.setProperty("/operacaoInputOperacaoState", "None");
						jModelOrder.setProperty("/OrdemManutencaoToOrdemOperacao", list);
						this.clearDialogModel("operation");
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow02"));
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
						this.closeDialog();
					} else {
						oModel.setProperty("/operacaoInputOperacaoState", "Error");
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow03"));
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					}
				} else {
					jModelOrder.setProperty("/OrdemManutencaoToOrdemOperacao", [Object.assign({}, obj)]);
					this.clearDialogModel("operation");
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow02"));
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					this.closeDialog();
				}

			}
		},

		insertContinueOperation: function (oEvent) {
			var oModel = this.getView().getModel(),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				operacao = oModelValueHelp.getProperty("/operation/Operacao"),
				subOperacao = oModelValueHelp.getProperty("/operation/SubOperacao");

			if (this.validadeInputFieldsOperacao(oModelValueHelp)) {
				var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");

				var obj = Object.assign({}, oModelValueHelp.getData().operation);

				var list = jModelOrder.getProperty("/OrdemManutencaoToOrdemOperacao");

				if (list && list.length > 0) {
					if (this.validateOperation(list, operacao, subOperacao) < 0) { //Não existe na tabela
						list.push(Object.assign({}, obj));

						list.sort(function (a, b) {
							a.SubOperacao = !a.SubOperacao ? "" : a.SubOperacao;
							b.SubOperacao = !b.SubOperacao ? "" : b.SubOperacao;

							return a.Operacao - b.Operacao || a.SubOperacao - b.SubOperacao; // Ordenando em ordem crescente (-) por Operação e depois por SubOperacao
						});

						oModel.setProperty("/operacaoInputOperacaoState", "None");
						jModelOrder.setProperty("/OrdemManutencaoToOrdemOperacao", list);
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow02"));
						// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
						this.clearDialogModel("operation");
					} else {
						oModel.setProperty("/operacaoInputOperacaoState", "Error");
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow03"));
						// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					}
				} else {
					jModelOrder.setProperty("/OrdemManutencaoToOrdemOperacao", [Object.assign({}, obj)]);
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow02"));
					// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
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

			if (operacao && operacao.replace(/\s+/g, '').length > 0) {
				oModel.setProperty("/operacaoInputOperacaoState", "None");
				oModel.setProperty("/operacaoInputOperacaoStateText", "");
			} else {
				aux = false;
				oModel.setProperty("/operacaoInputOperacaoState", "Error");
				oModel.setProperty("/operacaoInputOperacaoStateText",
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adquação de texto i18n.
					this.getView().getModel("i18n").getResourceBundle().getText("campoObrigatorio"));
				// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adquação de texto i18n.
			}

			if (descricao && descricao.replace(/\s+/g, '').length > 0) {
				oModel.setProperty("/operacaoInputDescricaoState", "None");
				oModel.setProperty("/operacaoInputDescricaoStateText", "");
			} else {
				aux = false;
				oModel.setProperty("/operacaoInputDescricaoState", "Error");
				oModel.setProperty("/operacaoInputDescricaoStateText",
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adquação de texto i18n.
					this.getView().getModel("i18n").getResourceBundle().getText("campoObrigatorio"));
				// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adquação de texto i18n.
			}

			if (chaveControle && chaveControle.replace(/\s+/g, '').length > 0) {
				oModel.setProperty("/operacaoInputChaveControleState", "None");
				oModel.setProperty("/operacaoInputChaveControleStateText", "");
			} else {
				aux = false;
				oModel.setProperty("/operacaoInputChaveControleState", "Error");
				oModel.setProperty("/operacaoInputChaveControleStateText",
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adquação de texto i18n.
					this.getView().getModel("i18n").getResourceBundle().getText("campoObrigatorio"));
				// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adquação de texto i18n.
			}

			if (centro && centro.replace(/\s+/g, '').length > 0) {
				oModel.setProperty("/operacaoInputCentroState", "None");
				oModel.setProperty("/operacaoInputCentroStateText", "");
			} else {
				aux = false;
				oModel.setProperty("/operacaoInputCentroState", "Error");
				oModel.setProperty("/operacaoInputCentroStateText",
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adquação de texto i18n.
					this.getView().getModel("i18n").getResourceBundle().getText("campoObrigatorio"));
				// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adquação de texto i18n.
			}

			if (centroTrabalho && centroTrabalho.replace(/\s+/g, '').length > 0) {
				oModel.setProperty("/operacaoInputCentroTrabalhoState", "None");
				oModel.setProperty("/operacaoInputCentroTrabalhoStateText", "");
			} else {
				aux = false;
				oModel.setProperty("/operacaoInputCentroTrabalhoState", "Error");
				oModel.setProperty("/operacaoInputCentroTrabalhoStateText",
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adquação de texto i18n.
					this.getView().getModel("i18n").getResourceBundle().getText("campoObrigatorio"));
				// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adquação de texto i18n.
			}

			return aux;
		},

		editOperation: function (oEvent) {
			var oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				obj = Object.assign({}, oModelValueHelp.getData().operation),
				sPath = oModelValueHelp.getProperty("/operationEdit");

			if (this.validadeInputFieldsOperacao(oModelValueHelp)) {
				jModelOrder.setProperty(sPath, Object.assign({}, obj));

				this.clearDialogModel("operation");
				this.closeDialog();
			}
		},

		onDeleteOperationsButtonPressed: function (oEvent) {
			var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				list = jModelOrder.getProperty("/OrdemManutencaoToOrdemOperacao"),
				table = this.getView().byId("OrdemManutencaoToOrdemOperacaoTable"),
				selectedSPath = table.getSelectedContextPaths(),
				index = "";

			if (selectedSPath.length > 0) {
				for (var i = selectedSPath.length - 1; i >= 0; i--) {
					var regex = new RegExp("([0-9]+)");

					index = regex.exec(selectedSPath[i]);

					list.splice(index[0], 1);
				}

				table.removeSelections();
				jModelOrder.refresh();
			}
		},

		onEditOperationsButtonPressed: function (oEvent) {
			var sPath = oEvent.getSource().getEventingParent().getBindingContextPath(),
				oModel = this.getView().getModel("jModelOrderMaintenanceCreated"),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				row = oModel.getProperty(sPath);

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
				centro = jModelValueHelp.getProperty("/operationBulkAdjustment/Centro"),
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
					if (centro && centro.length > 0) {
						item.Centro = centro;
					}
					if (centroTrabalho && centroTrabalho.length > 0) {
						item.CentroTrabalho = centroTrabalho;
					}
				});

				jModelOrder.refresh();
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow04"));
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				this.clearDialogModel("operationBulkAdjustment");
				this.closeDialog();
			} else {
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow05"));
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
			}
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

			if (operacao && operacao.replace(/\s+/g, '').length > 0) {
				var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");

				var obj = Object.assign({}, oModelValueHelp.getData().ordination);

				var list = jModelOrder.getProperty("/OrdemManutencaoToOrdemOrdenacao");

				if (list && list.length > 0) {
					if (this.validateOperationOnOrditaion(list, operacao, subOperacao) < 0) { //Não existe na tabela
						list.push(Object.assign({}, obj));

						list.sort(function (a, b) {
							a.OperacaoPredecessora = !a.OperacaoPredecessora ? "" : a.OperacaoPredecessora;
							b.OperacaoPredecessora = !b.OperacaoPredecessora ? "" : b.OperacaoPredecessora;

							return a.Operacao - b.Operacao || a.OperacaoPredecessora - b.OperacaoPredecessora; // Ordenando em ordem crescente (-) por Operação e depois por OperacaoPredecessora
						});

						oModel.setProperty("/operacaoInputOperacaoState", "None");
						jModelOrder.setProperty("/OrdemManutencaoToOrdemOrdenacao", list);
						this.clearDialogModel("ordination");
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow06"));
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
						this.closeDialog();
					} else { // Existe na tabela e não esta editando o item
						oModel.setProperty("/operacaoInputOperacaoState", "Error");
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow03"));
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					}
				} else {
					jModelOrder.setProperty("/OrdemManutencaoToOrdemOrdenacao", [Object.assign({}, obj)]);
					this.clearDialogModel("ordination");
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow06"));
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					this.closeDialog();
				}
			} else {
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow07"));
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				oModel.setProperty("/operacaoInputOperacaoState", "Error");
			}
		},

		insertContinueOrdination: function (oEvent) {
			var oModel = this.getView().getModel(),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				operacao = oModelValueHelp.getProperty("/ordination/Operacao"),
				subOperacao = oModelValueHelp.getProperty("/ordination/OperacaoPredecessora");

			if (operacao && operacao.replace(/\s+/g, '').length > 0) {
				var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");

				var obj = Object.assign({}, oModelValueHelp.getData().ordination);

				var list = jModelOrder.getProperty("/OrdemManutencaoToOrdemOrdenacao");

				if (list && list.length > 0) {
					if (this.validateOperationOnOrditaion(list, operacao, subOperacao) < 0) { //Não existe na tabela
						list.push(Object.assign({}, obj));

						list.sort(function (a, b) {
							a.OperacaoPredecessora = !a.OperacaoPredecessora ? "" : a.OperacaoPredecessora;
							b.OperacaoPredecessora = !b.OperacaoPredecessora ? "" : b.OperacaoPredecessora;

							return a.Operacao - b.Operacao || a.OperacaoPredecessora - b.OperacaoPredecessora; // Ordenando em ordem crescente (-) por Operação e depois por OperacaoPredecessora
						});

						oModel.setProperty("/operacaoInputOperacaoState", "None");
						jModelOrder.setProperty("/OrdemManutencaoToOrdemOrdenacao", list);
						this.clearDialogModel("ordination");
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow06"));
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					} else { // Existe na tabela e não esta editando o item
						oModel.setProperty("/operacaoInputOperacaoState", "Error");
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow07"));
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					}
				} else {
					jModelOrder.setProperty("/OrdemManutencaoToOrdemOrdenacao", [Object.assign({}, obj)]);
					this.clearDialogModel("ordination");
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow06"));
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				}
			} else {
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow07"));
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				oModel.setProperty("/operacaoInputOperacaoState", "Error");
			}
		},

		editOrdination: function (oEvent) {
			var oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				obj = Object.assign({}, oModelValueHelp.getData().ordination),
				sPath = oModelValueHelp.getProperty("/ordinationEdit");

			jModelOrder.setProperty(sPath, Object.assign({}, obj));
			this.clearDialogModel("ordination");
			this.closeDialog();
		},

		onDeleteOrdinationsButtonPressed: function (oEvent) {
			var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				list = jModelOrder.getProperty("/OrdemManutencaoToOrdemOrdenacao"),
				table = this.getView().byId("OrdemManutencaoToOrdemOrdenacaoTable"),
				selectedSPath = table.getSelectedContextPaths(),
				row = {},
				index = -1;

			if (selectedSPath.length > 0) {
				for (var i = selectedSPath.length - 1; i >= 0; i--) {
					var regex = new RegExp("([0-9]+)");

					index = regex.exec(selectedSPath[i]);

					list.splice(index[0], 1);
				}

				table.removeSelections();
				jModelOrder.refresh();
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

			oModel.setProperty("/MAPVisible", true);
			oModel.setProperty("/MaterialVisible", false);
			oModel.setProperty("/EquipmentVisible", false);
		},

		insertMap: function (oEvent) {
			var oModel = this.getView().getModel(),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				operacao = oModelValueHelp.getProperty("/map/Operacao");

			if (operacao && operacao.replace(/\s+/g, '').length > 0) {
				var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");

				var obj = Object.assign({}, oModelValueHelp.getData().map);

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
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow08"));
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					this.closeDialog();
					// } else { // Existe na tabela e não esta editando o item
					// 	oModel.setProperty("/mapInputOperacaoState", "Error");
					// 	MessageToast.show("Esta operação já existe!");
					// }
				} else {
					jModelOrder.setProperty("/OrdemManutencaoToOrdemMap", [Object.assign({}, obj)]);
					this.clearDialogModel("map");
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow08"));
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					this.closeDialog();
				}
			} else {
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow07"));
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				oModel.setProperty("/mapInputOperacaoState", "Error");
			}
		},

		insertContinueMap: function (oEvent) {
			var oModel = this.getView().getModel(),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				operacao = oModelValueHelp.getProperty("/map/Operacao");

			if (operacao && operacao.replace(/\s+/g, '').length > 0) {
				var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated");

				var obj = Object.assign({}, oModelValueHelp.getData().map);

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
					jModelOrder.setProperty("/OrdemManutencaoToOrdemComponente", list);
					this.clearDialogModel("map");
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow08"));
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					// } else { // Existe na tabela e não esta editando o item
					// 	oModel.setProperty("/mapInputOperacaoState", "Error");
					// 	MessageToast.show("Esta operação já existe!");
					// }
				} else {
					jModelOrder.setProperty("/OrdemManutencaoToOrdemMap", [Object.assign({}, obj)]);
					this.clearDialogModel("map");
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow08"));
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				}
			} else {
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow07"));
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				oModel.setProperty("/mapInputOperacaoState", "Error");
			}
		},

		editMap: function (oEvent) {
			var oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				obj = Object.assign({}, oModelValueHelp.getData().map),
				sPath = oModelValueHelp.getProperty("/mapEdit");

			jModelOrder.setProperty(sPath, Object.assign({}, obj));
			this.clearDialogModel("map");
			this.closeDialog();
		},

		onDeleteMapButtonPressed: function (oEvent) {
			var jModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				list = jModelOrder.getProperty("/OrdemManutencaoToOrdemMap"),
				table = this.getView().byId("OrdemManutencaoToOrdemMapTable"),
				selectedSPath = table.getSelectedContextPaths(),
				row = {},
				index = -1;

			if (selectedSPath.length > 0) {
				for (var i = selectedSPath.length - 1; i >= 0; i--) {
					var regex = new RegExp("([0-9]+)");

					index = regex.exec(selectedSPath[i]);

					list.splice(index[0], 1);
				}

				table.removeSelections();
				jModelOrder.refresh();
			}
		},

		onEditMapButtonPressed: function (oEvent) {
			var sPath = oEvent.getSource().getEventingParent().getBindingContextPath(),
				oModel = this.getView().getModel(),
				oModelOrder = this.getView().getModel("jModelOrderMaintenanceCreated"),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				row = oModelOrder.getProperty(sPath);

			this.mapEdit = 0;

			if (row.Material && row.Material !== "") {
				oModel.setProperty("/auxTipoMap", 1);
				oModel.setProperty("/MaterialVisible", true);
				oModel.setProperty("/MAPVisible", false);
				oModel.setProperty("/EquipmentVisible", false);
			} else if (row.Equipamento && row.Equipamento !== "") {
				oModel.setProperty("/auxTipoMap", 2);
				oModel.setProperty("/EquipmentVisible", true);
				oModel.setProperty("/MAPVisible", false);
				oModel.setProperty("/MaterialVisible", false);
			} else {
				oModel.setProperty("/auxTipoMap", 0);
				oModel.setProperty("/MAPVisible", true);
				oModel.setProperty("/MaterialVisible", false);
				oModel.setProperty("/EquipmentVisible", false);
			}

			oModelValueHelp.setProperty("/map", Object.assign({}, row));
			oModelValueHelp.setProperty("/mapEdit", sPath);

			this.openDialog("map", "Edit");
		},

		validateMAPWithoutItem: function (oModelOrderDetail) {
			return oModelOrderDetail.getProperty("/OrdemManutencaoToOrdemMap").filter(function (map) {
				if (!map.Item || map.Item === "") {
					return true;
				}
			});
		},

		_updateMAP: function (order) {
			return new Promise(function (resolved, rejected) {
				var oModelECC = this.getView().getModel("oModelCockpitOM");

				if (order && order !== "0") {
					var sObjectPath = "/OrdemManutencaoSet('" + order + "')";

					oModelECC.read(sObjectPath, {
						method: "GET",
						urlParameters: {
							"$select": "OrdemManutencaoToOrdemMap",
							"$expand": "OrdemManutencaoToOrdemMap"
						},
						success: function (oData) {
							debugger
							var data = this._structureCleaner(oData);

							resolved(data);
						}.bind(this)
					});
				} else {
					rejected("0");
				}
			}.bind(this));
		},

		////// Materiais / Materials | Componentes / Components

		onAddComponentsButtonPressed: function () {
			this.openDialog("component");
		},

		addComponent: function (oEvent) {
			var oModel = this.getView().getModel(),
				oModelValueHelp = this.getView().getModel("oModelValueHelp"),
				operation = oModelValueHelp.getProperty("/component/Operacao");

			if (operation && operation.replace(/\s+/g, '').length > 0) {
				oModel.setProperty("/operacaoInputOperacaoState", "None");

				//Salvar toda a ordem!

				var user = sap.ushell.Container.getService("UserInfo").getUser(),
					oModelDetail = this.getView().getModel("jModelOrderMaintenanceCreated"),
					codOrder = oModelDetail.getProperty("/CodOrdem"),
					timestamp = new Date().getTime();

				var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
				var hash = (oCrossAppNavigator && oCrossAppNavigator.hrefForExternal({
					target: {
						semanticObject: "valescpcatalog",
						action: "Display"
					},
					params: {
						'/bs/plant1': "1058",
						'/bs/Ordem_Manutencao': codOrder,
						// '/bs/Centro': "1058",
						'/bs/Usuario_Solicitante': user.getEmail(),
						'/bs/Operacao': operation,
						'/bs/TIMESTAMP': timestamp
					}
				})) || "";

				hash = hash.replace(/%252F/g, "/");

				oCrossAppNavigator.toExternal({
					target: {
						shellHash: hash
					}
				});
			} else {
				oModel.setProperty("/operacaoInputOperacaoState", "Error");
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow09"));
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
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
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow10"));
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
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
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					this.getView().getModel("i18n").getResourceBundle().getText("MTSArquivo") + " " + sNomeArquivo + " " +
					this.getView().getModel("i18n").getResourceBundle().getText("MTSRemovidoComSucesso"));
				// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
			} catch (err) {
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("MessageBoxError03"), {
					// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
					details: err
				});
			}
		},

		onFilenameLengthExceed: function (oControlEvent) {
			// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
			MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow11"));
			// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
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
			// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
			MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow12"));
			// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
		},

		onFileUploadComplete: function (oEvent) {
			// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
			MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow13"));
			// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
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
			this[fragmentName] = sap.ui.xmlfragment("OrderMaintenance.OM-Cockpit-OrderMaintenance.view.fragments." + fragmentName + edit, this);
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

		validateOperation: function (list, codOperation, codSubOperation = "") {
			return list.findIndex(function (item) {
				return item.Operacao + item.SubOperacao === codOperation + codSubOperation;
			});
		},

		validateOperationOnOrditaion: function (list, codOperation, codSubOperation = "") {
			return list.findIndex(function (item) {
				return item.Operacao + item.OperacaoPredecessora === codOperation + codSubOperation;
			});
		},

		changeFilterOrderType: function () {
			var tipoOrdem = this.getView().getModel("jModelOrderMaintenanceCreated").getProperty("/TipoOrdem"),
				comboBox = sap.ui.getCore().byId("TipoAtividade");

			comboBox.getBinding("items").filter([new Filter("TipoOrdem", FilterOperator.EQ, tipoOrdem)]);
		},

		handleValueHelp: function (oEvent, nameValueHelp) {
			this._valueHelpDialog = sap.ui.xmlfragment("OrderMaintenance.OM-Cockpit-OrderMaintenance.view.fragments_fillOrderDetail." +
				nameValueHelp, this);
			this.getView().addDependent(this._valueHelpDialog);

			this.currentInputValueHelp = oEvent.getSource().getId();

			// open value help dialog filtered by the input value
			this._valueHelpDialog.open();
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

		_handleValueHelpSearch: function (oEvent, paramFilter1, paramFilter2) {
			var sValue = oEvent.getParameter("value"),
				aFilters;

			aFilters = new Filter({
				filters: [
					new Filter(paramFilter1, FilterOperator.Contains, sValue),
					new Filter(paramFilter2, FilterOperator.Contains, sValue)
				],
				and: false,
			});

			oEvent.getSource().getBinding("items").filter(aFilters);
		},

		_handleValueHelpSearchResponsible: function (oEvent, paramFilter1, paramFilter2) {
			var sValue = oEvent.getParameter("value"),
				aFilters;

			aFilters = new Filter({
				filters: [
					new Filter(paramFilter1, FilterOperator.Contains, sValue),
					new Filter(paramFilter2, FilterOperator.Contains, sValue.toLowerCase())
				],
				and: false,
			});

			oEvent.getSource().getBinding("items").filter(aFilters);
		},

		_handleValueHelpSearchReview: function (oEvent, paramFilter1, paramFilter2) {
			var sValue = oEvent.getParameter("value"),
				centroPlanejamento = this.getView().getModel("jModelOrderMaintenanceCreated").getProperty("/Centro"),
				aFilters = [new Filter("Centro", FilterOperator.EQ, centroPlanejamento)];

			aFilters.push(new Filter({
				filters: [
					new Filter(paramFilter1, FilterOperator.Contains, sValue.toLowerCase()),
					new Filter(paramFilter2, FilterOperator.Contains, sValue.toLowerCase())
				],
				and: false,
			}));

			oEvent.getSource().getBinding("items").filter(aFilters);
		},

		_handleValueHelpSelected: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem");
			if (oSelectedItem) {
				var oModel = this.getView().getModel("oModelValueHelp"),
					input = this.currentInputValueHelp;

				oModel.setProperty("/" + this.currentValueHelp + "/" + input, oSelectedItem.getTitle()); // ->   setProperty("/fragment/inputX", value)

				if (input === "Operacao") {
					oModel.setProperty("/" + this.currentValueHelp + "/Descricao", oSelectedItem.getDescription());
				}
			}
			oEvent.getSource().getBinding("items").filter([]);
		},

		_handleValueHelpSelectedResponsible: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem");
			if (oSelectedItem) {
				var oModel = this.getView().getModel("jModelOrderMaintenanceCreated"),
					input = this.currentInputValueHelp;

				oModel.setProperty("/CodResponsavel", oSelectedItem.getTitle());
				this.getView().getModel().setProperty("/Responsavel", oSelectedItem.getDescription());
			}
		},

		_handleValueHelpSelectedReview: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem");
			if (oSelectedItem) {
				var oModel = this.getView().getModel("jModelOrderMaintenanceCreated"),
					input = this.currentInputValueHelp;

				oModel.setProperty("/Revisao", oSelectedItem.getTitle());
				this.getView().getModel().setProperty("/Revisao", oSelectedItem.getDescription());
			}
		},

		_handleValueHelpSelectedUnity: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem");
			if (oSelectedItem) {
				var oModel = this.getView().getModel("oModelValueHelp");

				oModel.setProperty("/" + this.currentValueHelp + "/Unidade", oSelectedItem.getTitle());
				// oModel.setProperty("/" + this.currentValueHelp + "/UnidadeDesc", oSelectedItem.getDescription());
				// this.getView().getModel().setProperty("/Revisao", oSelectedItem.getDescription());
			}
		},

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

		_handleValueHelpSelectedOrdination: function (oEvent) {
			this._handleValueHelpSelected(oEvent);
			this.populateOperationDescriptionOrdination();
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

				oModel.setProperty("/MAPVisible", true);
				oModel.setProperty("/MaterialVisible", false);
				oModel.setProperty("/EquipmentVisible", false);
				break;
			case 1: // Material
				oModelValueHelp.setProperty("/map/MeioAuxiliar", "");
				oModelValueHelp.setProperty("/map/Equipamento", "");

				oModel.setProperty("/MaterialVisible", true);
				oModel.setProperty("/MAPVisible", false);
				oModel.setProperty("/EquipmentVisible", false);
				break;
			case 2: // Equipamento
				oModelValueHelp.setProperty("/map/MeioAuxiliar", "");
				oModelValueHelp.setProperty("/map/Material", "");
				oModelValueHelp.setProperty("/map/Centro", "");

				oModel.setProperty("/EquipmentVisible", true);
				oModel.setProperty("/MAPVisible", false);
				oModel.setProperty("/MaterialVisible", false);
				break;
			}
		},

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
				operation = oModel.getProperty("/ordination/Operacao"),
				order = oModel.getProperty("/ordination/CodOrdemSucessor"),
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

		wizardCompletedHandler: function () {
			this._oNavContainer.to(this._oWizardReviewPage);
		},

		handlePreviewCancel: function () {
			this._handleMessageBoxCancel(
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
				this.getView().getModel("i18n").getResourceBundle().getText("pergunta01"), "warning");
			// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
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
			this.getView().setBusy(true);
			this._wizard.setShowNextButton(false);

			this.countSteps += 1;

			if (this.countSteps >= 3) {
				var oModelOrderDetail = this.getView().getModel("jModelOrderMaintenanceCreated");

				if (this.validateMAPWithoutItem(oModelOrderDetail).length > 0) {
					this.getView().byId("OrdemManutencaoToOrdemMapTable").setBusy(true);
				}

				this.getView().getModel().setProperty("/showFooterFillOrderDetail", true);
			}

			this._submitChanges(true);
		},

		handleWizardSubmit: function () {
			this._handleMessageBoxSubmit(
				// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
				this.getView().getModel("i18n").getResourceBundle().getText("pergunta02"), "information");
			// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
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

		_submitChanges: function (stepSubmit) {
			var oModelECC = this.getView().getModel("oModelCockpitOM"),
				oModelNoteMaintenanceOfCreating = this.getView().getModel("jModelNoteMaintenanceOfCreating"),
				oModelOrderCreated = this.getView().getModel("jModelOrderMaintenanceCreated"),
				oModelOrderDetailCheckList = this.getView().getModel("jModelOrderMaintenanceDetailCheckList");

			// var oOrder = Object.assign({}, oModelOrderCreated.getData()),
			var oOrder = JSON.parse(JSON.stringify(oModelOrderCreated.getData())),
				oNote = oModelNoteMaintenanceOfCreating.getData();

			oOrder.DataInicioBase = this.formatter.inputDateFormatterToSubmit(oNote.DataInicioDesejado); // Transforma a data no padrão do ECC
			oOrder.DataConclusaoBase = this.formatter.inputDateFormatterToSubmit(oNote.DataConclusaoDesejado); // Transforma a data no padrão do ECC
			oOrder.DataNota = this.formatter.inputDateFormatterToSubmit(oNote.DataNota); // Transforma a data no padrão do ECC
			oOrder.DataConclusaoNota = this.formatter.inputDateFormatterToSubmit(oNote.DataConclusaoNota); // Transforma a data no padrão do ECC
			oOrder.OrdemManutencaoToOrdemOperacao = oOrder.OrdemManutencaoToOrdemOperacao && oOrder.OrdemManutencaoToOrdemOperacao.length > 0 ?
				this.convertData(oOrder.OrdemManutencaoToOrdemOperacao, oOrder.CodOrdem) : []; // Se a lista estiver vazia, envio apenas um objeto vazio na lista.
			// oOrder.OrdemManutencaoToOrdemMap = oOrder.OrdemManutencaoToOrdemMap && oOrder.OrdemManutencaoToOrdemMap.length > 0 ? this.removeUnityDesc(oOrder.OrdemManutencaoToOrdemMap) : []; // Se a lista estiver vazia, envio apenas um objeto vazio na lista.
			oOrder.OrdemManutencaoToOrdemMap = oOrder.OrdemManutencaoToOrdemMap && oOrder.OrdemManutencaoToOrdemMap.length > 0 ? oOrder.OrdemManutencaoToOrdemMap : []; // Se a lista estiver vazia, envio apenas um objeto vazio na lista.
			oOrder.OrdemManutencaoToOrdemComponente = oOrder.OrdemManutencaoToOrdemComponente && oOrder.OrdemManutencaoToOrdemComponente.length >
				0 ? oOrder.OrdemManutencaoToOrdemComponente : []; // Se a lista estiver vazia, envio apenas um objeto vazio na lista.
			oOrder.OrdemManutencaoToOrdemOrdenacao = oOrder.OrdemManutencaoToOrdemOrdenacao && oOrder.OrdemManutencaoToOrdemOrdenacao.length >
				0 ? this.changeCodOrdem(oOrder.OrdemManutencaoToOrdemOrdenacao, oOrder.CodOrdem) : []; // Se a lista estiver vazia, envio apenas um objeto vazio na lista.

			if (!oOrder.CodResponsavel || oOrder.CodResponsavel === "" || parseInt(oOrder.CodResponsavel) === 0) {
				delete oOrder.CodResponsavel;
			}

			delete oOrder.StatusSistema; // Remove do objeto o Status de Sistema, pois a entidade não esta preparada para receber um string maior que 5 letras e não irá 
			delete oOrder.StatusUsuario;

			var checkList = oModelOrderDetailCheckList.getData();

			if (!(Object.keys(checkList).length === 0 && checkList.constructor === Object)) {
				var checklist = this._structureCleanerCheckList(checkList);
				checklist.CodOrdem = oOrder.CodOrdem;
				oOrder.OrdemManutencaoToOrdemChecklist = checklist;
			} else {
				oOrder.OrdemManutencaoToOrdemChecklist = {
					"CodOrdem": oOrder.CodOrdem
				};
			}

			if (oOrder.OrdemManutencaoToOrdemOperacao.length === 0) {
				delete oOrder.OrdemManutencaoToOrdemOperacao;
			}
			if (oOrder.OrdemManutencaoToOrdemMap.length === 0) {
				delete oOrder.OrdemManutencaoToOrdemMap;
			}
			if (oOrder.OrdemManutencaoToOrdemComponente.length === 0) {
				delete oOrder.OrdemManutencaoToOrdemComponente;
			}
			if (oOrder.OrdemManutencaoToOrdemOrdenacao.length === 0) {
				delete oOrder.OrdemManutencaoToOrdemOrdenacao;
			}
			
			//Inicio - Clayton Pereira (C0634188) - 24/09/2021 - GAP45
			//Rotina do cenário de sucesso no setOrdem movida para função a parte, para ser usada também no cenário de erro se necessário
			function setOrdemManutencao (that) {
				if (!stepSubmit) { // Ordem gravada na revisão dos dados da Ordem.
					that.setOrderFlow("X", "X"); // Salva em uma tabela Z qual operação o usuário usou para chegar até aqui. Exemplo: Sugestão do Machine Learning, seleção de lista de Grupo de Tarefas e etc.

					var oNextUIState;
					var note = that.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CodNota");

					that._navBackToStep(0); // Fecha a tela de review

					that.getOwnerComponent().getHelper().then(function (oHelper) {
						oNextUIState = oHelper.getNextUIState(1);
						that.oRouter.navTo("RouteDetailOrderMaintenance", {
							layout: oNextUIState.layout,
							orderMaintenance: oOrder.CodOrdem
						});
					}.bind(that));

					MessageToast.show(
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
						that.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow14"));
					// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
				} else { // Ordem salva automaticamente
					MessageToast.show(
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
						that.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow15"));
					// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.

					if (that.countSteps >= 3) {
						var oModelOrderDetail = that.getView().getModel("jModelOrderMaintenanceCreated");

						if (that.validateMAPWithoutItem(oModelOrderDetail).length > 0) {
							that.getView().byId("OrdemManutencaoToOrdemMapTable").setBusy(true);
							var codOrdem = oModelOrderDetail.getProperty("/CodOrdem");

							var promise = that._updateMAP(codOrdem);

							var oThat = {
								"this": that,
								"oModelOrderDetail": oModelOrderDetail
							};

							promise.then(function (param) {
								that.oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemMap", param.OrdemManutencaoToOrdemMap);
								that.that.getView().byId("OrdemManutencaoToOrdemMapTable").setBusy(false);
							}.bind(oThat), function (param) {
								that.getView().setBusy(false);
							}.bind(that));
						} else {
							that.getView().byId("OrdemManutencaoToOrdemMapTable").setBusy(false);
						}
					}
				}

				if (that.countSteps === 1) {
					that.auxSaveComplete = true; // Auxiliar que representa quando a requisição da ordem esta completa, para não liberar o botão da próxima etapa antes da hora ao selecionar uma Condição de instalação

					var orderModel = that.getView().getModel("jModelOrderMaintenanceCreated");

					if (orderModel.getProperty("/CondicaoInstalacao").length > 0) {
						that._wizard.setShowNextButton(true);
					} else {
						that._wizard.setShowNextButton(false);
					}
				} else {
					that._wizard.setShowNextButton(true);
				}

				that.getView().setBusy(false);
			};
			//Fim - Clayton Pereira (C0634188) - 24/09/2021 - GAP45

			oModelECC.create("/OrdemManutencaoSet", oOrder, {
				success: function (oData, response) {
					//Inicio - Clayton Pereira (C0634188) - 24/09/2021 - GAP45
					setOrdemManutencao(this);
					/*if (!stepSubmit) { // Ordem gravada na revisão dos dados da Ordem.
						this.setOrderFlow("X", "X"); // Salva em uma tabela Z qual operação o usuário usou para chegar até aqui. Exemplo: Sugestão do Machine Learning, seleção de lista de Grupo de Tarefas e etc.

						var oNextUIState;
						var note = this.getView().getModel("jModelNoteMaintenanceOfCreating").getProperty("/CodNota");

						this._navBackToStep(0); // Fecha a tela de review

						this.getOwnerComponent().getHelper().then(function (oHelper) {
							oNextUIState = oHelper.getNextUIState(1);
							this.oRouter.navTo("RouteDetailOrderMaintenance", {
								layout: oNextUIState.layout,
								orderMaintenance: oOrder.CodOrdem
							});
						}.bind(this));

						MessageToast.show(
							// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
							this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow14"));
							// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
					} else { // Ordem salva automaticamente
						MessageToast.show(
							// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
							this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow15"));
							// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.

						if (this.countSteps >= 3) {
							var oModelOrderDetail = this.getView().getModel("jModelOrderMaintenanceCreated");

							if (this.validateMAPWithoutItem(oModelOrderDetail).length > 0) {
								this.getView().byId("OrdemManutencaoToOrdemMapTable").setBusy(true);
								var codOrdem = oModelOrderDetail.getProperty("/CodOrdem");

								var promise = this._updateMAP(codOrdem);

								var that = {
									"this": this,
									"oModelOrderDetail": oModelOrderDetail
								};

								promise.then(function (param) {
									this.oModelOrderDetail.setProperty("/OrdemManutencaoToOrdemMap", param.OrdemManutencaoToOrdemMap);
									this.this.getView().byId("OrdemManutencaoToOrdemMapTable").setBusy(false);
								}.bind(that), function (param) {
									this.getView().setBusy(false);
								}.bind(this));
							} else {
								this.getView().byId("OrdemManutencaoToOrdemMapTable").setBusy(false);
							}
						}
					}

					if (this.countSteps === 1) {
						this.auxSaveComplete = true; // Auxiliar que representa quando a requisição da ordem esta completa, para não liberar o botão da próxima etapa antes da hora ao selecionar uma Condição de instalação
						
						var orderModel = this.getView().getModel("jModelOrderMaintenanceCreated");
						
						if (orderModel.getProperty("/CondicaoInstalacao").length > 0) {
							this._wizard.setShowNextButton(true);
						} else {
							this._wizard.setShowNextButton(false);
						}
					} else {
						this._wizard.setShowNextButton(true);
					}
					
					this.getView().setBusy(false);*/
					//Fim - Clayton Pereira (C0634188) - 24/09/2021 - GAP45
				}.bind(this),
				error: function (response) {
					if (response && response.responseText && response.responseText.indexOf("<") < 0 && response.responseText.indexOf(">") < 0) {
						var objResponse = JSON.parse(response.responseText);

						if (!stepSubmit && objResponse.error.message.values) {
							MessageBox.error(objResponse.error.message.value);
						} else if (objResponse.error.message.value) {
							//Inicio - Clayton Pereira (C0634188) - 24/09/2021 - GAP45
							//Valida se houve mensagem de retorno de advertencia para o GAP45 - Data de Necessidade dos componentes
							if(objResponse.error.message.value.indexOf("zovpm_w331_") >= 0){
								objResponse.error.message.value = objResponse.error.message.value.replace("zovpm_w331_", "");
								objResponse.error.message.value = objResponse.error.message.value.replaceAll("&", "\n");
								MessageBox.warning(objResponse.error.message.value);
								//Neste cenário, por ser apenas uma mensagem de advertência, realiza o processamento do cenário de sucesso
								setOrdemManutencao(this);
								//Desconsidera o restante do cenário pois não é de fato um erro
								return;
							}
							//Fim - Clayton Pereira (C0634188) - 24/09/2021 - GAP45
							MessageBox.error(
								// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
								this.getView().getModel("i18n").getResourceBundle().getText("MessageBoxError04") + " " + objResponse.error.message.value);
							// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
						} else {
							MessageBox.error(
								// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
								this.getView().getModel("i18n").getResourceBundle().getText("MessageBoxError04"));
							// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
						}
					} else {
						MessageBox.error(
							// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
							this.getView().getModel("i18n").getResourceBundle().getText("MessageBoxError04"));
						// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
					}

					if (this.countSteps === 1) {
						this.auxSaveComplete = true; // Auxiliar que representa quando a requisição da ordem esta completa, para não liberar o botão da próxima etapa antes da hora ao selecionar uma Condição de instalação
						var orderModel = this.getView().getModel("jModelOrderMaintenanceCreated");

						if (orderModel.getProperty("/CondicaoInstalacao").length > 0) {
							this._wizard.setShowNextButton(true);
						} else {
							var oModel = this.getView().getModel();

							oModel.setProperty("/CondicaoInstalacaoState", "Error");
							oModel.setProperty("/CondicaoInstalacaoStateText",
								// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
								this.getView().getModel("i18n").getResourceBundle().getText("campoObrigatorio"));
							// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
							MessageToast.show(
								// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
								this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow16"));
							// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.

							this._wizard.setShowNextButton(false);
						}
					} else {
						this._wizard.setShowNextButton(true);
					}

					this.getView().setBusy(false);
				}.bind(this)
			});
		},

		convertData: function (array, CodOrdem) {
			return array.map(function (item) {
				item.DataHoraRestricaoInicio = this.formatter.inputDateTimeFormatterToSubmit(item.DataHoraRestricaoInicio);
				item.DataHoraRestricaoFim = this.formatter.inputDateTimeFormatterToSubmit(item.DataHoraRestricaoFim);
				item.CodOrdem = CodOrdem;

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

			if (
				oData.OrdemManutencaoToOrdemOperacao === undefined ||
				oData.OrdemManutencaoToOrdemOperacao.length === 0 ||
				oData.OrdemManutencaoToOrdemOperacao.results.length === 0) {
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
			if (this.countSteps === 1 && this.auxSaveComplete) {
				this._wizard.setShowNextButton(true);
			}
		},

		handleWizardCancel: function () {
			var orderModel = this.getView().getModel("jModelOrderMaintenanceCreated");
			var oModel = this.getView().getModel();

			if (orderModel.getProperty("/CondicaoInstalacao").length > 0) {
				oModel.setProperty("/CondicaoInstalacaoState", "None");
				oModel.setProperty("/CondicaoInstalacaoStateText", "");

				var sNextLayout,
					oModel = this.getView().getModel(),
					order = this.getView().getModel("jModelOrderMaintenanceCreated").getProperty("/CodOrdem");

				sNextLayout = oModel.getProperty("/actionButtonsInfo/endColumn/closeColumn");

				this.oRouter.navTo("RouteDetailOrderMaintenance", {
					layout: sNextLayout,
					orderMaintenance: order
				});
			} else {
				oModel.setProperty("/CondicaoInstalacaoState", "Error");
				oModel.setProperty("/CondicaoInstalacaoStateText",
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
					this.getView().getModel("i18n").getResourceBundle().getText("campoObrigatorio"));
				// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
				MessageToast.show(
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
					this.getView().getModel("i18n").getResourceBundle().getText("MessageToastShow16"));
				// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequalção de texto i18n.
			}

		},
		// Início - 22.02.2021 - Raphael Barros () - recuperação de valores de checklist do backend
		fillChecklist: function () {
			var oFilter = [];
			var context = this;
			var oModelchecklistParams;
			var oModel = this.getOwnerComponent().getModel("oModelCockpitOM_BWHANA");
			var checklistParams = {
				Equipments: [],
				Scaffolding: [],
				Resources: [],
				Service: [],
				Condition: []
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

						for (var i = 0; i < oData.results.length; i++) {
							checklistParamsAux = {};
							checklistParamsAux.text = oData.results[i].DESC_ITEM;
							switch (oData.results[i].ITEM_CHECK) {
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
	});
});