sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/core/routing/History",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox"
], (Controller, Filter, FilterOperator, History, JSONModel, MessageBox) => {
    "use strict";

    const ENTITY_SET = "/ZP_LOAD_GRO";
    const SERVICE_NAMESPACE = "com.sap.gateway.srvd.zsd_loadapp_gro.v0001";
    const ACTION = "criarCargaCompleta";
    return Controller.extend("zbsploadappgro.controller.Load", {

        // Métodos e eventos
        onInit() {
            this.getOwnerComponent().getRouter()
                .getRoute("RouteLoad")
                .attachPatternMatched(this._onRouteMatched, this);
        },
        onNavBack(oEvent) {
            var sPreviousHash = History.getInstance().getPreviousHash();

            if (sPreviousHash !== undefined) {
                window.history.go(-1);
            } else {
                this.getOwnerComponent().getRouter().navTo("RouteMain", {}, true);
            }
        },
        _onRouteMatched: async function (oEvent) {
            var idVeiculo = decodeURIComponent(oEvent.getParameter("arguments").vehicleId);

            var oVeiculo = await this._requestVehicle(idVeiculo);
            this._setInitialModel(oVeiculo);

            this._readOrdensPend();
            this._readOrdensConc(oVeiculo.Placa);
            // await Promise.all([this._readOrdensPend()]);

        },
        _setInitialModel: function (oVeiculo) {
            var oGeral = {
                placa: oVeiculo.Placa,
                pesoAtual: 0,
                pesoTotal: oVeiculo.Capacidade * 1000,
                ordensConf: 0,
                ordensPend: 0,
                percentValue: 0,
                percentual: "0%"
            };
            this.getView().setModel(new JSONModel(oGeral), "modelGeral");
        },
        _requestVehicle: async function (idVeiculo) {
            const aVehicles = await this._requestEntity(
                "/ZI_VEICULOS_GRO",  //param 1
                new Filter("IdVeic", FilterOperator.EQ, idVeiculo) //param 2
            );

            if (aVehicles.length === 0) {
                //erro
                return;
            } else {
                return aVehicles[0];
            }


        },
        _requestEntity: async function (sPath, oFilter) {
            var oModel = this.getOwnerComponent().getModel();
            var oListBinding = oModel.bindList(sPath);

            if (oFilter) {
                oListBinding.filter(oFilter);
            }

            var aLinhas = await oListBinding.requestContexts(0, 500);


            return Promise.all(aLinhas.map(function (oContext) {
                return oContext.requestObject();
            }));
        },
        _readOrdensPend: async function () {
            var oModel = this.getOwnerComponent().getModel(); //Seleciona o odata model do app/raiz
            var oListBinding = oModel.bindList("/ZI_ORDENS_PEND");

            var aLinhas = await oListBinding.requestContexts(0, 500);

            var controller = this; //controller referenciado

            var aLinhasMapeadas = Promise.all(
                aLinhas.map(function (oContext) {
                    return oContext.requestObject();
                })
            ).then(function (data) {
                //seta o model da View com os resultados retornados
                debugger;
                var oModelPend = new JSONModel(data);
                controller.getView().setModel(oModelPend, "modelOrdensPend");
            }
            );

            // 

            // debugger;
        },
        _readOrdensConc: async function (placa) {
        //    var sPlaca = this.getView().getModel("modelGeral").getProperty("/placa");
           var aOrdensConc = await this._requestEntity(
            "/ZI_ORDENS_CONC",
            new Filter("Placa", FilterOperator.EQ, placa)
           );

           this.getView().setModel(new JSONModel(aOrdensConc), "modelOrdensConc");
           this._refreshSintese();
        },
        onPressAdd: function (oEvent) {
            var oSelectedItem = this.byId('table1').getSelectedItem();
            var oModelPend = this.getView().getModel("modelOrdensPend");
            var oModelConc = this.getView().getModel("modelOrdensConc");

            var aPend = oModelPend.getData();
            var aConc = oModelConc.getData();

            var oSelected = oSelectedItem.getBindingContext("modelOrdensPend").getObject();

            var oGeral = this.getView().getModel("modelGeral").getData();
            oGeral.percentValue = parseInt(parseInt(oGeral.pesoAtual + oSelected.Peso) / parseInt(oGeral.pesoTotal) * 100);
            if (oGeral.percentValue > 100) {
                MessageBox.error("Não é possível adicionar mais que a capacidade total.");
                return;
            }

            aConc.push(oSelected);
            oModelConc.setData(aConc);
            oModelConc.refresh();



            // pega o índice selecionado
            // splita a lista a partir do índice selecionado contando 1
            // item selecionado = C
            // listaExemplo = [A,B,C,D,E,F]

            // índice selecionado = 2
            // listaExemplo.corte(2,1)
            // listaExemplo = [A,B,D,E,F]

            var index = aPend.indexOf(oSelected);
            aPend.splice(index, 1);
            oModelPend.setData(aPend);
            oModelPend.refresh();
            this._refreshSintese();
        },
        onPresRem: function (oEvent) {
            var oSelectedItem = this.byId('table2').getSelectedItem();
            var oModelPend = this.getView().getModel("modelOrdensPend");
            var oModelConc = this.getView().getModel("modelOrdensConc");

            var aPend = oModelPend.getData();
            var aConc = oModelConc.getData();

            var oSelected = oSelectedItem.getBindingContext("modelOrdensConc").getObject();
            aPend.push(oSelected);
            oModelPend.setData(aPend);
            oModelPend.refresh();


            // pega o índice selecionado
            // splita a lista a partir do índice selecionado contando 1
            // item selecionado = C
            // listaExemplo = [A,B,C,D,E,F]

            // índice selecionado = 2
            // listaExemplo.corte(2,1)
            // listaExemplo = [A,B,D,E,F]

            var index = aConc.indexOf(oSelected);
            aConc.splice(index, 1);
            oModelConc.setData(aConc);
            oModelConc.refresh();

            this._refreshSintese();
        },
        _refreshSintese: function () {
            var oModel = this.getView().getModel("modelGeral");
            var oModelPend = this.getView().getModel("modelOrdensPend");
            var oModelConc = this.getView().getModel("modelOrdensConc");

            var oGeral = oModel.getData();
            var aPend = oModelPend.getData();
            var aConc = oModelConc.getData();

            // var oGeral = {
            //     placa: oVeiculo.Placa,
            //     pesoAtual: 0,
            //     pesoTotal: oVeiculo.Capacidade * 1000,
            //     ordensConf: 0,
            //     ordensPend: 0,
            //     percentValue: 0,
            //     percentual: "0%"
            // };

            // REDUCE
            // INIT
            oGeral.pesoAtual = aConc.reduce(
                function (vTotal, oItem) {
                    return vTotal + parseInt(oItem.Peso);
                }, 0
            );

            oGeral.ordensConf = aConc.length;
            oGeral.ordensPend = aPend.length;

            oGeral.percentValue = parseInt(parseInt(oGeral.pesoAtual) / parseInt(oGeral.pesoTotal) * 100);
            oGeral.percentual = oGeral.percentValue + "%";

            // if(oGeral.percentValue > 100){
            //     MessageBox.error("Não é possível adicionar mais que a capacidade total.");
            //     return;
            // }
            oModel.setData(oGeral);
            oModel.refresh();
        },
        onSalvar: async function(){
            try{
            var oModel = this.getOwnerComponent().getModel();

            var oGeral = this.getView().getModel("modelGeral").getData();

            var aItems = this.getView().getModel("modelOrdensConc").getData();

            var oActionBinding = this._getActionBinding();

            oActionBinding.setParameter("placa", oGeral.placa);
            oActionBinding.setParameter("peso_total", parseFloat(oGeral.pesoAtual).toFixed(3));

            var aItems = aItems.map(function (oItem, index) {
                return {
                    itemId: String(index),
                    peso: Number(oItem.Peso).toFixed(3),
                    ordem: oItem.Ordem,
                    um_peso: "KG"
                }
            });
            oActionBinding.setParameter("items", aItems);

            await oActionBinding.execute("$auto");

            oModel.refresh();

            MessageBox.show("Salvo com sucesso");
        } catch(oError) {
            console.log(oError);
            MessageBox.error("Erro ao salvar carregamento");
        }

        },
        _getActionBinding: function(){
            var oModel = this.getOwnerComponent().getModel();
            // ENTITYSET/SERVICE_NAMESPACE.NOME_ACTION(...)
            // var sActionPath = 'ZP_LOAD_GRO/com.sap.gateway.srvd.zsd_loadapp_gro.v0001.criarCargaCompleta(...)';
            var sActionPath = `${ENTITY_SET}/${SERVICE_NAMESPACE}.${ACTION}(...)`;
            return oModel.bindContext(sActionPath);
        }


    });
});