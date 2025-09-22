sap.ui.define(function () {
	"use strict";

	var Formatter = {
		testando: function (texto) {
			return texto;
		},

		inputBlockedFormatter: function (inputValueTested) {
			if (inputValueTested === undefined) {
				return false;
			} else if (inputValueTested.length === 0) {
				return false;
			} else {
				return true;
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
		/* Marcell Abreu - C0615452 - Inicio em 07.08.2020 - Ajuste de layout da lista ( TASK 90359 ) */
	riskFormatterText: function (risk) {
			if (risk) {
				if (risk === "1" || risk === "Baixo" ) {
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
			/* Raphael Barros - C0615451 - Inicio em 29.06.2020 - Ajuste de layout da lista ( TASK 90359 ) */
			/*if (risk) {
				if (risk > 0 && risk <= 500) {
					return 1;
				} else if (risk > 500 && risk <= 2000) {
					return 2;
				} else if (risk > 2000 && risk <= 5000) {
					return 3;
				} else if (risk > 5000 && risk <= 13000000) {
					return 4;
				} else if (risk > 13000000) {
					return 5;
				}
			}*/
			if (risk) {
				if (risk === "1" || risk === "Baixo") {
					return 1;
				} else if (risk === "2" || risk === "Médio") {
					return 2;
				} else if (risk === "3" || risk === "Alto") {
					return 3;
				} else if (risk === "4" || risk === "Muito Alto") {
					return 4;
				} else if (risk === "5" || risk === "Emergencial" ) {
					return 5;
				} else if (risk === "6" || risk === "GRN") {
					return 6;
				}
			}
			/* Raphael Barros - C0615451 - Inicio em 29.06.2020 - Ajuste de layout da lista ( TASK 90359 ) */
		},

		riskHighlightFormatter: function (risk) {
			/* Raphael Barros - C0615451 - Inicio em 29.06.2020 - Ajuste de layout da lista ( TASK 90359 ) */
			/*if (risk) {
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
			}*/
	    	if (risk) {
				if (risk === "1" || risk === "Baixo") {
					return "Success";
				} else if (risk === "2" || risk === "Médio") {
					return "Indication02";
				} else if (risk === "3" || risk === "Alto") {
					return "Warning";
				} else if (risk === "4" || risk === "Muito Alto") {
					return "Error";
				} else if (risk === "5" || risk === "Emergencial") {
					return "Indication05";
				} else if (risk === "6" || risk === "GRN") {
					return "Indication01";
				}
			}
			/* Raphael Barros - C0615451 - Inicio em 29.06.2020 - Ajuste de layout da lista ( TASK 90359 ) */
		},

		entregaMatValueFormatter: function (entrega, requisitado) {
			if (entrega && requisitado) {
				return entrega + " de " + requisitado;
			} else {
				return "";
			}
		},

		entregaMatStateFormatter: function (entrega, requisitado) {
			var percent = "",
				state = "None";

			if (entrega && requisitado) {
				percent = (entrega / requisitado) * 100;

				if (percent >= 0 && percent <= 80) {
					state = "Error";
				} else if (percent > 80 && percent <= 90) {
					state = "Warning";
				} else if (percent > 90 && percent <= 99) {
					state = "Information";
				} else {
					state = "Success";
				}
			}

			return state;
		},

		microChartPercententregaMatStateFormatter: function (entrega, requisitado) {
			var percent = 0;

			if (entrega && requisitado) {
				percent = ((entrega / requisitado) * 100).toFixed(2);
			}

			return parseFloat(percent);
		},

		microChartEntregaMatFormatter: function (entrega, requisitado) {
			var percent = "",
				state = "";

			if (entrega && requisitado) {
				percent = (entrega / requisitado) * 100;

				if (percent >= 0 && percent <= 80) {
					state = "#BB0000";
				} else if (percent > 80 && percent <= 90) {
					state = "#FF7A00";
				} else if (percent > 90 && percent <= 99) {
					state = "#FCFC00";
				} else {
					state = "#0fe600";
				}
			}

			return state;
		},

		inputNumberFormatter: function (inputNumber) {
			if (inputNumber) {
				return inputNumber.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
			} else {
				return "";
			}
		},

		inputDateFormatter: function (inputDate) {
			var newDateD = "00",
				newDateM = "00",
				newDateY = "0000",
				finalDate = "";
			// Início - Gabriel Aquino - (C0621885) - 03/02/2021 - Adequação do formato da data em PT e EN.	
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// Fim - Gabriel Aquino - (C0621885) - 03/02/2021 - Adequação do formato da data em PT e EN.	

			if (inputDate && inputDate.toString().length > 0) {
				if (typeof inputDate !== "object") {
					newDateY = inputDate.substring(0, 4);
					newDateM = inputDate.substring(4, 6);
					newDateD = inputDate.substring(6, 8);
				} else {
					newDateY = inputDate.getFullYear();
					newDateM = inputDate.getMonth() + 1 < 10 ? "0" + (inputDate.getMonth() + 1) : inputDate.getMonth() + 1;
					newDateD = inputDate.getDate() < 10 ? "0" + inputDate.getDate() : inputDate.getDate();
				}

				// Início - Gabriel Aquino - (C0621885) - 03/02/2021 - Adequação do formato da data em PT e EN.	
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
				// Fim - Gabriel Aquino - (C0621885) - 03/02/2021 - Adequação do formato da data em PT e EN.
			}

			return finalDate;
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

		inputOrderTimeFormatter: function (inputTime) {
			var newTimeH = "00",
				newTimeM = "00",
				finalDate = "";

			if (inputTime && inputTime.toString().length > 0) {
				var time = new Date(inputTime.ms);

				newTimeH = time.getHours() < 10 ? "0" + time.getHours() : time.getHours();
				newTimeM = time.getMinutes() < 10 ? "0" + time.getMinutes() : time.getMinutes();

				if ((newTimeH + ":" + newTimeM) !== "00:00") {
					finalDate = newTimeH + ":" + newTimeM;
				}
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
			// Início - Gabriel Aquino - (C0621885) - 03/02/2021 - Adequação do formato da data em PT e EN.	
			var i18nModel = this.getView().getModel("i18n").getResourceBundle();
			// Fim - Gabriel Aquino - (C0621885) - 03/02/2021 - Adequação do formato da data em PT e EN.	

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

			// Início - Gabriel Aquino - (C0621885) - 03/02/2021 - Adequação do formato da data em PT e EN.	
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
			// Fim - Gabriel Aquino - (C0621885) - 03/02/2021 - Adequação do formato da data em PT e EN.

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

		relevanciaReservaFormatter: function (relevancia) {
			var relevanciaDesc = "";

			switch (relevancia) {
			case "1":
				// Início - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
				relevanciaDesc = this.getView().getModel("i18n").getResourceBundle().getText("relevNunca");
				// Fim - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
				break;
			case "2":
				// Início - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
				relevanciaDesc = this.getView().getModel("i18n").getResourceBundle().getText("relevApartLib");
				// Fim - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
				break;
			case "3":
				// Início - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
				relevanciaDesc = this.getView().getModel("i18n").getResourceBundle().getText("relevImed");
				// Fim - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
				break;
			default:
				relevanciaDesc = "";
			}

			return relevanciaDesc;
		},

		orderConclusionDateTextFormatter: function (order) {
			var text = "";

			if (order) {
				if (order.CodNota === "" && order.TipoOrdem === "YPM" && order.PlanoManutencao !== "") { // Sem nota associada, tipo da ordem YPM
					// Início - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
					text = this.getView().getModel("i18n").getResourceBundle().getText("txtPO");
					// Fim - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
				} else if (order.CodNota !== "" && order.PlanoManutencao === "") { // Com nota associada
					if (order.NotifyRef) {
						var notePath = order.NotifyRef.__ref;
						var note = this.getView().getModel("oModelCockpitOM_BWHANA").getProperty("/" + notePath);

						if (note && note !== "" && note.DataConclusaoDesejado !== "") {
							// Início - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
							text = this.getView().getModel("i18n").getResourceBundle().getText("txtCDN");
							// Fim - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
						}
					} else {
						// Início - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
						text = this.getView().getModel("i18n").getResourceBundle().getText("txtDV");
						// Fim - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
					}
				} else if (order.CodNota === "") {
					// Início - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
					text = this.getView().getModel("i18n").getResourceBundle().getText("txtCDN");
					// Fim - Gabriel Aquino - (C0621885) - 11/11/2020 - Apontamento de texto i18n.
				}
			}

			return text;
		},

		noteInitDateTextFormatter: function (order) {
			var text = "";

			if (order) {
				if (order.CodNota.length > 0) {
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n. 
					text = this.getView().getModel("i18n").getResourceBundle().getText("dataHoraIncioDesej");
					// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n. 	

				} else {
					// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n. 
					text = this.getView().getModel("i18n").getResourceBundle().getText("dataHoraIni Fim");
					// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.	

				}
			}

			return text;
		},

		noteEndDateTextFormatter: function (order) {
			var text = "";

			if (order) {
				if (order.CodNota.length > 0) {
					text =
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n. 
						this.getView().getModel("i18n").getResourceBundle().getText("dataHoraConcluDesej");
					// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				} else {
					text =
						// Início - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n. 
						this.getView().getModel("i18n").getResourceBundle().getText("dataHoraFimBase");
					// Fim - Gabriel Aquino (C0621885) - 21/12/2020 - Adequação de texto i18n.
				}
			}

			return text;
		},

		formatterVencido: function (vencido) {
			if (vencido < 0) {
				return "Error";
			} else {
				return "Success";
			}

		},

		orderConclusionDateFormatter: function (order) {
			var text = "";

			if (order) {
				if (order.CodNota === "" && order.TipoOrdem === "YPM" && order.PlanoManutencao !== "") { // Sem nota associada, tipo da ordem YPM
					text = this.formatter.inputDateFormatter(order.DataInicioBase);
				} else if (order.CodNota !== "" && order.PlanoManutencao === "") { // Com nota associada
					if (order.NotifyRef) {
						var notePath = order.NotifyRef.__ref;
						var note = this.getView().getModel("oModelCockpitOM_BWHANA").getProperty("/" + notePath);

						if (note && note !== "" && note.DataConclusaoDesejado !== "") {
							text = this.formatter.inputDateFormatter(note.DataConclusaoDesejado);
						}
					} else {
						text = this.formatter.inputDateFormatter(order.DataVencimento);
					}
				} else if (order.CodNota === "") {
					text = this.formatter.inputDateFormatter(order.DataConclusaoBase);
				}
			}

			return text;
		},

		inputDateFormatterToSubmit: function (inputDate) {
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

		keysFromComboBox: function (key) {
			var returnKeys = "";

			if (key && key.length > 0) {
				returnKeys = key.split("/");
			}

			return returnKeys;
		}
	};

	return Formatter;

}, /* bExport= */ true);