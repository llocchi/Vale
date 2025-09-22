sap.ui.define([
	'sap/ui/core/UIComponent',
	'sap/ui/model/json/JSONModel',
	'sap/f/FlexibleColumnLayoutSemanticHelper',
	'sap/f/library'
], function (UIComponent, JSONModel, FlexibleColumnLayoutSemanticHelper, fioriLibrary) {
	'use strict';

	return UIComponent.extend("NoteMaintenance.OM-Cockpit-NoteMaintenance.Component", {

		metadata: {
			manifest: "json",
			config: {
				fullWidth: true
			}
		},

		init: function () {
			var oModel,
				oRouter;

			UIComponent.prototype.init.apply(this, arguments);

			var orderFilterModel = new JSONModel();
			this.setModel(orderFilterModel, "filterOrder");

			var noteFilterModel = new JSONModel(this, true);
			this.setModel(noteFilterModel, "filterNote");

			// JSON com os templates das colunas do Filtros
			// var oColModel = new JSONModel("/webapp/model/columnsModel.json");
			// this.setModel(oColModel, "oColModel");

			// JSON com o mapeamento dos campos que serão "limpos", após o preenchimento de outros campos.
			// O Formatter não funciona com a Agregação Tokens do componente MultiInput, por isso a necessidade desse JSON.
			// var oFieldMapModel = new JSONModel("/webapp/model/filterFieldMap.json");
			// this.setModel(oFieldMapModel, "oFieldMapModel");

			oModel = new JSONModel();
			this.setModel(oModel);

			oRouter = this.getRouter();
			oRouter.attachBeforeRouteMatched(this._onBeforeRouteMatched, this);
			oRouter.initialize();
		},

		getHelper: function () {
			return this._getFcl().then(function (oFCL) {
				var oSettings = {
					defaultTwoColumnLayoutType: fioriLibrary.LayoutType.TwoColumnsBeginExpanded,
					defaultThreeColumnLayoutType: fioriLibrary.LayoutType.ThreeColumnsEndExpanded
				};
				return (FlexibleColumnLayoutSemanticHelper.getInstanceFor(oFCL, oSettings));
			});
		},

		_onBeforeRouteMatched: function (oEvent) {
			var oModel = this.getModel(),
				sLayout = oEvent.getParameters().arguments.layout,
				oNextUIState;

			// If there is no layout parameter, query for the default level 0 layout (normally OneColumn)
			if (!sLayout) {
				this.getHelper().then(function (oHelper) {
					oNextUIState = oHelper.getNextUIState(0);
					oModel.setProperty("/layout", oNextUIState.layout);
				});
				return;
			}

			oModel.setProperty("/layout", sLayout);
		},

		_getFcl: function () {
			return new Promise(function (resolve, reject) {
				var oFCL = this.getRootControl().byId('flexibleColumnLayout');
				if (!oFCL) {
					this.getRootControl().attachAfterInit(function (oEvent) {
						resolve(oEvent.getSource().byId('flexibleColumnLayout'));
					}, this);
					return;
				}
				resolve(oFCL);
			}.bind(this));
		}
	});
});