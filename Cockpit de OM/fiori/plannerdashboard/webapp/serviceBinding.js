function initModel() {
	var sUrl = "/SAP_Gateway/odata/SAP/Z_GW_COCKPIT_OM_SRV/";
	var oModel = new sap.ui.model.odata.ODataModel(sUrl, true);
	sap.ui.getCore().setModel(oModel);
}