/**
 * bizd.selectrange — SAPUI5 single-field From/To selection range picker library.
 *
 * Map the namespace in the app's UI5 bootstrap (or includeDependency in ui5.yaml):
 *
 *     data-sap-ui-resourceroots='{"bizd.selectrange": "./resources/bizd/selectrange"}'
 *
 * then use it in any view with only the XML namespace:
 *
 *     <mvc:View ... xmlns:sr="bizd.selectrange">
 *         <sr:SelectRangePicker id="customerCodeFilter"/>
 */
sap.ui.define([
    "sap/ui/core/Lib",
    "sap/ui/core/library",
    "sap/m/library"
], function (Lib) {
    "use strict";

    /**
     * @namespace
     * @alias bizd.selectrange
     */
    var thisLib = Lib.init({
        apiVersion: 2,
        name: "bizd.selectrange",
        version: "${version}",
        dependencies: ["sap.ui.core", "sap.m"],
        types: [],
        interfaces: [],
        controls: [
            "bizd.selectrange.SelectRangePicker"
        ],
        elements: []
    });

    return thisLib;
});
