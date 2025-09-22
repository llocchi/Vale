sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"./Base",
	"sap/ui/core/mvc/Controller",
	"./Formatter",
	"sap/m/MessageToast",
	"sap/m/MessageBox",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/m/Token",
	"sap/ui/core/Fragment"
], function (JSONModel, Base, Controller, Formatter, MessageToast, MessageBox, Filter, FilterOperator, Token, Fragment) {
	"use strict";

	return Base.extend("NoteMaintenance.OM-Cockpit-NoteMaintenance.controller.List", {
		formatter: Formatter,

		onInit: function () {
			this.oOwnerComponent = this.getOwnerComponent();

			this.oRouter = this.oOwnerComponent.getRouter();
			this.oModel = this.oOwnerComponent.getModel();
  
			var jModelButtons = new JSONModel();
			this.getView().setModel(jModelButtons, "jModelButtons");
			var oModelButtons = this.getView().getModel("jModelButtons");
			oModelButtons.setData({
				"btnAcceptId": "acceptDetailButton",
				"btnRejectId": "rejectDetailButton",
				"btnAccessId": "accessDetailButton",
				"btnCreateId": "createDetailButton",
				"btnAssociateId": "associateDetailButton"
			});

			// var oModel = new JSONModel();
			// this.oOwnerComponent.setModel(oModel, "NoteMaintenanceDetail");

			this.oRouter.getRoute("RouteDetailNoteMaintenance").attachPatternMatched(this._onNoteMaintenanceMatched, this);
			this.oRouter.getRoute("RouteDetailNoteMaintenanceFillOrderDetail").attachPatternMatched(this._onNoteMaintenanceDetailFillOrderDetailMatched, this);
		},

		_onNoteMaintenanceMatched: function (oEvent) {
			this.getView().setBusy(true);
			this._noteMaintenance = oEvent.getParameter("arguments").noteMaintenance || this.noteMaintenance || "0";

			// Inicio - Raphael Barros - 22.12.2020 - Consumo de serviços apenas na abertura do detalhe
			var oListItemPress = sap.ui.getCore().getModel("ListItemPress");
			if (oListItemPress) {
				var listItemPress = oListItemPress.getData();
				if (listItemPress) {
					this._getNoteMaintenanceMatchedByCod(this._noteMaintenance);
				} else {
					this.getView().setBusy(false);
				}
				oListItemPress.setData(null);
			} else {
				this.getView().setBusy(false);
			}
			//this._getNoteMaintenanceMatchedByCod(this._noteMaintenance);
			// Fim - Raphael Barros - 22.12.2020 - Consumo de serviços apenas na abertura do detalhe
		},
		
		_onNoteMaintenanceDetailFillOrderDetailMatched: function (oEvent) {
			this.getView().setBusy(true);
			var params = oEvent.getParameter("arguments");
			
			this._getNoteMaintenanceMatchedByCod(params.noteMaintenance);
		},

		_getNoteMaintenanceMatchedByCod: function (noteMaintenance) {
			if (noteMaintenance !== "0") {
				var oModelHANA = this.getView().getModel("oModelCockpitOM_BWHANA");
				var oModelECC = this.getView().getModel("oModelCockpitOM");

				// Inicio - Marcell Abreu - 22/01/2020 - Adequação do padrão de navegação considerando o idioma
				var str = noteMaintenance;
				var regExp = /CodNota=([^&]*)/;
				var matches = regExp.exec(str);
				var noteHana = noteMaintenance;
				var noteEcc = 0;
				var serviceLanguage = this.getLanguageServices();

				if (matches) {
					var note = matches[1].replaceAll("'", "");
					this._noteMaintenance = parseInt(note);
					// Inicio - Ricardo Ferreira (C0622403) - 16/08/2021 - Nota ao rejeitar sem formatação
					this._noteCode = this._noteMaintenance;
					// Fim - Ricardo Ferreira (C0622403) - 16/08/2021 - Nota ao rejeitar sem formatação
					noteEcc = matches[1];
				} else {
					noteHana = "Language='" + serviceLanguage + "', CodNota='" + noteMaintenance + "'";
					noteEcc = "'" + noteMaintenance + "'";
				}
				//var sObjectPathHANA = "/NotaManutencaoDetalheSet('" + noteMaintenance + "')";
				var sObjectPathHANA = "/NotaManutencaoDetalheSetT(" + noteHana + ")";
				//var sObjectPathECC = "/NotaManutencaoSet('" + noteMaintenance + "')";
			
				var sObjectPathECC = "/NotaManutencaoSet(" + noteEcc + ")";
				// Fim - Marcell Abreu - 22/01/2020 - Adequação do padrão de navegação considerando o idioma
            	//Inicio - 25/02/2022 - Ricardo Ferreira - Apresentação do anexo
                 this._expandBusyOnOff(true);

				//Início - Ricardo Ferreira (C0622403) - 12/05/2022 - Gap163 - Visualização do checklist.
				//var promiseGetNoteMaintenanceECC = this.promiseGetNoteMaintenance(oModelECC, sObjectPathECC);
				var promiseGetNoteMaintenanceECC = this.promiseGetNoteMaintenance(oModelECC, sObjectPathECC, {
					"$expand": "NotaManutencaoToNotaTipoOrdem, NotaManutencaoToNotaAnexo"
				});
				//Fim - Ricardo Ferreira (C0622403) - 12/05/2022 - Gap163 - Visualização do checklist.
					//Fim - 25/02/2022 - Ricardo Ferreira - Apresentação do anexo
				var promiseGetNoteMaintenanceHANA = this.promiseGetNoteMaintenance(oModelHANA, sObjectPathHANA);

				Promise.all([promiseGetNoteMaintenanceECC, promiseGetNoteMaintenanceHANA]).then(function (arrayObjct) {
					var oViewModel = new JSONModel(arrayObjct[1]);

					//Trocando alguns campos para as informações do ECC. Pois são propriedades que podem serem alteradas no backend e para não haver demora na atualização dos dados no Hana, já são pegas diretamente no ECC
					oViewModel.setProperty("/TipoNota", arrayObjct[0].TipoNota);
					oViewModel.setProperty("/TxtStatusSistema", arrayObjct[0].StatusSistema.replaceAll("-", " "));
					oViewModel.setProperty("/TxtStatusUsuario", arrayObjct[0].StatusUsuario.replaceAll("-", " "));
					oViewModel.setProperty("/CodNota", arrayObjct[0].CodNota);
					oViewModel.setProperty("/OrdemNumero", arrayObjct[0].CodOrdem);
					
					// Inicio - Ricardo Magno - C0622403 - 26/04/2022 - Bloquear campo TipoOrdem se estiver preenchido 
					oViewModel.setProperty("/TipoOrdem", arrayObjct[0].TipoOrdem);
					// Fim - Ricardo Magno - C0622403 - 26/04/2022 - Bloquear campo TipoOrdem se estiver preenchido 
					
					// Inicio - Ricardo Ferreira - C0622403 - 05/05/2022 - Necessita de checklist - GAP163
					oViewModel.setProperty("/NecessitaChecklist", arrayObjct[0].NecessitaChecklist);
					oViewModel.setProperty("/OrdAtrib", arrayObjct[0].OrdAtrib);
					oViewModel.setProperty("/SistemaEsp", arrayObjct[0].SistemaEsp);
					oViewModel.setProperty("/oDataNota", arrayObjct[0].DataNota);
					oViewModel.setProperty("/oDataNotaQmdat", arrayObjct[0].DataNotaQmdat);
					oViewModel.setProperty("/oDataConclusaoDesejado", arrayObjct[0].DataConclusaoDesejado);

					// Fim - Ricardo Ferreira - C0622403 - 05/05/2022 - Necessita de checklist - GAP163
					
					this.getView().setModel(oViewModel, "NoteMaintenanceDetail");
					this.getOwnerComponent().setModel(oViewModel, "NoteMaintenanceDetail");

					//Início - Ricardo Ferreira (C0622403) - 12/05/2022 - Gap163 - Visualização do checklist.
					this._getExpandFromNoteMaintenanceByCod(arrayObjct[0], oViewModel);
					//Fim - Ricardo Ferreira (C0622403) - 12/05/2022 - Gap163 - Visualização do checklist.
					
					/* Raphael Barros - C0615451 - Inicio em 09.06.2020 - Identificador de risco no header do detalhe */
					this.setRiskIndicator();
					/* Raphael Barros - C0615451 - Fim em 09.06.2020 - Identificador de risco no header do detalhe */

					this.validateAssociatedOrder(arrayObjct[0]);
                	//Inicio - 25/02/2022 - Ricardo Ferreira - Apresentação do anexo
					this._getExpandFromNoteMaintenanceByCod(arrayObjct[0], oViewModel);
					//Fim - 25/02/2022 - Ricardo Ferreira - Apresentação do anexo
					this.getView().setBusy(false);
					 this._expandBusyOnOff(false);					
				}.bind(this));
			} else {
				this.getView().setBusy(false);
			}
		},
		
		//Início - Ricardo Ferreira (C0622403) - 12/05/2022 - Gap163 - Visualização do checklist.
		promiseGetNoteMaintenance: function (oModel, sObjectPath, urlParameters) {
			return new Promise(function (resolved, rejected) {
				oModel.read(sObjectPath, {
					method: "GET",
					urlParameters: urlParameters,
					success: function (oData) {
						resolved(oData);
					}.bind(this),
					error: function (response) {
						rejected("");
					}
				}, this);
			}.bind(this));
		},
		//Fim - Ricardo Ferreira (C0622403) - 12/05/2022 - Gap163 - Visualização do checklist.

		validateAssociatedOrder: function (oNote) {
			var oModel = this.getView().getModel();
			// if (oNote.OrdemNumero.length > 0) {
			if (oNote.CodOrdem.length > 0) {
				oModel.setProperty("/visibleAssociatedOrder", false);
			} else {
				oModel.setProperty("/visibleAssociatedOrder", true);
			}
		},

		/* View Order Button */
		onViewOrderPress: function () {
			this.getView().setBusy(true);

			var oModelECC = this._getModelECC(),
				oModelNoteDetail = this.getView().getModel("NoteMaintenanceDetail"),
				codOrdem = oModelNoteDetail.getProperty("/OrdemNumero"),
				// codOrdem = oModelNoteDetail.getProperty("/CodOrdem"),
				sPath = "/OrdemParamGravacaoSet('" + codOrdem + "')";

			var filter = [new Filter("CodOrdem", FilterOperator.EQ, codOrdem)];
			oModelECC.read("/OrdemParamGravacaoSet", {
				method: "GET",
				filters: filter,
				success: function (oData) {
					oData = oData.results[0];
					this.getView().setBusy(false);
					if (oData === undefined) { // Ordem criada fora do portal CockpitOM, por isso não consta na tabela Z.
						this.navToOrderDetailOnViewOrderPress(codOrdem);
					} else if (oData.AcaoGravada === "") { // Não passou da criação da ordem
						this.navToCreateOrderOnViewOrderPress(codOrdem);
					} else if (oData.AcaoGravada !== "" && oData.AcaoFinalizada === "") { // Passou da criação selecionando uma ordem, aceitando alguma sugestão ou recusando.
						this.navToFillOrderDetailOnViewOrderPress(codOrdem);
					} else if (oData.AcaoGravada !== "" && oData.AcaoFinalizada !== "") { // Passou da criação revisando os dados e clicando em salvar, a partir da revisão.
						this.navToOrderDetailOnViewOrderPress(codOrdem);
					}
				}.bind(this),
				error: function () {
					// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
					MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxError01"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
					this.getView().setBusy(false);
				}.bind(this)
			}, this);
		},

		navToCreateOrderOnViewOrderPress: function (codOrdem) {
			var oModelECC = this._getModelECC(),
				sPath = "/OrdemManutencaoSet('" + codOrdem + "')",
				oNextUIState = "";

			oModelECC.read(sPath, {
				method: "GET",
				success: function (oData) {
					this.getView().getModel("jModelOrderMaintenanceCreated").setData(oData);
					
					this.getOwnerComponent().getHelper().then(function (oHelper) {
						oNextUIState = oHelper.getNextUIState(3);
						this.oRouter.navTo("RouteCreateOrder", {
							layout: oNextUIState.layout,
							note: this._noteMaintenance
						});
					}.bind(this));
				}.bind(this),
				error: function () {

				}.bind(this)
			}, this);
		},

		navToFillOrderDetailOnViewOrderPress: function (codOrdem) {
			var oModelECC = this._getModelECC(),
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

		navToOrderDetailOnViewOrderPress: function (codOrdem) {
			var oNextUIState;

			this.getOwnerComponent().getHelper().then(function (oHelper) {
				oNextUIState = oHelper.getNextUIState(3);
				this.oRouter.navTo("RouteOrderDetailDetailView", {
					layout: oNextUIState.layout,
					orderMaintenance: codOrdem,
					noteMaintenance: this._noteMaintenance
				});
			}.bind(this));
		},

		/* Associate Button */
		onAssociatePress: function () {
			var note = this._noteMaintenance,
				oNextUIState;

			this.getOwnerComponent().getHelper().then(function (oHelper) {
				oNextUIState = oHelper.getNextUIState(2);
				this.oRouter.navTo("RouteOrderList", {
					layout: oNextUIState.layout,
					noteMaintenance: note
				});
			}.bind(this));
		},

		/* Create Button */
		onCreatePress: function (oEvent) {
        	// Inicio - Ricardo Ferreira - C0622403 - 05/05/2022 - Necessita de checklist - GAP163
			if(this.getView().getModel("NoteMaintenanceDetail").getData().NecessitaChecklist && this.getView().getModel("NoteMaintenanceDetail").getData().TipoOrdem === ""){
				MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxErrorNeedChecklist"));
			}else{
            // Fim - Ricardo Ferreira - C0622403 - 05/05/2022 - Necessita de checklist - GAP163
				// Início - Gabriel Aquino (C0621885) - 24/11/2021 - Pop up de confirmação caso o Equipamento ou Local de Instalação escolhido seja um ativo crítico.	
				// Verifica se é Ativo Crítico.
				if (this.getView().getModel("NoteMaintenanceDetail").getData().AtivoCritico === "X") {
					// Pop up de confirmação de Ativo Crítico.
					MessageBox.confirm((this.getView().getModel("i18n").getResourceBundle().getText("msgBoxConfirm")), {
						actions: [MessageBox.Action.YES, MessageBox.Action.NO],
						emphasizedAction: MessageBox.Action.YES,
	
						onClose: function (sAction) {
							//	Opção 1: SIM
							//	Se SIM, seguir com a criação.
							if (sAction === MessageBox.Action.YES) {
								var noteCode = this._noteMaintenance;
								this.getView().getModel().setProperty("/noteCode", noteCode);
								// Inicio - Ricardo Magno - C0622403 - 26/04/2022 - Bloquear campo TipoOrdem se estiver preenchido 
								this.getView().getModel().setProperty("/CreateOrderType", this.getView().getModel("NoteMaintenanceDetail").getData().TipoOrdem);
								// Fim - Ricardo Magno - C0622403 - 26/04/2022 - Bloquear campo TipoOrdem se estiver preenchido 
	
								if (!this.createDialog) {
									this.createDialog = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments.createDialog", this);
									this.getView().addDependent(this.createDialog);
								}
								jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this.createDialog);
								this.createDialog.open();
							}
						}.bind(this)
					});
					//	Opção 2: NÃO
					//	Se NÃO, não faz nada.
					// Se não for Ativo Crítico, segue com a criação.
				} else {
					// Fim - Gabriel Aquino (C0621885) - 24/11/2021 - Pop up de confirmação caso o Equipamento ou Local de Instalação escolhido seja um ativo crítico.	
					var noteCode = this._noteMaintenance;
					this.getView().getModel().setProperty("/noteCode", noteCode);
					// Inicio - Ricardo Magno - C0622403 - 26/04/2022 - Bloquear campo TipoOrdem se estiver preenchido 
					this.getView().getModel().setProperty("/CreateOrderType", this.getView().getModel("NoteMaintenanceDetail").getData().TipoOrdem);
					// Fim - Ricardo Magno - C0622403 - 26/04/2022 - Bloquear campo TipoOrdem se estiver preenchido 
	
					if (!this.createDialog) {
						this.createDialog = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments.createDialog", this);
						this.getView().addDependent(this.createDialog);
					}
	
					jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this.createDialog);
					this.createDialog.open();
				// Inicio - Ricardo Ferreira - C0622403 - 05/05/2022 - Necessita de checklist - GAP163
                }
                // Fim - Ricardo Ferreira - C0622403 - 05/05/2022 - Necessita de checklist - GAP163
			
			}
		},

		onTypePress: function (oEvent, entity) {
			this.inputId = oEvent.getSource().getId();
			var fragmentName = this._refineId(this.inputId),
				input = oEvent.getSource();

			var dialogName = this._getFragmentName(fragmentName),
				oModel = this.getView().getModel();

			oModel.setProperty("/currentOpenDialog", dialogName);

			this[dialogName] = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments_filter." + fragmentName, this);
			this.getView().addDependent(this[dialogName]);
			jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this[dialogName]);

			this._buildDialogTable(dialogName, entity);

			this[dialogName].update();
			this.setTokens(input.getTokens(), entity, dialogName, fragmentName);
			this[dialogName].open();
		},
		
		handleValueHelpWorkCenter: function (oEvent, nameValueHelp) {
			Fragment.load({
				name: "NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments." + nameValueHelp,
				controller: this
			}).then(function (oFragment) {
				var centroCentroTrabalho = this.getView().getModel("NoteMaintenanceDetail").getProperty("/CentroCentroTrabalho");
				var serviceLanguage = this.getLanguageServices();
				
				this._oValueHelpDialog = oFragment;
				this.getView().addDependent(this._oValueHelpDialog);
				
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
		
		_handleValueHelpSearchWorkCenter: function (oEvent, paramFilter1, paramFilter2 = "") {
			var sValue = oEvent.getParameter("value"),
				centroCentroTrabalho = this.getView().getModel("NoteMaintenanceDetail").getProperty("/CentroCentroTrabalho"),
				serviceLanguage = this.getLanguageServices(),
				aFilters;

			aFilters = new Filter({
				filters: [
					new Filter(paramFilter1, FilterOperator.Contains, sValue),
					new Filter(paramFilter1, FilterOperator.Contains, sValue.toUpperCase())
				],
				and: false,
			});
			
			if (paramFilter2 !== "") {
				aFilters.aFilters.push(new Filter(paramFilter2, FilterOperator.Contains, sValue)),
				aFilters.aFilters.push(new Filter(paramFilter2, FilterOperator.Contains, sValue.toUpperCase()))
			}
			
			aFilters = new Filter ({
				filters: [
					new Filter("Language", FilterOperator.EQ, serviceLanguage),
					new Filter("Centro", FilterOperator.EQ, centroCentroTrabalho),
					aFilters
				],
				and: true,
			});

			oEvent.getSource().getBinding("items").filter(aFilters);
		},
		
		_handleValueHelpSelected: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem");
			
			if (oSelectedItem) {
				var oModel = this.getView().getModel();

				oModel.setProperty("/CentroTrabalhoOparacao0010", oSelectedItem.getTitle());
			}
			
			oEvent.getSource().getBinding("items").filter([]);
		},

		createOrder: function (oEvent) {
			this.createDialog.setBusy(true);
			var oModel = this.getView().getModel(),
				tipoAtividade = oModel.getProperty("/CreateActivityType") === undefined ? "" : oModel.getProperty("/CreateActivityType"),
				tipoOrdem = oModel.getProperty("/CreateOrderType") === undefined ? "" : oModel.getProperty("/CreateOrderType"),
				centroTrabalhoOperacao0010 = oModel.getProperty("/CentroTrabalhoOparacao0010") === undefined ? "" : oModel.getProperty("/CentroTrabalhoOparacao0010");

			if (tipoAtividade.length > 0 && tipoOrdem.length > 0 && centroTrabalhoOperacao0010.length > 0) {
				var oModelECC = this._getModelECC(),
					note = this._noteMaintenance,
					oNextUIState = "";

				oModelECC.callFunction("/CriarOrdem", {
					"method": "POST",
					urlParameters: {
						"CodNota": note,
						"TipoAtividade": tipoAtividade,
						"TipoOrdem": tipoOrdem,
						"CentroTrabalho": centroTrabalhoOperacao0010
					},
					success: function (oData, response) { // callback function for success
						this.setOrderFlow(oData.CodOrdem, "", "");

						this.createDialog.setBusy(false);

						// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgToastShow"));
						// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
						this.createDialog.close();

						this.clearCreateDialog();

						this.getView().getModel("jModelOrderMaintenanceCreated").setData(oData);

						this._getNoteMaintenanceMatchedByCod(note); // Atualiza o detalhe da nota

						this.getOwnerComponent().getHelper().then(function (oHelper) {
							oNextUIState = oHelper.getNextUIState(3);
							this.oRouter.navTo("RouteCreateOrder", {
								layout: oNextUIState.layout,
								note: this._noteMaintenance
							});
						}.bind(this));
					}.bind(this),
					error: function (response) { // callback function for error
						var objResponse = JSON.parse(response.responseText);

						this.createDialog.setBusy(false);
						this.getView().setBusy(false);

						MessageBox.error(objResponse.error.message.value);
					}.bind(this)
				});
			} else {
				if (tipoAtividade.length === 0) {
					this.createDialog.setBusy(false);
					oModel.setProperty("/tipoAtividadeState", sap.ui.core.ValueState.Error);
					oModel.setProperty("/tipoAtividadeText",
						// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						this.getView().getModel("i18n").getResourceBundle().getText("msgFav01"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				}
				if (tipoOrdem.length === 0) {
					this.createDialog.setBusy(false);
					oModel.setProperty("/tipoOrdemState", sap.ui.core.ValueState.Error);
					oModel.setProperty("/tipoOrdemText",
						// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						this.getView().getModel("i18n").getResourceBundle().getText("msgFav02"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				}
				if (centroTrabalhoOperacao0010.length === 0) {
					this.createDialog.setBusy(false);
					oModel.setProperty("/centroTrabalhoOperacao0010State", sap.ui.core.ValueState.Error);
					oModel.setProperty("/centroTrabalhoOperacao0010Text",
						// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
						this.getView().getModel("i18n").getResourceBundle().getText("msgFav03"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				}
			}
		},

		getTokenKeys: function (tokens) {
			if (tokens && tokens.length > 0) {
				var aux = [];

				tokens.forEach(function (item) {
					aux.push(item.key);
				});

				return aux;
			} else {
				return "";
			}
		},

		setOrderFlow: function (codOrdem, AcaoGravada, AcaoFinalizada) {
			var oModelECC = this._getModelECC(),
				sPath = "/OrdemParamGravacaoSet";

			var obj = {
				"CodOrdem": codOrdem,
				"AcaoGravada": AcaoGravada,
				"AcaoFinalizada": AcaoFinalizada
			};

			oModelECC.create(sPath, obj, {
				error: function () {
					// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
					MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxError02"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
				}.bind(this)
			}, this);
		},

		// Inicio - Ricardo Magno - C0622403 - 26/04/2022 - Bloquear campo TipoOrdem se estiver preenchido 
		enableTipoAtividade: function (oEvent) {
			this.loadTipoAtividade(oEvent);
		},
		// Fim - Ricardo Magno - C0622403 - 26/04/2022 - Bloquear campo TipoOrdem se estiver preenchido 
		
		changeValueStateTipoAtividade: function () {
			var oModel = this.getView().getModel();
			oModel.setProperty("/tipoAtividadeState", "None");
			oModel.setProperty("/tipoAtividadeText", "");
		},

		/* Approve Button */
		onApprovePress: function (oEvent) {
       	   // Inicio - Ricardo Ferreira - C0622403 - 05/05/2022 - Necessita de checklist - GAP163
			if(this.getView().getModel("NoteMaintenanceDetail").getData().NecessitaChecklist && this.getView().getModel("NoteMaintenanceDetail").getData().TipoOrdem === ""){
				MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxErrorNeedChecklist"));
			}else{
           this._handleMessageBoxOpen(
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
				this.getView().getModel("i18n").getResourceBundle().getText("msgBoxOpen"), "information");
				// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de texto i18n.
			}
             // Fim - Ricardo Ferreira - C0622403 - 05/05/2022 - Necessita de checklist - GAP163
		},

		_handleMessageBoxOpen: function (sMessage, sMessageBoxType) {
			MessageBox[sMessageBoxType](sMessage, {
				actions: [MessageBox.Action.YES, MessageBox.Action.NO],
				onClose: function (oAction) {
					if (oAction === MessageBox.Action.YES) {
						this.getView().setBusy(true);
						this.onAcceptApprove();
					}
				}.bind(this)
			});
		},

		onAcceptApprove: function () {
			var oModelECC = this.getView().getModel("oModelCockpitOM"),
				jModel = this.getView().getModel("NoteMaintenanceDetail"),
				note = jModel.getProperty("/CodNota");

			oModelECC.callFunction("/AceitarNota", {
				"method": "POST",
				urlParameters: {
					"CodNota": note
				},
				success: function (oData, response) { // callback function for success
					// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
					MessageBox.success(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxSuc01"));
					// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
					this._getNoteMaintenanceMatchedByCod(note); // Atualiza o detalhe da nota

					var bus = this.getOwnerComponent().getEventBus();
					bus.publish("ChannelNoteMaintenance", "onChangeNote"); // Atualizar a tabela

					this.getView().setBusy(false);
				}.bind(this),
				error: function (oError) { // callback function for error
						this.getView().setBusy(false);
						// Inicio - Ricardo Ferreira (C0622403) - 09/07/2021 - Tratamento mensagem de Erro ao aceitar Nota
						MessageBox.error(JSON.parse(oError.responseText).error.message.value);
						// Inicio - 17/05/2021 - Tratamento mensagem de Erro ao aceitar Nota
						//    MessageBox.error("Ocorreu um erro! Tente novamente mais tarde.");
						//}
						//MessageBox.error("Ocorreu um erro! " + JSON.parse(oError.responseText).error.message.value);
						// Fim - Ricardo Ferreira (C0622403) - 09/07/2021 - Tratamento mensagem de Erro ao aceitar Nota
					}.bind(this)
					//Fim - 17/05/2021 - Tratamento mensagem de Erro ao aceitar Nota

			});
		},

		onCancelApprove: function (oEvent) {
			this.approveDialog.close();
		},

		onCancelCreation: function (oEvent) {
			this.createDialog.close();

			this.clearCreateDialog();
		},

		clearCreateDialog: function () {
			var oModel = this.getView().getModel();

			oModel.setProperty("/CreateOrderType", "");
			oModel.setProperty("/tipoOrdemState", "None");
			oModel.setProperty("/tipoOrdemText", "");

			oModel.setProperty("/CreateActivityType", "");
			oModel.setProperty("/tipoAtividadeState", "None");
			oModel.setProperty("/tipoAtividadeText", "");
		},

		/* Reject Button */
		onRejectPress: function (oEvent) {
			// Inicio - Ricardo Ferreira (C0622403) - 16/08/2021 - Nota ao rejeitar sem formatação
			//var noteCode = this._noteMaintenance;
			var noteCode = this._noteCode;
			// Fim - Ricardo Ferreira (C0622403) - 16/08/2021 - Nota ao rejeitar sem formatação
			this.getView().getModel().setProperty("/noteCode", noteCode);

			if (!this.rejectDialog) {
				this.rejectDialog = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments.rejectDialog", this);
				this.getView().addDependent(this.rejectDialog);
			}

			jQuery.sap.syncStyleClass("sapUiSizeCompact", this.getView(), this.rejectDialog);
			this.rejectDialog.open();

		},

		onPressReject: function (oEvent) {
			var oModel = this.getView().getModel(),
				oModelECC = this._getModelECC(),
				note = this._noteMaintenance,
				rejectReason = oModel.getProperty("/rejectReason");

			if (rejectReason && rejectReason.replace(/\s+/g, '').length > 0) {
				this.rejectDialog.setBusy(true);
				this.getView().setBusy(true);

				oModel.setProperty("/rejectReasonState", sap.ui.core.ValueState.None);
				oModel.setProperty("/rejectReasonText", "");

				oModelECC.callFunction("/RejeitarNota", {
					"method": "POST",
					urlParameters: {
						"CodNota": note,
						"DescDetalhadaNota": rejectReason
					},
					success: function (oData, response) { // callback function for success
						this.rejectDialog.setBusy(false);

						this._getNoteMaintenanceMatchedByCod(note); // Atualiza o detalhe da nota

						var bus = this.getOwnerComponent().getEventBus();
						bus.publish("ChannelNoteMaintenance", "onChangeNote"); // Atualizar a tabela

						this.getView().byId("rejectDetailButton").setEnabled(false);
						// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
						MessageBox.success(this.getView().getModel("i18n").getResourceBundle().getText("msgBoxSuc02"));
						// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.

						this.rejectDialog.setBusy(false);
						this.getView().setBusy(false);

						this.rejectDialog.close();
					}.bind(this),
					error: function (oError) { // callback function for error
						this.rejectDialog.setBusy(false);
						this.getView().setBusy(false);
						// Inicio - Ricardo Ferreira (C0622403) - 09/07/2021 - Tratamento mensagem de Erro ao rejeitar Nota
						//MessageBox.error("Ocorreu um erro! Tente novamente mais tarde.");
						MessageBox.error(JSON.parse(oError.responseText).error.message.value);
						// Fim - Ricardo Ferreira (C0622403) - 09/07/2021 - Tratamento mensagem de Erro ao rejeitar Nota
					}.bind(this)
				});
			} else {
				oModel.setProperty("/rejectReasonState", sap.ui.core.ValueState.Error);
				oModel.setProperty("/rejectReasonText",
					// Início - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.
					this.getView().getModel("i18n").getResourceBundle().getText("campoObr"));
				// Fim - Gabriel Aquino - (C0621885) - 30/12/2020 - Adequação de Texto i18n.

				this.rejectDialog.setBusy(false);
				this.getView().setBusy(false);
			}
		},

		onCancelRejection: function (oEvent) {
			this.rejectDialog.close();
		},

		setTokens: function (tokens, entity, dialogName, fragmentName) {
			var listTokens = [],
				filterModel = this.getView().getModel(),
				tokensModel = filterModel.getProperty("/tokens" + fragmentName);

			if (tokensModel && tokensModel.length > 0) {
				tokens = tokensModel;
			}

			tokens.forEach(function (token) {
				listTokens.push(token);
			}.bind(this));

			this[dialogName].setTokens(listTokens);
		},

		_buildDialogTable: function (dialogName, entity) {
			var oModel = this._getModelECC(),
				oModelColumns = this.getView().getModel("oColModel"),
				colsModel = new JSONModel();

			this[dialogName].getTableAsync().then(function (oTable) {
				var columnList = oModelColumns.getProperty("/" + entity);

				oTable.setModel(oModel);

				//Na hora de setar a model "columns" na table, é necessário que a propriedade do data do JsonModel, tenha o nome "cols".
				colsModel.setProperty("/cols", columnList);

				oTable.setModel(colsModel, "columns");

				if (oTable.bindRows) {
					oTable.setBusy(true);
					oTable.setThreshold(0);
					oTable.setEnableBusyIndicator(true);
					oTable.bindAggregation("rows", "/" + entity);

					oTable.getBinding("rows").attachDataReceived(function () {
						this[dialogName].update();
						oTable.setBusy(false);
					}.bind(this));
				}
			}.bind(this));
		},

		onFilterBarSearch: function (oEvent) {
			var filterModel = this.getView().getModel();
			var dialog = filterModel.getProperty("/currentOpenDialog");
			var filters = oEvent.getParameters().selectionSet;
			var arrayFilter = [];

			filters.forEach(function (filter) {
				if (filter.getValue() !== "") {
					var filterSplit = filter.getValue().split(";");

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
					filterModel = this.getView().getModel(),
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
				filterModel = this.getView().getModel(),
				dialog = filterModel.getProperty("/currentOpenDialog"),
				property = this._refineId(this.inputId);

			if (oSelectedItem) {
				filterModel.setProperty("/" + property, []);

				var arrayValues = [],
					itemSubKey = [],
					auxItemSubKey = [];

				oSelectedItem.forEach(function (item) {
					if (item.getCustomData()[0]) {
						itemSubKey = item.getCustomData()[0].getValue()[oSelectedItemSubKeys] === undefined ? "" : item.getCustomData()[0].getValue()[
							oSelectedItemSubKeys];
					}

					arrayValues.push({
						text: item.getText(),
						key: item.getKey(),
						subKey: itemSubKey, // item.getCustomData()[0].getValue()["Property"]
					});
				}.bind(this));

				filterModel.setProperty("/" + property, arrayValues);

				filterModel.setProperty("/tokens" + property, oSelectedItem);
			}

			this[dialog].destroy(true);
		},

		onDialogCancelPress: function () {
			var filterModel = this.getView().getModel();
			var dialog = filterModel.getProperty("/currentOpenDialog");
			this[dialog].destroy(true);
		},

		handleFullScreen: function () {
			var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/midColumn/fullScreen");
			this.oRouter.navTo("RouteDetailNoteMaintenance", {
				layout: sNextLayout,
				noteMaintenance: this._noteMaintenance
			});
		},

		handleExitFullScreen: function () {
			var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/midColumn/exitFullScreen");
			this.oRouter.navTo("RouteDetailNoteMaintenance", {
				layout: sNextLayout,
				noteMaintenance: this._noteMaintenance
			});
		},

		handleClose: function () {
			var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/midColumn/closeColumn");
			this.oRouter.navTo("RouteDetailNoteMaintenance", {
				layout: sNextLayout,
				noteMaintenance: this._noteMaintenance
			});
		},

		onExit: function () {
			// this.oRouter.getRoute("RouteListNoteMaintenance").detachPatternMatched(this._onNoteMaintenanceMatched, this);
			this.oRouter.getRoute("RouteDetailNoteMaintenance").detachPatternMatched(this._onNoteMaintenanceMatched, this);
		},
		/* Raphael Barros - C0615451 - Inicio em 09.06.2020 - Identificador de risco no header do detalhe */
		setRiskIndicator: function () {
			var noteDetail = this.getView().getModel("NoteMaintenanceDetail");
			if (noteDetail) {
				var riskIndicator = this.getView().byId("riskIndicator");
				if (riskIndicator.aCustomStyleClasses) {
					riskIndicator.removeStyleClass(riskIndicator.aCustomStyleClasses[0]);
				}
				var risk = Formatter.slaHighlightFormatter(noteDetail.oData.FaixaSLACor);
				riskIndicator.addStyleClass(risk);

			}

		},
		/* Raphael Barros - C0615451 - Fim em 09.06.2020 - Identificador de risco no header do detalhe */

		// Início - Gabriel Aquino - C0621885 - 23/12/2021 - Backlog 462374.
		// Abre pop-up de Lista de Notas a partir do link do Local de Instalação no detalhe da Nota.
		openNoteList: function (oEvent) {
			this.getView().setBusy(true);
			var aFilters = [];
			var oNotaDetail = this.getView().getModel("NoteMaintenanceDetail").getData();

			aFilters.push(new Filter("CodLocalInstalacao", FilterOperator.EQ, oNotaDetail.CodLocalInstalacao));
			aFilters.push(new Filter("Centro", FilterOperator.EQ, oNotaDetail.Centro));
			aFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
				"statusNOVO")));
			aFilters.push(new Filter("TxtStatusUsuario", FilterOperator.Contains, this.getView().getModel("i18n").getResourceBundle().getText(
				"statusACTO")));
			// Início - Marcell Abreu - C0615452 - 21/03/2022 - Backlog 565086.
			aFilters.push(new Filter("TxtStatusSistema", FilterOperator.NotContains, this.getView().getModel("i18n").getResourceBundle().getText(
				"statusMSEN")));
			// Fim - Marcell Abreu - C0615452 - 21/03/2022 - Backlog 565086.
			// Início - Gabriel Aquino - C0621885 - 13/01/2021 - Backlog 413939.	
			aFilters.push(new Filter("CodEquipamento", FilterOperator.EQ, oNotaDetail.CodEquipamento));	
			// Fim - Gabriel Aquino - C0621885 - 13/01/2021 - Backlog 413939.	
			var oModelHANA = this.getView().getModel("oModelCockpitOM_BWHANA");

			oModelHANA.read("/NotaManutencaoSetT/", {
				filters: aFilters,
				success: function (oData, response) {
					var oModelNoteListShow = this.getView().setModel(new JSONModel({}), "noteListShow");
					//oModelNoteListShow.setData(oData.results);
					this.getView().getModel("noteListShow").setData(oData.results);

					this.getView().setBusy(false);

					if (!this.openNoteListSet) {
						this.openNoteListSet = sap.ui.xmlfragment("NoteMaintenance.OM-Cockpit-NoteMaintenance.view.fragments.noteListShow",
							this);
						this.getView().addDependent(this.openNoteListSet);
					}
					this.openNoteListSet.open(); // Abre pop-up.

				}.bind(this),

				error: function (oData, response) {

				}.bind(this)
			});
		},

		onPressCloseNoteList: function (oEvent) { // Botão Close - Fecha pop-up.
			this.openNoteListSet.close();
		},
		// Fim - Gabriel Aquino - C0621885 - 23/12/2021 - Backlog 462374.
		// Inicio - Ricardo Magno - C0622403 - 26/04/2022 - Bloquear campo TipoOrdem se estiver preenchido 
		onBeforeOpen: function (oEvent) {
			this.loadTipoAtividade(oEvent);
			var oModel = this.getView().getModel();
			if(oModel.getProperty("/CreateOrderType") !== ""){
				oModel.setProperty("/enableTypeOrder", false);
				oModel.setProperty("/enableActivityType", true);
			}else{
				oModel.setProperty("/enableActivityType", false );
				oModel.setProperty("/enableTypeOrder", true);
			}
		},
		loadTipoAtividade: function (oEvent){
			var tipoOrdem = sap.ui.getCore().byId("CreateOrderType").getSelectedKey(),
				oModel = this.getView().getModel(),
				comboBoxTipoAtividade = sap.ui.getCore().byId("CreateActivityType");
				//oValidatedComboBox = oEvent.getSource(),
				//oModelECC = this._getModelECC(),
			if (tipoOrdem && tipoOrdem !== "") {
				//var aux = oModelECC.getProperty("/FiltroTipoOrdemSet('" + tipoOrdem + "')");

				comboBoxTipoAtividade.setEnabled(false);

				oModel.setProperty("/tipoOrdemState", sap.ui.core.ValueState.None);
				oModel.setProperty("/tipoOrdemText", "");

				//if (aux) {
					var listFilter = [new Filter("TipoOrdem", FilterOperator.EQ, tipoOrdem)];

					var itemTemplate = new sap.ui.core.ListItem(); //  creating a ListItem object                  
					itemTemplate.bindProperty("key", "oModelCockpitOM>TipoAtividade");
					itemTemplate.bindProperty("text", {
						parts: [{
							path: "oModelCockpitOM>TipoAtividade"
						}, {
							path: "oModelCockpitOM>Denominação"
						}],
						formatter: function (p1, p2) {
							return p1 + " - " + p2;
						}
					});

					comboBoxTipoAtividade.bindItems({
						path: "oModelCockpitOM>/FiltroTipoAtividadeSet",
						template: itemTemplate,
						templateShareable: true,
						filters: listFilter
					});

					comboBoxTipoAtividade.getBinding("items").attachDataReceived(function () {
						comboBoxTipoAtividade.setEnabled(true);
					}.bind(this));
				// } else {
				// 	this.getView().getModel().setProperty("/CreateOrderType", "");
				// 	comboBoxTipoAtividade.setEnabled(false);
				// }
			} else {
				comboBoxTipoAtividade.setEnabled(false);
			}
		},
		// Fim - Ricardo Magno - C0622403 - 26/04/2022 - Bloquear campo TipoOrdem se estiver preenchido 
		//Início - Ricardo Ferreira (C0622403) - 12/05/2022 - Gap163 - Visualização do checklist.
		_getExpandFromNoteMaintenanceByCod: function (oData, oViewModel) {
			var oNotaManutencaoToNotaTipoOrdem = oData.NotaManutencaoToNotaTipoOrdem ? oData.NotaManutencaoToNotaTipoOrdem : {};
			var auxObj = {
				"NotaManutencaoToNotaTipoOrdem": oNotaManutencaoToNotaTipoOrdem, 
			    "NotaManutencaoToNotaAnexo": oData.NotaManutencaoToNotaAnexo 
			};
			
			var dataCriacao = new Date(oData.DataNota.getTime());
			dataCriacao.setHours(oData.DataNotaQmdat.getHours(),oData.DataNotaQmdat.getMinutes(),oData.DataNotaQmdat.getSeconds(),oData.DataNotaQmdat.getMilliseconds());
			var deltaTime = this.deltaTime(dataCriacao, oData.DataConclusaoDesejado);
			if(deltaTime<=1440 && deltaTime >= 0){
				auxObj.NotaManutencaoToNotaTipoOrdem.Intervecao = true;
				auxObj.NotaManutencaoToNotaTipoOrdem.DesempFuncao = true;
				auxObj.NotaManutencaoToNotaTipoOrdem.TipoOrdem = "YEM";
			}
			//oViewModel.setProperty("/expandProperty", auxObj);
			var data = this._structureCleaner(auxObj);
			oViewModel.setProperty("/expandProperty", data);
			this._expandBusyOnOff(false);
		},
		formatterSelectedIndex: function (selectedKey, enabledKey) {
			var oRadioOptions = {"yes":0, "no":1, "none":-1};
			
			if(selectedKey === true && enabledKey === true){
				return oRadioOptions.yes;
			}else if(selectedKey === false && enabledKey === true){
				return oRadioOptions.no;
			}else{
				return oRadioOptions.none;
			}
		},
		enabledGroup1: function(){
			return true;	
		},
		selectedGroup1:function(selectedKey1){
			return this.formatterSelectedIndex(selectedKey1, this.enabledGroup1());
		},
		enabledGroup2: function(selectedKey1){
			if(this.selectedGroup1(selectedKey1) === 0){
				return true;
			}else{
				return false;
			}
		},
		selectedGroup2:function(selectedKey2,enabledKey1){
			return this.formatterSelectedIndex(selectedKey2, this.enabledGroup2(enabledKey1));
		},
		enabledGroup3: function(selectedKey1){
			if(this.selectedGroup1(selectedKey1) === 1){
				return true;
			}else{ 
				return false;
			}
		},
		selectedGroup3:function(selectedKey3, enabledKey1){
			return this.formatterSelectedIndex(selectedKey3, this.enabledGroup3(enabledKey1));
		},
		enabledGroup4: function(selectedKey3, enabledKey1){
			if(this.selectedGroup3(selectedKey3, enabledKey1) === 1 && this.enabledGroup3(enabledKey1)){
				return true;
			}else{
				return false;
			}
		},
		selectedGroup4:function(selectedKey4, selectedKey3, enabledKey1){
			return this.formatterSelectedIndex(selectedKey4, this.enabledGroup4(selectedKey3, enabledKey1));
		},

		updateServicoChecklist: function(oEvent){
			var oModel = this.getView().getModel("NoteMaintenanceDetail").getData();
			var oModelECC = this._getModelECC();
			var checklistModel = oModel.expandProperty.NotaManutencaoToNotaTipoOrdem;
			var localInstalacao = oModel.CodLocalInstalacao;
			var note = this._noteMaintenance;
			if(checklistModel.TipoOrdem === null || checklistModel.TipoOrdem === ""){
				MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErroTipoOrdemEmpty"));
			}else{
				Object.keys(checklistModel).forEach(function(elem){
					if(checklistModel[elem] === null || checklistModel[elem] === undefined){
						if(elem !== 'TipoOrdem'){
							checklistModel[elem] = false;
						}
					}
				});
				this.getView().setBusy(true);
				oModelECC.callFunction("/UpdateChecklist", {
					"method": "POST",
					urlParameters: {
						"CodNota": note,
						"Intervecao": checklistModel.Intervecao,
						"DesempFuncao": checklistModel.DesempFuncao,
						"PlanoSistem": checklistModel.PlanoSistem,
						"EspSistem": checklistModel.EspSistem,
						"TipoOrdem": checklistModel.TipoOrdem,
						"LocalInstalacao": localInstalacao
					},
					success: function (oData, response) {
						this._getNoteMaintenanceMatchedByCod(note);
						this.getView().setBusy(false);
						MessageBox.success(this.getView().getModel("i18n").getResourceBundle().getText("msgSuccessChecklistService"));
					}.bind(this),
					error: function (response) {
						this.getView().setBusy(false);
						MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErroChecklistService"));
					}.bind(this)
				});
			}
		},
		selectChangeGroup1: function(oEvent){
			var oModel = this.getView().getModel("NoteMaintenanceDetail");
			var checklistModel = oModel.getData().expandProperty.NotaManutencaoToNotaTipoOrdem ? oModel.getData().expandProperty.NotaManutencaoToNotaTipoOrdem : {};
			var selected1 = oEvent.getSource().getSelectedIndex();
			oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem", checklistModel);
			var conclusaoDesejada = oModel.getData().oDataConclusaoDesejado;
			var dataCriacao = oModel.getData().oDataNota;
			dataCriacao.setHours(oModel.getData().oDataNotaQmdat.getHours(),oModel.getData().oDataNotaQmdat.getMinutes(),oModel.getData().oDataNotaQmdat.getSeconds(),oModel.getData().oDataNotaQmdat.getMilliseconds());
			var deltaTime = this.deltaTime(dataCriacao, conclusaoDesejada);
			if(deltaTime !== false && !isNaN(deltaTime)){
				if(deltaTime <= 1440 && deltaTime >= 0){
					oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/DesempFuncao", true);
					oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/TipoOrdem", "YEM");
					checklistModel.Intervecao = true;
					oEvent.getSource().setSelectedIndex(0);
				}else{
					if(selected1 === 0){
						checklistModel.Intervecao = true;
					}else if(selected1 === 1){
						if(deltaTime >= 1440 && deltaTime >= 0){
							checklistModel.Intervecao = false;
						}else{
							MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErroGroup1"));
							this.clearRadioButtonChecklist();
						}
					}
					oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/DesempFuncao", null);
					oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/TipoOrdem", "");
				}

				oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/Intervecao", checklistModel.Intervecao);
				oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/PlanoSistem", null);
				oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/EspSistem", null);
			}
		},
		selectChangeGroup2: function(oEvent){
			var oModel = this.getView().getModel("NoteMaintenanceDetail");
			var checklistModel = oModel.getData().expandProperty.NotaManutencaoToNotaTipoOrdem ? oModel.getData().expandProperty.NotaManutencaoToNotaTipoOrdem : {};
			var selected2 = oEvent.getSource().getSelectedIndex();
			oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem", checklistModel);
			var conclusaoDesejada = oModel.getData().oDataConclusaoDesejado;
			var dataCriacao = oModel.getData().oDataNota;
			dataCriacao.setHours(oModel.getData().oDataNotaQmdat.getHours(),oModel.getData().oDataNotaQmdat.getMinutes(),oModel.getData().oDataNotaQmdat.getSeconds(),oModel.getData().oDataNotaQmdat.getMilliseconds());
			var deltaTime = this.deltaTime(dataCriacao, conclusaoDesejada);
			if(deltaTime !== false && !isNaN(deltaTime)){
				if(deltaTime <= 1440 && deltaTime >= 0){
					oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/DesempFuncao", true);
					oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/TipoOrdem", "YEM");
					checklistModel.DesempFuncao = true;
					oEvent.getSource().setSelectedIndex(0);
				}else{
					if(selected2 === 0){
						MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErroGroup2"));
						this.clearRadioButtonChecklist();
					}else if(selected2 === 1){
						if(deltaTime >= 1440 && deltaTime >= 0){
							oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/TipoOrdem", "YCO");
							checklistModel.DesempFuncao = false;
						}else{
							MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErroGroup2Emergencia"));
							this.clearRadioButtonChecklist();
						}
					}
				}

				oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/DesempFuncao", checklistModel.DesempFuncao);
				oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/PlanoSistem", null);
				oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/EspSistem", null);
			}
		},
		selectChangeGroup3: function(oEvent){
			var oModel = this.getView().getModel("NoteMaintenanceDetail");
			var checklistModel = oModel.getData().expandProperty.NotaManutencaoToNotaTipoOrdem ? oModel.getData().expandProperty.NotaManutencaoToNotaTipoOrdem : {};
			var selected3 = oEvent.getSource().getSelectedIndex();
			oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem", checklistModel);
			var ordAtrib = oModel.getData().OrdAtrib;
			
			if(selected3 === 0){
				if(ordAtrib !== "" && ordAtrib !== null && ordAtrib !== undefined){
					oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/TipoOrdem", "YCM");
					checklistModel.PlanoSistem = true;
					//ordo
				}else{
					MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErroGroup3"));
					this.clearRadioButtonChecklist();
				}
			}else if(selected3 === 1){
				if(ordAtrib !== "" && ordAtrib !== null && ordAtrib !== undefined){
					MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErroGroup3Origem"));
					this.clearRadioButtonChecklist();
				}else{
					oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/TipoOrdem", "");
					checklistModel.PlanoSistem = false;
				}
			}
			oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/PlanoSistem", checklistModel.PlanoSistem);
			oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/EspSistem", null);
		},
		selectChangeGroup4: function(oEvent){
			var oModel = this.getView().getModel("NoteMaintenanceDetail");
			var checklistModel = oModel.getData().expandProperty.NotaManutencaoToNotaTipoOrdem;
			var selected4 = oEvent.getSource().getSelectedIndex();
			oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem", checklistModel);
			var sistemaEsp = oModel.getData().SistemaEsp;
			if(selected4 === 0){
				//se sist  origem
				if(sistemaEsp !== "" && sistemaEsp !== null && sistemaEsp !== undefined){
					oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/TipoOrdem", "YCM");
					checklistModel.EspSistem = true;
					//siso
				}else{
					MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErroGroup4"));
					this.clearRadioButtonChecklist();

				}
			}else if(selected4 === 1){
				if(sistemaEsp !== "" && sistemaEsp !== null && sistemaEsp !== undefined){
					 MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErroGroup4Sistema"));
					this.clearRadioButtonChecklist();
				}else{
					checklistModel.EspSistem = false;
					 oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/TipoOrdem", "YCO");
				}
			}
			oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/EspSistem", checklistModel.EspSistem);
		},
		deltaTime: function(dataCriacao, dataConclusao){
			if(dataCriacao && dataConclusao){
				return (new Date(dataConclusao.getTime() - dataCriacao.getTime()).getTime()/60000);
			}else{
				MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErroDeltaTime"));
				return false;
			}
		},
		clearRadioButtonChecklist: function(){
			var oModel = this.getView().getModel("NoteMaintenanceDetail");
			oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/Intervecao", null);
			oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/DesempFuncao", null);
			oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/TipoOrdem", null);
			oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/PlanoSistem", null);
			oModel.setProperty("/expandProperty/NotaManutencaoToNotaTipoOrdem/EspSistem", null);

		},
				//Fim - Ricardo Ferreira (C0622403) - 12/05/2022 - Gap163 - Visualização do checklist.
		 //Início - 25/02/2022 - Ricardo Ferreira - Apresentação do anexo
		_structureCleaner: function (oData) {
			//This method remove from expand property the atribute 'Results' from list structure.
			// Example:       data: { results: [ {a:1}, {b:2} ] }      =>    data: { [ {a:1}, {b:2} ] }
			var data = {...oData
			};

			if (oData.NotaManutencaoToNotaAnexo === undefined || oData.NotaManutencaoToNotaAnexo.length === 0 || oData.NotaManutencaoToNotaAnexo
				.results.length === 0) {
				data.NotaManutencaoToNotaAnexo = [];
			} else {
				data.NotaManutencaoToNotaAnexo = oData.NotaManutencaoToNotaAnexo.results;
			}
            
			data.NotaManutencaoToNotaTipoOrdem = oData.NotaManutencaoToNotaTipoOrdem;
            
			return data;
		},
		_expandBusyOnOff: function (bool) {
			this.getView().byId("attachmentList").setBusy(bool);
		},
		
		onPressAttachment: function (oEvent) {
			var data = oEvent.getSource().getModel("NoteMaintenanceDetail").getData().expandProperty.NotaManutencaoToNotaAnexo;
			var idPath = oEvent.getSource().getParent().getParent().getBindingContextPath();
			var id = parseInt(idPath.replace(/\D/gm, ""), 10);
			var toDownload = data[id];
			this.loadAttachment(toDownload);
		},
		loadAttachment: function (toDownload) {
			this.getView().setBusy(true);
			var oModelECC = this._getModelECC(),
			sPath = "/NotaAnexoConteudoSet(DocTipo='" + toDownload.DocTipo + "',DocVersao='" + toDownload.DocVersao + "',DocParte='" + toDownload.DocParte + "',DocNumero='" + toDownload.DocNumero + "')";
			oModelECC.read(sPath, {
				method: "GET",
				success: function (oData) {
					if (!oData.Mimetype || !oData.Nome || !oData.Conteudo) {
						MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErrorAttachmentIncomplete"));
					} else {
						var byteCharacters = atob(oData.Conteudo);
						var byteNumbers = new Array(byteCharacters.length);
						for (var i = 0; i < byteCharacters.length; i++) {
							byteNumbers[i] = byteCharacters.charCodeAt(i);
						}
						var byteArray = new Uint8Array(byteNumbers);
						var blob = new Blob([byteArray], {
							type: oData.Mimetype
						});
						if (window.navigator.msSaveOrOpenBlob) {
							window.navigator.msSaveBlob(blob);
						} else {
							var elem = window.document.createElement('a');
							elem.href = window.URL.createObjectURL(blob);
							elem.download = oData.Nome;
							document.body.appendChild(elem);
							elem.click();
							document.body.removeChild(elem);
						}
						MessageToast.show(this.getView().getModel("i18n").getResourceBundle().getText("msgSuccessAttachmentDownload"));
					
					}
					this.getView().setBusy(false);
				}.bind(this),
				error: function () {
					this.getView().setBusy(false);
					MessageBox.error(this.getView().getModel("i18n").getResourceBundle().getText("msgErrorAttachmentDownload"));
				}.bind(this)
			}, this);
		}
		 //Fim - 25/02/2022 - Ricardo Ferreira - Apresentação do anexo
	});
});