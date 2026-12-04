/**
 * bizd.selectrange.SelectRangePickerEngine — the logic behind bizd.selectrange.SelectRangePicker.
 *
 * Turns any sap.m.Input into a single-field From/To range selector (read-only field +
 * Popover with From and To inputs, Value Help support, name sub-labels, and
 * Clear / Cancel / Apply in the footer).
 */
sap.ui.define([
    "sap/ui/base/Object",
    "sap/ui/core/Lib",
    "sap/ui/model/json/JSONModel",
    "sap/m/Popover",
    "sap/m/VBox",
    "sap/m/Label",
    "sap/m/Input",
    "sap/m/Text",
    "sap/m/Toolbar",
    "sap/m/ToolbarSpacer",
    "sap/m/Button",
    "sap/ui/core/Icon",
    "sap/base/strings/formatMessage"
], function (BaseObject, Lib, JSONModel, Popover, VBox, Label, Input, Text, Toolbar, ToolbarSpacer, Button, Icon, formatMessage) {
    "use strict";

    var MODEL = "srp";

    // Built-in English fallback when messagebundle.properties cannot be loaded (e.g. IIS 404 on .properties).
    var DEFAULT_TEXTS = {
        SRP_PLACEHOLDER: "Any code \u2014 pick a code or range",
        SRP_POPUP_TITLE: "Code Range",
        SRP_FROM_LABEL: "From",
        SRP_TO_LABEL: "To",
        SRP_FROM_PLACEHOLDER: "Select From",
        SRP_TO_PLACEHOLDER: "Select To",
        SRP_HINT: "Enter or pick From and To. Leave To empty for one item.",
        SRP_EMPTY_SUMMARY: "No code selected \u2014 all codes",
        SRP_PICK_TO: "{0} \u2192 pick To (or Apply for one)",
        SRP_CLEAR: "Clear",
        SRP_CANCEL: "Cancel",
        SRP_APPLY: "Apply"
    };

    var oBundle;
    function text(sKey, aArgs) {
        var sText;
        try {
            oBundle = oBundle || Lib.getResourceBundleFor("bizd.selectrange");
            sText = oBundle && oBundle.getText(sKey, aArgs, true);
        } catch (e) {
            sText = undefined;
        }
        if (sText === undefined || sText === null || sText === sKey) {
            sText = DEFAULT_TEXTS[sKey] !== undefined
                ? formatMessage(DEFAULT_TEXTS[sKey], aArgs || [])
                : sKey;
        }
        return sText;
    }

    /**
     * Format a code with its optional name as "code (name)" so hyphens in codes/names
     * or range separators never collide visually.
     */
    function formatCodeLabel(sCode, sName) {
        var c = (sCode || "").trim();
        var n = (sName || "").trim();
        if (!c) {
            return "";
        }
        return n ? c + " (" + n + ")" : c;
    }

    /**
     * Normalize raw From/To values (and optional display names) into a canonical range object.
     * - Single From (empty To) collapses to { from, to: from } for exact matching.
     * - Reversed bounds (from > to) are swapped automatically along with their names.
     * - Empty From with non-empty To stays open-ended { from: "", to }.
     */
    function normalizeRange(sFrom, sTo, sFromName, sToName) {
        var f = (sFrom || "").trim();
        var t = (sTo || "").trim();
        var fn = f ? (sFromName || "").trim() : "";
        var tn = t ? (sToName || "").trim() : "";

        if (!f && !t) {
            return { from: "", to: "", fromName: "", toName: "" };
        }
        if (f && !t) {
            return { from: f, to: f, fromName: fn, toName: fn };
        }
        if (f && t && f > t) {
            return { from: t, to: f, fromName: tn, toName: fn };
        }
        if (f === t) {
            var sName = fn || tn;
            return { from: f, to: t, fromName: sName, toName: sName };
        }
        return { from: f, to: t, fromName: fn, toName: tn };
    }

    function formatCommittedText(sFrom, sTo, sFromName, sToName, sRangeSeparator) {
        var sSep = sRangeSeparator || " \u2192 ";
        if (!sFrom && !sTo) {
            return "";
        }
        if (!sFrom && sTo) {
            return "\u2264 " + formatCodeLabel(sTo, sToName);
        }
        if (sFrom === sTo || !sTo) {
            return formatCodeLabel(sFrom, sFromName || sToName);
        }
        return formatCodeLabel(sFrom, sFromName) + sSep + formatCodeLabel(sTo, sToName);
    }

    var Engine = BaseObject.extend("bizd.selectrange.SelectRangePickerEngine", {

        constructor: function (mOptions) {
            BaseObject.call(this);
            if (!mOptions || !mOptions.input) {
                throw new Error("bizd.selectrange.SelectRangePickerEngine: 'input' (sap.m.Input) is required");
            }
            this._oInput = mOptions.input;
            this._fnChange = mOptions.change || null;
            this._fnValueHelp = mOptions.rangeValueHelpRequest || null;

            this._sPopupTitle = mOptions.popupTitle || text("SRP_POPUP_TITLE");
            this._sFromLabel = mOptions.fromLabel || text("SRP_FROM_LABEL");
            this._sToLabel = mOptions.toLabel || text("SRP_TO_LABEL");
            this._sFromPlaceholder = mOptions.fromPlaceholder || text("SRP_FROM_PLACEHOLDER");
            this._sToPlaceholder = mOptions.toPlaceholder || text("SRP_TO_PLACEHOLDER");
            this._sHintText = mOptions.hintText || text("SRP_HINT");
            this._sEmptySummaryText = mOptions.emptySummaryText || text("SRP_EMPTY_SUMMARY");
            this._sRangeSeparator = mOptions.rangeSeparator || " \u2192 ";
            this._sIconSrc = mOptions.valueHelpIconSrc || "sap-icon://value-help";

            this._oValue = { from: "", to: "", fromName: "", toName: "", text: "" };
            this._oModel = new JSONModel({
                popupTitle: this._sPopupTitle,
                fromLabel: this._sFromLabel,
                toLabel: this._sToLabel,
                fromPlaceholder: this._sFromPlaceholder,
                toPlaceholder: this._sToPlaceholder,
                hintText: this._sHintText,
                emptySummaryText: this._sEmptySummaryText,
                draft: {
                    from: "",
                    to: "",
                    fromName: "",
                    toName: "",
                    summary: this._sEmptySummaryText
                }
            });

            this._setupInput(mOptions.placeholder);

            if (mOptions.value && (mOptions.value.from || mOptions.value.to)) {
                this.setRange(
                    mOptions.value.from,
                    mOptions.value.to,
                    true,
                    mOptions.value.fromName,
                    mOptions.value.toName
                );
            }
        },

        // ── Public API ────────────────────────────────────────────────────────
        getValue: function () {
            return Object.assign({}, this._oValue);
        },

        getRange: function () {
            return { from: this._oValue.from, to: this._oValue.to };
        },

        isEmpty: function () {
            return !this._oValue.from && !this._oValue.to;
        },

        setRange: function (sFrom, sTo, bSilent, sFromName, sToName) {
            var oNorm = normalizeRange(sFrom, sTo, sFromName, sToName);
            this._commit(oNorm.from, oNorm.to, oNorm.fromName, oNorm.toName, bSilent);
        },

        clear: function (bSilent) {
            this._commit("", "", "", "", bSilent);
        },

        open: function (bKeepDraft) {
            var oPopover = this._getPopover();
            if (!bKeepDraft) {
                this._setDraft(this._oValue.from, this._oValue.to, this._oValue.fromName, this._oValue.toName);
            }
            if (!oPopover.isOpen()) {
                oPopover.openBy(this._oInput);
            }
        },

        setDraftValue: function (sTarget, sValue, sName) {
            var bTo = sTarget === "to";
            var sClean = (sValue || "").trim();
            var sCleanName = sClean ? (sName || "").trim() : "";
            var sFrom = bTo ? (this._oModel.getProperty("/draft/from") || "") : sClean;
            var sTo = bTo ? sClean : (this._oModel.getProperty("/draft/to") || "");
            var sFromName = bTo ? (this._oModel.getProperty("/draft/fromName") || "") : sCleanName;
            var sToName = bTo ? sCleanName : (this._oModel.getProperty("/draft/toName") || "");
            this._setDraft(sFrom, sTo, sFromName, sToName);
            this.open(true);
        },

        destroy: function () {
            if (this._oPopover) {
                this._oPopover.destroy();
                this._oPopover = null;
            }
            if (this._oInput && !this._oInput.isDestroyed()) {
                this._oInput.detachValueHelpRequest(this._onInputOpen, this);
            }
            if (this._oModel) {
                this._oModel.destroy();
                this._oModel = null;
            }
            BaseObject.prototype.destroy.apply(this, arguments);
        },

        // ── Internals ─────────────────────────────────────────────────────────
        _setupInput: function (sPlaceholder) {
            var oInput = this._oInput;
            oInput.setShowValueHelp(true);
            oInput.setValueHelpOnly(true);
            oInput.setValueHelpIconSrc(this._sIconSrc);
            if (sPlaceholder || !oInput.getPlaceholder()) {
                oInput.setPlaceholder(sPlaceholder || text("SRP_PLACEHOLDER"));
            }
            oInput.setValue("");
            oInput.setTooltip("");
            oInput.attachValueHelpRequest(this._onInputOpen, this);
        },

        _onInputOpen: function () {
            this.open(false);
        },

        _formatDraftSummary: function (sFrom, sTo, sFromName, sToName) {
            var f = (sFrom || "").trim();
            var t = (sTo || "").trim();
            if (!f && !t) {
                return this._sEmptySummaryText;
            }
            if (f && !t) {
                return text("SRP_PICK_TO", [formatCodeLabel(f, sFromName)]);
            }
            if (!f && t) {
                return "\u2264 " + formatCodeLabel(t, sToName);
            }
            var oNorm = normalizeRange(f, t, sFromName, sToName);
            return formatCommittedText(oNorm.from, oNorm.to, oNorm.fromName, oNorm.toName, this._sRangeSeparator);
        },

        _setDraft: function (sFrom, sTo, sFromName, sToName) {
            var f = sFrom || "";
            var t = sTo || "";
            var fn = f ? (sFromName || "") : "";
            var tn = t ? (sToName || "") : "";
            this._oModel.setProperty("/draft", {
                from: f,
                to: t,
                fromName: fn,
                toName: tn,
                summary: this._formatDraftSummary(f, t, fn, tn)
            });
        },

        _refreshDraftSummary: function () {
            var oDraft = this._oModel.getProperty("/draft") || {};
            this._oModel.setProperty(
                "/draft/summary",
                this._formatDraftSummary(oDraft.from, oDraft.to, oDraft.fromName, oDraft.toName)
            );
        },

        _commit: function (sFrom, sTo, sFromName, sToName, bSilent) {
            var sText = formatCommittedText(sFrom, sTo, sFromName, sToName, this._sRangeSeparator);
            this._oValue = {
                from: sFrom || "",
                to: sTo || "",
                fromName: sFromName || "",
                toName: sToName || "",
                text: sText
            };
            this._oInput.setValue(sText);
            this._oInput.setTooltip(sText);
            if (!bSilent && this._fnChange) {
                this._fnChange(this.getValue());
            }
        },

        _applyDraft: function () {
            var oDraft = this._oModel.getProperty("/draft") || {};
            var oNorm = normalizeRange(oDraft.from, oDraft.to, oDraft.fromName, oDraft.toName);
            this._commit(oNorm.from, oNorm.to, oNorm.fromName, oNorm.toName, false);
            if (this._oPopover) {
                this._oPopover.close();
            }
        },

        _getPopover: function () {
            if (this._oPopover) {
                return this._oPopover;
            }
            var that = this;

            var fnMakeField = function (sTarget, sLabelPath, sValuePath, sNamePath, sPlaceholderPath) {
                var oInput = new Input({
                    width: "100%",
                    value: "{" + MODEL + ">" + sValuePath + "}",
                    placeholder: "{" + MODEL + ">" + sPlaceholderPath + "}",
                    showValueHelp: true,
                    showClearIcon: true,
                    liveChange: function (oEvent) {
                        var sVal = oEvent.getParameter("value");
                        that._oModel.setProperty(sValuePath, sVal);
                        // Manual typing invalidates any previously picked display name
                        that._oModel.setProperty(sNamePath, "");
                        that._refreshDraftSummary();
                    },
                    submit: function () {
                        var oDraft = that._oModel.getProperty("/draft") || {};
                        if ((oDraft.from || "").trim() || (oDraft.to || "").trim()) {
                            that._applyDraft();
                        }
                    },
                    valueHelpRequest: function () {
                        if (that._fnValueHelp) {
                            that._fnValueHelp({ target: sTarget });
                        }
                    }
                });

                var oNameText = new Text({
                    text: "{" + MODEL + ">" + sNamePath + "}",
                    visible: "{= !!${" + MODEL + ">" + sNamePath + "} }"
                }).addStyleClass("bizSrFieldName");

                return new VBox({
                    width: "100%",
                    renderType: "Bare",
                    items: [
                        new Label({
                            text: "{" + MODEL + ">" + sLabelPath + "}"
                        }).addStyleClass("bizSrFieldLabel"),
                        oInput,
                        oNameText
                    ]
                }).addStyleClass("bizSrField");
            };

            var oFromField = fnMakeField("from", "/fromLabel", "/draft/from", "/draft/fromName", "/fromPlaceholder");
            var oToField = fnMakeField("to", "/toLabel", "/draft/to", "/draft/toName", "/toPlaceholder");

            this._oPopover = new Popover({
                showHeader: false,
                placement: "Bottom",
                contentWidth: "24rem",
                content: [
                    new VBox({
                        width: "100%",
                        renderType: "Bare",
                        items: [
                            new Text({
                                text: "{" + MODEL + ">/popupTitle}"
                            }).addStyleClass("bizSrTitle"),
                            oFromField,
                            oToField,
                            new Text({
                                text: "{" + MODEL + ">/hintText}"
                            }).addStyleClass("bizSrHint")
                        ]
                    }).addStyleClass("bizSrBody")
                ],
                footer: new Toolbar({
                    content: [
                        new Icon({ src: "sap-icon://filter" }).addStyleClass("bizSrSummaryIcon"),
                        new Text({
                            text: "{" + MODEL + ">/draft/summary}"
                        }).addStyleClass("bizSrSummary"),
                        new ToolbarSpacer(),
                        new Button({
                            text: text("SRP_CLEAR"),
                            type: "Transparent",
                            press: function () {
                                that.clear(false);
                                that._oPopover.close();
                            }
                        }),
                        new Button({
                            text: text("SRP_CANCEL"),
                            type: "Transparent",
                            press: function () {
                                that._oPopover.close();
                            }
                        }),
                        new Button({
                            text: text("SRP_APPLY"),
                            type: "Emphasized",
                            enabled: "{= !!(${" + MODEL + ">/draft/from} || ${" + MODEL + ">/draft/to}) }",
                            press: function () {
                                that._applyDraft();
                            }
                        })
                    ]
                }).addStyleClass("bizSrFooter")
            }).addStyleClass("bizSrPopover");

            this._oPopover.setModel(this._oModel, MODEL);
            this._oInput.addDependent(this._oPopover);
            return this._oPopover;
        }
    });

    Engine.create = function (mOptions) {
        return new Engine(mOptions);
    };
    Engine.normalizeRange = normalizeRange;
    Engine.formatCodeLabel = formatCodeLabel;
    Engine.formatCommittedText = formatCommittedText;
    Engine.text = text;

    return Engine;
});
