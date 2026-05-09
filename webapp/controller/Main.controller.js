sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], (Controller, Filter, FilterOperator) => {
    "use strict";

    return Controller.extend("zbsploadappgro.controller.Main", {

        // Métodos e eventos
        onInit() {
        },
        onLiveChangeVeic: function (oEvent) {
            const vlInput = oEvent.getParameter("value");
            var oTable = this.byId('tbVeic');
            var oBinding = oTable.getBinding("items");

            //Cria objeto de filtro composto
            var oFilter = new Filter({
                filters: [
                    new Filter({
                        path: 'Placa',
                        operator: FilterOperator.Contains,
                        value1: vlInput
                    }),
                    new Filter({
                        path: 'Modelo',
                        operator: FilterOperator.Contains,
                        value1: vlInput
                    })
                ],
                and: false // OR
            });

            //Filtra a partir do objeto de filtro
            oBinding.filter(oFilter);
        },
        onPressVeic(oEvent){
            var oContext = oEvent.getSource().getBindingContext();
            var idVeiculo = oContext.getProperty("IdVeic");
            

            this.getOwnerComponent().getRouter().navTo("RouteLoad", {
                vehicleId: encodeURIComponent(idVeiculo)
            });
        }



    });
});