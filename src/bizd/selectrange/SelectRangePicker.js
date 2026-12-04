/**
 * bizd.selectrange.SelectRangePicker — single-field From/To range selector as one XML tag.
 *
 * A read-only field that opens a Popover with From and To inputs (each supporting
 * direct typing, clear icon, and Value Help), optional name sub-labels, and
 * Clear / Cancel / Apply in the footer.
 *
 * Usage:
 *   <mvc:View ... xmlns:sr="bizd.selectrange">
 *       <sr:SelectRangePicker id="customerCodeFilter"
 *           popupTitle="Customer Code Range"
 *           fromLabel="From Customer"
 *           toLabel="To Customer"
 *           rangeValueHelpRequest="onCustomerRangeValueHelp"/>
 */
sap.ui.define([
    "./library",
    "sap/ui/core/Control",
    "sap/m/Input",
    "./SelectRangePickerEngine"
], function (library, Control, Input, Engine) {
    "use strict";

    var SelectRangePicker = Control.extend("bizd.selectrange.SelectRangePicker", {
        metadata: {
            library: "bizd.selectrange",
            properties: {
                width:            { type: "sap.ui.core.CSSSize", defaultValue: "100%" },
                placeholder:      { type: "string", defaultValue: "" },
                popupTitle:       { type: "string", defaultValue: "" },
                fromLabel:        { type: "string", defaultValue: "" },
                toLabel:          { type: "string", defaultValue: "" },
                fromPlaceholder:  { type: "string", defaultValue: "" },
                toPlaceholder:    { type: "string", defaultValue: "" },
                hintText:         { type: "string", defaultValue: "" },
                emptySummaryText: { type: "string", defaultValue: "" },
                rangeSeparator:   { type: "string", defaultValue: " \u2192 " },
                valueHelpIconSrc: { type: "sap.ui.core.URI", defaultValue: "sap-icon://value-help" }
            },
            aggregations: {
                _input: { type: "sap.m.Input", multiple: false, visibility: "hidden" }
            },
            events: {
                /** Fired when the user clicks Value Help on the From or To input inside the popup. */
                rangeValueHelpRequest: {
                    parameters: {
                        target: { type: "string" }
                    }
                },
                /** Fired after every range change (Apply, Clear, setRange, clear). */
                change: {
                    parameters: {
                        from:     { type: "string" },
                        to:       { type: "string" },
                        fromName: { type: "string" },
                        toName:   { type: "string" },
                        text:     { type: "string" }
                    }
                }
            }
        },

        renderer: {
            apiVersion: 2,
            render: function (oRm, oControl) {
                oRm.openStart("div", oControl);
                oRm.class("bizSelectRangePicker");
                oRm.style("width", oControl.getWidth());
                oRm.openEnd();
                oRm.renderControl(oControl.getAggregation("_input"));
                oRm.close("div");
            }
        },

        init: function () {
            this.setAggregation("_input", new Input(this.getId() + "-input", { width: "100%" }));
        },

        onBeforeRendering: function () {
            this._getEngine();
        },

        exit: function () {
            if (this._oEngine) {
                this._oEngine.destroy();
                this._oEngine = null;
            }
        },

        getIdForLabel: function () {
            return this.getAggregation("_input").getIdForLabel();
        },

        // ── Public API ────────────────────────────────────────────────────────
        /** @returns {{from: string, to: string, fromName: string, toName: string, text: string}} */
        getValue: function () { return this._getEngine().getValue(); },
        /** @returns {{from: string, to: string}} */
        getRange: function () { return this._getEngine().getRange(); },
        /** @returns {boolean} */
        isEmpty: function () { return this._getEngine().isEmpty(); },
        setRange: function (sFrom, sTo, bSilent, sFromName, sToName) {
            this._getEngine().setRange(sFrom, sTo, bSilent, sFromName, sToName);
            return this;
        },
        setDraftValue: function (sTarget, sValue, sName) {
            this._getEngine().setDraftValue(sTarget, sValue, sName);
            return this;
        },
        clear: function (bSilent) {
            this._getEngine().clear(bSilent);
            return this;
        },
        open: function (bKeepDraft) {
            this._getEngine().open(bKeepDraft);
            return this;
        },

        // ── Settings that shape the popup: rebuild and preserve committed value ──
        setPopupTitle:       function (s) { return this._setAndRebuild("popupTitle", s); },
        setFromLabel:        function (s) { return this._setAndRebuild("fromLabel", s); },
        setToLabel:          function (s) { return this._setAndRebuild("toLabel", s); },
        setFromPlaceholder:  function (s) { return this._setAndRebuild("fromPlaceholder", s); },
        setToPlaceholder:    function (s) { return this._setAndRebuild("toPlaceholder", s); },
        setHintText:         function (s) { return this._setAndRebuild("hintText", s); },
        setEmptySummaryText: function (s) { return this._setAndRebuild("emptySummaryText", s); },
        setRangeSeparator:   function (s) { return this._setAndRebuild("rangeSeparator", s); },
        setValueHelpIconSrc: function (s) { return this._setAndRebuild("valueHelpIconSrc", s); },
        setPlaceholder: function (s) {
            this.setProperty("placeholder", s, true);
            this.getAggregation("_input").setPlaceholder(s || Engine.text("SRP_PLACEHOLDER"));
            return this;
        },

        _setAndRebuild: function (sName, vValue) {
            this.setProperty(sName, vValue, true);
            if (this._oEngine) {
                var oValue = this._oEngine.getValue();
                this._oEngine.destroy();
                this._oEngine = null;
                this._getEngine(oValue.from || oValue.to ? oValue : null);
            }
            return this;
        },

        _getEngine: function (oKeepValue) {
            if (this._oEngine) {
                return this._oEngine;
            }
            this._oEngine = Engine.create({
                input:            this.getAggregation("_input"),
                placeholder:      this.getPlaceholder() || undefined,
                popupTitle:       this.getPopupTitle() || undefined,
                fromLabel:        this.getFromLabel() || undefined,
                toLabel:          this.getToLabel() || undefined,
                fromPlaceholder:  this.getFromPlaceholder() || undefined,
                toPlaceholder:    this.getToPlaceholder() || undefined,
                hintText:         this.getHintText() || undefined,
                emptySummaryText: this.getEmptySummaryText() || undefined,
                rangeSeparator:   this.getRangeSeparator() || undefined,
                valueHelpIconSrc: this.getValueHelpIconSrc() || undefined,
                value:            oKeepValue || null,
                rangeValueHelpRequest: function (oArgs) {
                    this.fireRangeValueHelpRequest(oArgs);
                }.bind(this),
                change: function (oValue) {
                    this.fireChange(oValue);
                }.bind(this)
            });
            return this._oEngine;
        }
    });

    SelectRangePicker.normalizeRange = Engine.normalizeRange;
    SelectRangePicker.formatCodeLabel = Engine.formatCodeLabel;
    SelectRangePicker.formatCommittedText = Engine.formatCommittedText;

    return SelectRangePicker;
});
