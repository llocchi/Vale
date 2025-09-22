sap.ui.define(function () {
	"use strict";

	var Formatter = {
		inputBlockedFormatter: function (inputValueTested) {
			if (inputValueTested === undefined) {
				return false;
			} else if (inputValueTested.length === 0) {
				return false;
			} else {
				return true;
			}
		},

		cleanLocationInstallation: function (LocationCenter) {
			var oModel = this.getView().getModel();

			oModel.setProperty("/LocationInstallation", "");

			return LocationCenter;
		},
		formatRowHighlight: function (isSubtotal) {
			if (!isSubtotal) {
				return "Warning";
			}
		},
		formatCellStyle: function (status) {
			switch (status) {
			case true:
				return "cellSuccess";
			case "Error":
				return "cellError";
			case "Warning":
				return "cellWarning";
			case "Information":
				return "cellInformation";
			default:
				return "";
			}
		},
		cleanWorkCenter: function (CenterWorkCenter) {
			var oModel = this.getView().getModel();

			oModel.setProperty("/WorkCenter", "");

			return CenterWorkCenter;
		},

		cleanPlanningGroup: function (CenterPlanningGroup) {
			var oModel = this.getView().getModel();

			oModel.setProperty("/PlanningGroup", "");

			return CenterPlanningGroup;
		},

		inputDateFormatter: function (inputDate) {
			var newDateD = "00",
				newDateM = "00",
				newDateY = "0000",
				finalDate = "";

			if (inputDate && inputDate.toString().length > 0) {
				if (typeof inputDate !== "object") {
					newDateY = inputDate.substring(0, 4);
					newDateM = inputDate.substring(4, 6);
					newDateD = inputDate.substring(6, 8);
				} else {
					newDateY = inputDate.getFullYear();
					newDateM = inputDate.getMonth() + 1;
					newDateD = inputDate.getDate();
				}

				if ((newDateD + "/" + newDateM + "/" + newDateY) !== "00/00/0000") {
					finalDate = newDateD + "/" + newDateM + "/" + newDateY;
				}
			}

			return finalDate;
		},

		orderAlertFormatter: function (order) {
			var bool = false;

			if (order) {
				if (order.DataVencimento == "" || order.DataVencimento == null) {
					bool = true;
				}
			}

			return bool;
		},

		orderConclusionDateFormatter: function (order) {
			var text = "";

			if (order) {
				if (order.CodNota === "" && order.TipoOrdem === "YPM" && order.PlanoManutencao !== "") { // Sem nota associada, tipo da ordem YPM
					text = this.getView().getModel("i18n").getResourceBundle().getText("txtDatTolMO") + this.formatter.inputDateFormatter(order.DataVencimento) +
						"";
				} else if (order.CodNota !== "" && order.PlanoManutencao === "") { // Com nota associada
					if (order.DataVencimento !== "") {
						text = this.getView().getModel("i18n").getResourceBundle().getText("txtDatConDN") + this.formatter.inputDateFormatter(order.DataVencimento) +
							"";
					}
				} else if (order.CodNota === "") {
					text = this.getView().getModel("i18n").getResourceBundle().getText("txtDatFimBO") + this.formatter.inputDateFormatter(order.DataVencimento) +
						"";
				}
			}
			return text;
		},

		sDateFormatterForFilter: function (sInputDate) {
			var newDateD = "00",
				newDateM = "00",
				newDateY = "0000",
				finalDate = "";

			newDateD = sInputDate.substring(0, 2);
			newDateM = sInputDate.substring(3, 5);
			newDateY = sInputDate.substring(6, 10);

			if ((newDateY + "" + newDateM + "" + newDateD) !== "00000000") {
				finalDate = newDateY + "" + newDateM + "" + newDateD;
			}

			return finalDate;
		},

		statusIcon: function (sType) {
			if (sType === 'E') {
				return "sap-icon://error";
			} else {
				return "sap-icon://sys-enter-2";
			}
		},

		statusState: function (sType) {
			if (sType === 'E') {
				return "Error";
			} else {
				return "Success";
			}
		},
		// Start -INC0369339 - Op.assistida - Adriano Raposo Cavalcanti- 11/06/2025
		inputDateFormatterDateTime: function (inputDate) {
			var newDateD = "00",
				newDateM = "00",
				newDateY = "0000",
				finalDate = "";

			if (inputDate && inputDate.toString().length > 0) {
				if (typeof inputDate !== "object") {
					newDateY = inputDate.substring(0, 4);
					newDateM = inputDate.substring(5, 7);
					newDateD = inputDate.substring(8, 10);
				} else {
					newDateY = inputDate.getFullYear();
					newDateM = (inputDate.getMonth() + 1).toString().padStart(2, "0");
					newDateD = inputDate.getDate().toString().padStart(2, "0");
				}

				if ((newDateD + "/" + newDateM + "/" + newDateY) !== "00/00/0000") {
					finalDate = newDateD + "/" + newDateM + "/" + newDateY;
				}
			}

			return finalDate;
		}
       	// End - INC03693395 - Op.assistida - Adriano Raposo Cavalcanti- 11/06/2025

	};

	return Formatter;

}, /* bExport= */ true);