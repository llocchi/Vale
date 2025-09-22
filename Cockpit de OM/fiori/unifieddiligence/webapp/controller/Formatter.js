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

		inputDateFormatter: function (inputDate) {
			var newDateD = "00",
				newDateM = "00",
				newDateY = "0000",
				finalDate = "";
			// Início - Gabriel Aquino  (C0621885) - 01/02/2021 - Adequação do formato da data em PT e EN.	
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// Fim - Gabriel Aquino  (C0621885) - 01/02/2021 - Adequação do formato da data em PT e EN.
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
				// Início - Gabriel Aquino  (C0621885) - 01/02/2021 - Adequação do formato da data em PT e EN.	
				if (i18nModel.sLocale) {
					if (i18nModel.sLocale.substring(0, 2) === "pt") {
						if ((newDateD + "/" + newDateM + "/" + newDateY) !== "00/00/0000") {
							finalDate = newDateD + "/" + newDateM + "/" + newDateY;
						};
					} else {
						if ((newDateM + "/" + newDateD + "/" + newDateY) !== "00/00/0000") {
							finalDate = newDateM + "/" + newDateD + "/" + newDateY;
						};
					}
				}
				// Fim - Gabriel Aquino  (C0621885) - 01/02/2021 - Adequação do formato da data em PT e EN.
			}
			return finalDate;

		},
		colorDateFormatter: function (inputDate) {
			var dataAtual = new Date();
			if (inputDate < dataAtual) {
				return "Error";
			} else {
				return "Success";
			}
		},
		formatterStatusQtde: function (status) {
			var color = "None";

			if (!isNaN(status)) {
				switch (status) {
				case 0: //"ESTOQUE_ZERADO"
					color = "Indication02";
					break;
				case 1: //"ESTOQUE_SUFICIENTE"
					color = "Indication04";
					break;
				case 2: //"ESTOQUE_INSUFICIENTE"
					color = "Indication03";
					break;
				case 3: //"Entregue"
					color = "Indication05";
					break;
				}
			}

			return color;
		},
		// Início - Ricardo Ferreira - (C0622403) - 13/08/2021 - RiscoCMA para texto
		riskFormatterText: function (risk) {
				
			// if (risk) {
			// 	if (risk === "1") {
			// 		return this.getView().getModel("i18n").getResourceBundle().getText("riskBaixo");
			// 	} else if (risk === "2" ) {
			// 		return this.getView().getModel("i18n").getResourceBundle().getText("riskMedio");
			// 	} else if (risk === "3") {
			// 		return this.getView().getModel("i18n").getResourceBundle().getText("riskAlto");
			// 	} else if (risk === "4") {
			// 		return this.getView().getModel("i18n").getResourceBundle().getText("riskMuitoAlto");
			// 	} else if (risk === "5") {
			// 		return this.getView().getModel("i18n").getResourceBundle().getText("riskEmergencial");
			// 	} else if (risk === "6") {
			// 		return this.getView().getModel("i18n").getResourceBundle().getText("riskGRN");
			// 	}
			// }
		
			if (risk) {
				if (risk === "1" || risk === "Baixo") {
					return this.getView().getModel("i18n").getResourceBundle().getText("riskBaixo");
				} else if (risk === "2" || risk === "Médio") {
					return this.getView().getModel("i18n").getResourceBundle().getText("riskMedio");
				} else if (risk === "3" || risk === "Alto") {
					return this.getView().getModel("i18n").getResourceBundle().getText("riskAlto");
				} else if (risk === "4" || risk === "Muito Alto") {
					return this.getView().getModel("i18n").getResourceBundle().getText("riskMuitoAlto");
				} else if (risk === "5" || risk === "Emergencial") {
					return this.getView().getModel("i18n").getResourceBundle().getText("riskEmergencial");
				} else if (risk === "6" || risk === "GRN") {
					return this.getView().getModel("i18n").getResourceBundle().getText("riskGRN");
				}
			}
		},
		
		riskFormatter: function (risk) {
				// if (risk) {
				// 			if (risk === "1") {
				// 				return 1;
				// 			} else if (risk === "2" ) {
				// 				return 2;
				// 			} else if (risk === "3") {
				// 				return 3;
				// 			} else if (risk === "4") {
				// 				return 4;
				// 			} else if (risk === "5" ) {
				// 				return 5;
				// 			} else if (risk === "6") {
				// 				return 6;
				// 			}
				// 		}
		
			if (risk) {
				if (risk === "1" || risk === "Baixo") {
					return 1;
				} else if (risk === "2" || risk === "Médio") {
					return 2;
				} else if (risk === "3" || risk === "Alto") {
					return 3;
				} else if (risk === "4" || risk === "Muito Alto") {
					return 4;
				} else if (risk === "5" || risk === "Emergencial") {
					return 5;
				} else if (risk === "6" || risk === "GRN") {
					return 6;
				}
			}
		},
		// Fim - Ricardo Ferreira - (C0622403) - 13/08/2021 - RiscoCMA para texto
		
		riskHighlightFormatter: function (risk) {
			/*	if (risk) {
					if (risk > 0 && risk <= 500) {
						return "Indication01";
					} else if (risk > 500 && risk <= 2000) {
						return "Indication02";
					} else if (risk > 2000 && risk <= 5000) {
						return "Indication03";
					} else if (risk > 5000 && risk <= 13000000) {
						return "Indication04";
					} else if (risk > 13000000) {
						return "Indication05";
					}
				} */
			if (risk) {
				if (risk === "1") {
					return "Success";
				} else if (risk === "2") {
					return "Indication02";
				} else if (risk === "3") {
					return "Warning";
				} else if (risk === "4") {
					return "Error";
				} else if (risk === "5") {
					return "Indication05";
				} else if (risk === "6") {
					return "Indication01";
				}
			}
		},
		/* Marcell Abreu - C0615452 - Inicio em 07.08.2020 - Ajuste de layout da lista ( TASK 90359 ) */
		criticalFormatter: function (critical) {
			if (critical == "X") {
				return 6;
			}

		},
		criticalFormatterVisible: function (critical) {
			if (critical == "X") {
				return true;
			} else {
				return false;
			}

		},

		formatterVencido: function (vencido) {
			if (vencido < 0) {
				return "Error";
			} else {
				return "Success";
			}
		},
		formatterEstoque: function (estoque) {
			if (estoque == 0) {
				return "Error";
			} else {
				return "Success";
			}
		},
		/* Marcell Abreu - C0615452 - Inicio em 07.08.2020 - Ajuste de layout da lista ( TASK 90359 ) */
		cleanLocationInstallation: function (LocationCenter) {
			var oModel;

			if (this.getView().getProperty("viewName") === "UnifiedDiligence.OM-Cockpit-UnifiedDiligence.view.List") {
				oModel = this.getView().getModel("filterNote");
			} else {
				oModel = this.getView().getModel("filterOrder");
			}

			oModel.setProperty("/LocationInstallation", "");

			return LocationCenter;
		},

		cleanWorkCenter: function (CenterWorkCenter) {
			var oModel;

			if (this.getView().getProperty("viewName") === "UnifiedDiligence.OM-Cockpit-UnifiedDiligence.view.List") {
				oModel = this.getView().getModel("filterNote");
			} else {
				oModel = this.getView().getModel("filterOrder");
			}

			oModel.setProperty("/WorkCenter", "");

			return CenterWorkCenter;
		},

		cleanPlanningGroup: function (CenterPlanningGroup) {
			var oModel;

			if (this.getView().getProperty("viewName") === "UnifiedDiligence.OM-Cockpit-UnifiedDiligence.view.List") {
				oModel = this.getView().getModel("filterNote");
			} else {
				oModel = this.getView().getModel("filterOrder");
			}

			oModel.setProperty("/PlanningGroup", "");

			return CenterPlanningGroup;
		},
		
		//Início - Gabriel Aquino - C0621885 - 26/07/2023 - Inclusão do campo Status de erro de processamento.
		formatarStatusProc: function (sStatus) {
			var oModel;
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			var oStatusMapping = { //Descrição dos status vindos do serviço.
				"N": i18nModel.getText("statusProcN"),
				"B": i18nModel.getText("statusProcB"),
				"A": i18nModel.getText("statusProcA"),
				"K": i18nModel.getText("statusProcK"),
				"L": i18nModel.getText("statusProcL"),
				"S": i18nModel.getText("statusProcS"),
				"E": i18nModel.getText("statusProcE"),
			};
			return oStatusMapping[sStatus] || sStatus;
		}
		//Fim - Gabriel Aquino - C0621885 - 26/07/2023 - Inclusão do campo Status de erro de processamento.-->
		
	};

	return Formatter;

}, /* bExport= */ true);