sap.ui.define(function () {
	"use strict";

	var Formatter = {
		inputBlockedFormatter: function (inputValueTested, tete) {
			if (inputValueTested === undefined) {
				return false;
			} else if (inputValueTested.length === 0) {
				return false;
			} else {
				return true;
			}
		},

		inputBlockedFormatterOrderDesc: function (value1Tested, value2Tested, value3Tested) {
			if (value1Tested && value1Tested.length > 0) {
				if ((value2Tested && value2Tested.length > 0) || (value3Tested && value3Tested.length > 0)) {
					return true;
				} else {
					return false;
				}
			} else {
				return false;
			}
		},

		slaHighlightFormatter: function (slaCor) {
			/* Raphael Barros - C0615451 - Inicio em 05.08.2020 - Ajuste de layout da lista ( TASK 90359 ) */
			/*if (sla) {
				if (sla <= 0) {
					return "Indication01";
				} else if (sla >= 1 && sla <= 2) {
					return "Indication02";
				} else if (sla >= 3 && sla <= 4) {
					return "Indication03";
				} else if (sla >= 5) {
					return "Indication04";
				} else {
					return "Indication05";
				}
			} else {
				return "Indication05";
			}*/
			if (slaCor) {
				if (slaCor === "#107e3e") {
					return "Success";
				} else if (slaCor === "#FAF400") {
					return "Indication02";
				} else if (slaCor === "#e9730c") {
					return "Warning";
				} else if (slaCor === "#BB0000") {
					return "Error";
				} else if (slaCor === "#7030A0") {
					return "Indication05";
				} else if (slaCor === "#000000") {
					return "Indication01";
				} else {
					return "Indication01";
				}
			}
			/* Raphael Barros - C0615451 - Fim em 05.08.2020 - Ajuste de layout da lista ( TASK 90359 ) */
		},

		cleanLocationInstallation: function (LocationCenter) {
			var oModel;

			if (this.getView().getProperty("viewName") === "NoteMaintenance.OM-Cockpit-NoteMaintenance.view.List") {
				oModel = this.getView().getModel("filterNote");
			} else {
				oModel = this.getView().getModel("filterOrder");
			}

			oModel.setProperty("/LocationInstallation", "");

			return LocationCenter;
		},

		cleanWorkCenter: function (CenterWorkCenter) {
			var oModel;

			if (this.getView().getProperty("viewName") === "NoteMaintenance.OM-Cockpit-NoteMaintenance.view.List") {
				oModel = this.getView().getModel("filterNote");
			} else {
				oModel = this.getView().getModel("filterOrder");
			}

			oModel.setProperty("/WorkCenter", "");

			return CenterWorkCenter;
		},

		cleanPlanningGroup: function (CenterPlanningGroup) {
			var oModel;

			if (this.getView().getProperty("viewName") === "NoteMaintenance.OM-Cockpit-NoteMaintenance.view.List") {
				oModel = this.getView().getModel("filterNote");
			} else {
				oModel = this.getView().getModel("filterOrder");
			}

			oModel.setProperty("/PlanningGroup", "");

			return CenterPlanningGroup;
		},

		inputTimeFormatter: function (inputTime) {
			var newTimeH = "00",
				newTimeM = "00",
				finalDate = "00:00";

			if (inputTime && inputTime.toString().length > 0) {
				// if (inputTime.ms && inputTime.ms >= 0) {
				// 	var time = new Date(inputTime.ms);

				// 	newTimeH = time.getHours() < 10 ? "0" + time.getHours() : time.getHours();
				// 	newTimeM = time.getMinutes() < 10 ? "0" + time.getMinutes() : time.getMinutes();

				// 	if ((newTimeH + ":" + newTimeM) !== "00:00") {
				// 		finalDate = newTimeH + ":" + newTimeM;
				// 	} 
				// } else if (inputTime.ms || inputTime.ms === 0) {
				// 	finalDate = "";
				// } else {
				newTimeH = inputTime.substring(0, 2);
				newTimeM = inputTime.substring(2, 4);

				finalDate = newTimeH + ":" + newTimeM;
				// }
			}

			return finalDate;
		},

		inputDateFormatter: function (inputDate) {
			var newDateD = "00",
				newDateM = "00",
				newDateY = "0000",
				finalDate = "";
			// Início - Gabriel Aquino - (C0621885) - 02/02/2021 - Adequação do formato da data em PT e EN.	
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// Fim - Gabriel Aquino - (C0621885) - 02/02/2021 - Adequação do formato da data em PT e EN.	

			if (inputDate && inputDate.toString().length > 0) {
				if (typeof inputDate !== "object") {
					inputDate = inputDate.replace(/[-/]/gi, "");
					newDateY = inputDate.substring(0, 4);
					newDateM = inputDate.substring(4, 6);
					newDateD = inputDate.substring(6, 8);
				} else {
					newDateY = inputDate.getFullYear();
					newDateM = inputDate.getMonth() + 1 < 10 ? "0" + (inputDate.getMonth() + 1) : inputDate.getMonth() + 1;
					newDateD = inputDate.getDate() < 10 ? "0" + inputDate.getDate() : inputDate.getDate();
				}
				// Início - Gabriel Aquino - (C0621885) - 02/02/2021 - Adequação do formato da data em PT e EN.	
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
				// Fim - Gabriel Aquino - (C0621885) - 02/02/2021 - Adequação do formato da data em PT e EN.
			}

			return finalDate;
		},

		inputDateFormatterToSubmit: function (inputDate) {
			var newDateD = "00",
				newDateM = "00",
				newDateY = "0000",
				finalDate = "";
		
			if (inputDate && inputDate.toString().length > 0) {
				if (typeof inputDate !== "object") {
					inputDate = inputDate.replace(/[-/]/gi, "");
					newDateY = inputDate.substring(0, 4);
					newDateM = inputDate.substring(4, 6);
					newDateD = inputDate.substring(6, 8);
				} else {
					newDateY = inputDate.getFullYear();
					newDateM = inputDate.getMonth() + 1 < 10 ? "0" + (inputDate.getMonth() + 1) : inputDate.getMonth() + 1;
					newDateD = inputDate.getDate() < 10 ? "0" + inputDate.getDate() : inputDate.getDate();
				}

			}

			 if ((newDateD + "/" + newDateM + "/" + newDateY) !== "00/00/0000") {
			 	finalDate = "" + newDateY + newDateM + newDateD;
			 } else {
			 	finalDate = "00000000";
			 }

			
			return finalDate;
		},

		inputDateTimeFormatter: function (inputDate) {
			var newDateD = "00",
				newDateM = "00",
				newDateY = "0000",
				newDateH = "00",
				newDateMIN = "00",
				finalDate = "";
			// Início - Gabriel Aquino - (C0621885) - 02/02/2021 - Adequação do formato da data em PT e EN.	
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// Fim - Gabriel Aquino - (C0621885) - 02/02/2021 - Adequação do formato da data em PT e EN.	

			if (inputDate && inputDate.toString().length > 0) {
				if (inputDate.indexOf("/") >= 0) {
					newDateY = inputDate.substring(6, 10);
					newDateM = inputDate.substring(3, 5);
					newDateD = inputDate.substring(0, 2);
					newDateH = inputDate.substring(11, 13);
					newDateMIN = inputDate.substring(14, 16);
				} else {
					newDateY = inputDate.substring(0, 4);
					newDateM = inputDate.substring(4, 6);
					newDateD = inputDate.substring(6, 8);
					newDateH = inputDate.substring(8, 10);
					newDateMIN = inputDate.substring(10, 12);
				}
			}

			// if ((newDateD + "/" + newDateM + "/" + newDateY + " " + newDateH + ":" + newDateMIN) !== "00/00/0000 00:00") {
			//finalDate = "" + newDateD + "/" + newDateM + "/" + newDateY + " " + newDateH + ":" + newDateMIN + ":00";
			// }

			// Início - Gabriel Aquino - (C0621885) - 02/02/2021 - Adequação do formato da data em PT e EN.	
			if (i18nModel.sLocale) {
				if (i18nModel.sLocale.substring(0, 2) === "pt") {
					if ((newDateD + "/" + newDateM + "/" + newDateY + " " + newDateH + ":" + newDateMIN) !== "00/00/0000 00:00") {
						finalDate = "" + newDateD + "/" + newDateM + "/" + newDateY + " " + newDateH + ":" + newDateMIN + ":00";
					};
				} else {
					if ((newDateM + "/" + newDateD + "/" + newDateY + " " + newDateH + ":" + newDateMIN) !== "00/00/0000 00:00") {
						finalDate = "" + newDateM + "/" + newDateD + "/" + newDateY + " " + newDateH + ":" + newDateMIN + ":00";
					};
				}
			}
			// Fim - Gabriel Aquino - (C0621885) - 02/02/2021 - Adequação do formato da data em PT e EN.

			return finalDate;
		},

		inputDateTimeFormatterToSubmit: function (inputDate) {
			var newDateD = "00",
				newDateM = "00",
				newDateY = "0000",
				newDateH = "00",
				newDateMIN = "00",
				finalDate = "";
		
			if (inputDate && inputDate.toString().length > 0) {
				if (inputDate.indexOf("/") >= 0) { // 00/00/0000 00:00
					newDateY = inputDate.substring(6, 10);
					newDateM = inputDate.substring(3, 5);
					newDateD = inputDate.substring(0, 2);
					newDateH = inputDate.substring(11, 13);
					newDateMIN = inputDate.substring(14, 16);
				} else { // 000000000000
					newDateY = inputDate.substring(0, 4);
					newDateM = inputDate.substring(4, 6);
					newDateD = inputDate.substring(6, 8);
					newDateH = inputDate.substring(8, 10);
					newDateMIN = inputDate.substring(10, 12);
				}
			}

			 if ((newDateD + "/" + newDateM + "/" + newDateY + " " + newDateH + ":" + newDateMIN) !== "00/00/0000 00:00") {
			 	finalDate = "" + newDateY + newDateM + newDateD + newDateH + newDateMIN;
			 } else {
			 	finalDate = "000000000000";
			 }

			
			return finalDate;
		},
		
		inputQuantityFormatterToSubmit: function (quantity) {
			if (quantity) {
				return quantity.toString().replace(",", ".");
			} else {
				return "";
			}
		},

		inputNumberFormatter: function (inputNumber) {
			if (inputNumber) {
				return inputNumber.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
			} else {
				return "";
			}
		},

	riskFormatterText: function (risk) {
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

		relevanciaReservaFormatter: function (relevancia) {
			var relevanciaDesc = "";

			switch (relevancia) {
			case "1":
				// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				relevanciaDesc = this.getView().getModel("i18n").getResourceBundle().getText("arqTextNunca");
				// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				break;
			case "2":
				// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				relevanciaDesc = this.getView().getModel("i18n").getResourceBundle().getText("arqTextApartirDeLib");
				// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				break;
			case "3":
				// Início - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				relevanciaDesc = this.getView().getModel("i18n").getResourceBundle().getText("arqTextImediatamente");
				// Fim - Gabriel Aquino (C0621885) - 04/01/2021 - Adequação de texto i18n.
				break;
			default:
				relevanciaDesc = "";
			}

			return relevanciaDesc;
		},

		formatterRejectDetailButton: function (status) {
			var ret = true;

			if (status && status.length > 0) {
				var index = status.indexOf("REJE");

				if (index >= 0) {
					ret = false;
				}
			}

			return ret;
		},
	// Início - Marcell Abreu - 12.07.2021 - Ajuste de visibilidade de botões do overflow bar no Detalhe
		formatterOverflowBarDetail: function (NoteDetailModel,button) {
			var ret = true;
			if(NoteDetailModel){
				// Início - Ricardo Ferreira - 14.07.2021 - Considerando contem para verificação de Status
				switch(button){
					case "accessDetailButton":
						// Validação de status
						if (!NoteDetailModel.OrdemNumero && NoteDetailModel.OrdemNumero.length === 0) {
							ret = false;	
						}
						break;
					case "createDetailButton":
						// Validação de status
						if (NoteDetailModel.TxtStatusSistema.indexOf(this.getView().getModel("i18n").getResourceBundle().getText("statusMSEN")) !== -1 ||
							NoteDetailModel.TxtStatusUsuario.indexOf(this.getView().getModel("i18n").getResourceBundle().getText("statusREJE")) !== -1){
							
								ret = false;
						}
						// Validação de número da ordem
						if (NoteDetailModel.OrdemNumero && NoteDetailModel.OrdemNumero.length > 0) {
							ret = false;	
						}
						break;
					case "associateDetailButton":
						// Validação de status
						if (NoteDetailModel.TxtStatusSistema.indexOf( this.getView().getModel("i18n").getResourceBundle().getText("statusMSEN")) !== -1 ||
							NoteDetailModel.TxtStatusUsuario.indexOf( this.getView().getModel("i18n").getResourceBundle().getText("statusREJE")) !== -1){
							
								ret = false;
						}
						// Validação de número da ordem
						if (NoteDetailModel.OrdemNumero && NoteDetailModel.OrdemNumero.length > 0) {
							ret = false;	
						}
						break;
					case "acceptDetailButton":
						// Validação de status
						if (NoteDetailModel.TxtStatusSistema.indexOf(this.getView().getModel("i18n").getResourceBundle().getText("statusMSEN")) !== -1 ||
							NoteDetailModel.TxtStatusUsuario.indexOf(this.getView().getModel("i18n").getResourceBundle().getText("statusREJE")) !== -1 ||							
							NoteDetailModel.TxtStatusUsuario.indexOf(this.getView().getModel("i18n").getResourceBundle().getText("statusACTO")) !== -1){
							
								ret = false;
						}
						break;
					case "rejectDetailButton":
						// Validação de status
						if (NoteDetailModel.TxtStatusSistema.indexOf( this.getView().getModel("i18n").getResourceBundle().getText("statusMSEN")) !== -1 ||
							NoteDetailModel.TxtStatusUsuario.indexOf( this.getView().getModel("i18n").getResourceBundle().getText("statusREJE")) !== -1){
							
								ret = false;
						}
						// Validação de número da ordem
						if (NoteDetailModel.OrdemNumero && NoteDetailModel.OrdemNumero.length > 0) {
							ret = false;	
						}
						break;	
				}
				// Fim - Ricardo Ferreira - 14.07.2021 - Considerando contem para verificação de Status
			}
			return ret;
		},
// Fim - Marcell Abreu - 12.07.2021 - Ajuste de visibilidade de botões do overflow bar no Detalhe

		/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste de layout da lista ( TASK 90359 ) */
		criticalFormatter: function (critical) {
			if (critical === "X") {
				return 6;
			}

		},
		criticalFormatterVisible: function (critical) {
			if (critical === "X") {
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
		/* Raphael Barros - C0615451 - Fim em 07.08.2020 - Ajuste de layout da lista ( TASK 90359 ) */

		keysFromComboBox: function (key) {
			var returnKeys = "";

			if (key && key.length > 0) {
				returnKeys = key.split("/");
			}

			return returnKeys;
		},
		//Início - Ricardo Ferreira (C0622403) - 12/05/2022 - Gap163 - Visualização do checklist.
		_isNeededChecklist: function (necessitaChecklist){
			if(necessitaChecklist){
				return true;
			}else{
				return false;
			}
		},
		//Fim - Ricardo Ferreira (C0622403) - 12/05/2022 - Gap163 - Visualização do checklist.
		
		// Início - Gabriel Aquino - C0621885 - 15/04/2024 - Condicionamento de botões conforme Status.
		fStatusNaoExecutarOrd: function (sStatusSistema = "", sNEFullScreen = "") {
			var returnVisibleSS = false;
			var arrayStatusSistema = sStatusSistema.split(' ');
			
			if (arrayStatusSistema.indexOf(this.getView().getModel("i18n").getResourceBundle().getText("StatusAberto")) !== -1
				&& sNEFullScreen !== null ) {
				returnVisibleSS = true;
			}
			return returnVisibleSS;
		},
		
		fStatusEncerrarOrdTec: function (sStatusSistema = "", sStatusUsuario = "", sFullScreen = "") {
			var returnVisibleSU = false;
			var arrayStatusUsu = sStatusUsuario.split(' ');
			var arrayStatusSis = sStatusSistema.split(' ');
			
			if (arrayStatusUsu.indexOf(this.getView().getModel("i18n").getResourceBundle().getText("statusCANC")) !== -1 
				&& arrayStatusSis.indexOf(this.getView().getModel("i18n").getResourceBundle().getText("StatusLiberado")) !== -1 
				&& sFullScreen !== null ) {
				returnVisibleSU = true;
			}
			return returnVisibleSU;
		},
		// Fim - Gabriel Aquino - C0621885 - 15/04/2024 - Condicionamento de botões conforme Status.
		
	// Inicio - Ricardo Ferreira - C0622403 - 19/12/2022 - Pts checkbox art e pro
		fPtsArtOrProActiv: function (flagActiv) {
			if (flagActiv === "X") {
				return true;
			} else {
				return false;
			}
		},
		fPtsArtOrProActivReverse: function (flagActiv) {
			if (flagActiv === true) {
				return  "X" ;
			} else {
				return "";
			}
		}
       	// Fim - Ricardo Ferreira - C0622403 - 19/12/2022 - Pts checkbox art e pro
	};

	return Formatter;

}, /* bExport= */ true);