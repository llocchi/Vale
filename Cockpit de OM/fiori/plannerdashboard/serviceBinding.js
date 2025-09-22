function initModel() {
	var sUrl = "/HIW_PRD/E/COCKPITOM/XS_APP/ZBPODATAPMCOCKPITOM.xsodata/";
	var oModel = new sap.ui.model.odata.ODataModel(sUrl, true);
	sap.ui.getCore().setModel(oModel);
}