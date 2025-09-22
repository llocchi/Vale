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

		formatterDataNotaDiasEmAberto: function (dataCriacao) {
			var newDateD = "00",
				newDateM = "00",
				newDateY = "0000",
				finalDate = this.formatter.inputDateFormatter(dataCriacao, true);

			var dataAtual = new Date("yyyy/MM/dd");
			var oDataCricao = new Date(finalDate);

			var diffTime = Math.abs(dataAtual - oDataCricao);
			var diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

			return diffDays;
		},

		formatterVencido: function (bool) {
			if (bool !== undefined) {
				if (bool === 1) {
					return true;
				}
			}

			return false;
		},

		inputDateFormatter: function (inputDate, american) {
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
				if (american) {
					if ((newDateD + "/" + newDateM + "/" + newDateY) !== "00/00/0000") {
						finalDate = newDateY / +"/" + newDateM + "/" + newDateD;
					}
				} else {

					if ((newDateD + "/" + newDateM + "/" + newDateY) !== "00/00/0000") {
						finalDate = newDateD + "/" + newDateM + "/" + newDateY;
					}
				}
			}

			return finalDate;
		},

		orderAlertFormatter: function (order) {
			var bool = false;

			if (order) {
				// Início - Marcell Abreu (C0615452) - 07/07/2020 - Alteração no campo de data da lista
				/*if (order.CodNota === "" && order.TipoOrdem === "YPM" && order.PlanoManutencao === "") { // Sem nota associada, tipo da ordem YPM e sem plano de manutenção
					bool = true;
				} else if (order.CodNota !== "" && order.PlanoManutencao === ""){ // Com nota associada
					var promise = this.getNoteMaintenance();

					promise.then(function (param) {
						if (param !== "" && param.DataConclusaoDesejado === "") {
							bool = true;
						}
					});
				}*/
				if (order.DataVencimento == "" || order.DataVencimento == null ){
						bool = true;
				}
				// Fim - Marcell Abreu (C0615452) - 07/07/2020 - Alteração no campo de data da lista
			}

			return bool;
		},

		orderConclusionDateFormatter: function (order) {
			var text = "";

		// Inicio - Marcell Abreu (C0615452) - 07/07/2020 - Alteração no campo de data da lista
		/*	if (order) {
				if (order.CodNota === "" && order.TipoOrdem === "YPM" && order.PlanoManutencao !== "") { // Sem nota associada, tipo da ordem YPM
					text = "Data planejada da ordem: " + this.formatter.inputDateFormatter(order.DataInicioBase) + "";
				} else if (order.CodNota !== "" && order.PlanoManutencao === ""){ // Com nota associada
					var notePath = order.NotifyRef.__ref;
					var note = this.getView().getModel("oModelCockpitOM_BWHANA").getProperty("/" + notePath);

					if (note && note !== "" && note.DataConclusaoDesejado !== "") {
						text =  "Data de conclusão desejada da nota: " + this.formatter.inputDateFormatter(note.DataConclusaoDesejado) + "";
					}
				} else if (order.CodNota === "") {
					text = "Data da conclusão desejada da ordem: " + this.formatter.inputDateFormatter(order.DataConclusaoBase) + "";
				} 
			}*/
			
			if (order) {
				if (order.CodNota === "" && order.TipoOrdem === "YPM" && order.PlanoManutencao !== "") { // Sem nota associada, tipo da ordem YPM
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					text = this.getView().getModel("i18n").getResourceBundle().getText("txtDatTol") + this.formatter.inputDateFormatter(order.DataVencimento) + "";
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				} else if (order.CodNota !== "" && order.PlanoManutencao === ""){ // Com nota associada
					if ( order.DataVencimento !== "") {
						// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
						text =  this.getView().getModel("i18n").getResourceBundle().getText("txtDatConcl") + this.formatter.inputDateFormatter(order.DataVencimento) + "";
						// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					}
				} else if (order.CodNota === "") {
					// Início - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
					text = this.getView().getModel("i18n").getResourceBundle().getText("txtDatFim") + this.formatter.inputDateFormatter(order.DataVencimento) + "";
					// Fim - Gabriel Aquino - (C0621885) - 05/11/2020 - Apontamento de texto i18n.
				} 
			}
			// Fim - Marcell Abreu (C0615452) - 07/07/2020 - Alteração no campo de data da lista

			return text;
		}

		// errorOrderFormatter: function (tipoOrdem, objOrdem) {
		// 	if (tipoOrdem && tipoOrdem === "YPM") {

		// 	}
		// }
	};

	return Formatter;

}, /* bExport= */ true);