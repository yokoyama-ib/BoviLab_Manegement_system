/**
 * ==============================================================================
 * BoviData Common JavaScript Library (bovidata-common.js)
 * - Navigation & Slide switching (iframe / postMessage / standalone support)
 * - Calendar-based Period Presets & < / > Stepper Helpers
 * - Shared Searchable Combobox UI (for Farm / Cow selectors)
 * - Unified Thresholds Store, Sync & Red/Yellow/Green 3-Zone Evaluation
 * - Cross-view Record Override Synchronization (Portal <-> Dashboard Views)
 * ==============================================================================
 */

(function (window) {
  "use strict";

  var BoviData = window.BoviData || {};
  BoviData.OVERRIDE_STORAGE_KEY = "bovidata_record_overrides_v1";
  BoviData.THRESHOLDS_STORAGE_KEY = "bovidata_user_thresholds_v4";

  // ----------------------------------------------------------------------------
  // 0. Shared Common UI Styles Injection (Searchable Combobox & Period Stepper)
  // ----------------------------------------------------------------------------
  BoviData.ensureCommonStyles = function () {
    if (typeof document === "undefined" || document.getElementById("bovidata-common-ui-styles")) return;
    var style = document.createElement("style");
    style.id = "bovidata-common-ui-styles";
    style.textContent = [
      ".bovidata-combo-wrapper { position: relative; display: inline-flex; align-items: center; }",
      ".bovidata-combo-trigger { display: inline-flex; align-items: center; gap: 5px; cursor: pointer; font-size: 12px; font-weight: 700; color: #0f172a; padding: 2px 4px; user-select: none; max-width: 320px; }",
      ".bovidata-combo-trigger-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 295px; }",
      ".bovidata-combo-arrow { width: 12px !important; height: 12px !important; display: inline-block !important; color: #64748b; transition: transform 0.2s ease; flex-shrink: 0; }",
      ".bovidata-combo-menu { display: none; position: absolute; top: calc(100% + 6px); left: 0; min-width: 260px; max-width: 380px; background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 8px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.15), 0 8px 10px -6px rgba(0,0,0,0.1); z-index: 1200; padding: 8px; box-sizing: border-box; }",
      ".bovidata-combo-search-wrap { position: relative; margin-bottom: 8px; }",
      ".bovidata-combo-search-wrap svg { width: 14px !important; height: 14px !important; display: block !important; flex-shrink: 0; }",
      ".bovidata-combo-search-input { width: 100%; padding: 6px 10px 6px 28px; font-size: 12px; border: 1px solid #cbd5e1; border-radius: 6px; outline: none; box-sizing: border-box; color: #0f172a; background: #ffffff; }",
      ".bovidata-combo-search-input:focus { border-color: #0284c7; }",
      ".bovidata-combo-list { max-height: 240px; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; }",
      ".bovidata-combo-opt { padding: 6px 10px; border-radius: 6px; font-size: 12px; color: #334155; cursor: pointer; display: flex; align-items: center; justify-content: space-between; text-align: left; }",
      ".bovidata-combo-opt:hover { background: #f1f5f9; color: #0f172a; }",
      ".bovidata-combo-opt.selected { background: #e0f2fe; color: #0369a1; font-weight: 700; }",
      ".bovidata-period-step-btn { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; border-radius: 5px; border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; font-size: 12px; font-weight: 800; cursor: pointer; padding: 0; line-height: 1; transition: all 0.15s ease; user-select: none; }",
      ".bovidata-period-step-btn:hover:not(:disabled) { background: #e0f2fe; border-color: #38bdf8; color: #0284c7; }",
      ".bovidata-period-step-btn:disabled { opacity: 0.4; cursor: default; }"
    ].join("\n");
    (document.head || document.documentElement).appendChild(style);
  };

  // ----------------------------------------------------------------------------
  // 0.1 Unified Item Color Themes (Single Source of Truth for Scatter Charts & Reports)
  // ----------------------------------------------------------------------------
  var RAW_ITEM_THEMES = {
    NEFA: {
      name: "NEFA",
      color: "#f59e0b",
      dark: "#b45309",
      bandFill: "rgba(245, 158, 11, 0.12)",
      freshBandFill: "rgba(245, 158, 11, 0.06)",
      bandStroke: "#fde68a",
      pointFill: "rgba(245, 158, 11, 0.75)",
      stroke: "#b45309",
      pointStroke: "#b45309",
      band: "rgba(245, 158, 11, 0.12)"
    },
    BHBA: {
      name: "BHBA",
      color: "#8b5cf6",
      dark: "#6d28d9",
      bandFill: "rgba(139, 92, 246, 0.12)",
      freshBandFill: "rgba(139, 92, 246, 0.06)",
      bandStroke: "#ddd6fe",
      pointFill: "rgba(139, 92, 246, 0.75)",
      stroke: "#6d28d9",
      pointStroke: "#6d28d9",
      band: "rgba(139, 92, 246, 0.12)"
    },
    Calcium: {
      name: "Calcium",
      color: "#0284c7",
      dark: "#0369a1",
      bandFill: "rgba(2, 132, 199, 0.12)",
      freshBandFill: "rgba(2, 132, 199, 0.06)",
      bandStroke: "#bae6fd",
      pointFill: "rgba(2, 132, 199, 0.75)",
      stroke: "#0369a1",
      pointStroke: "#0369a1",
      band: "rgba(2, 132, 199, 0.12)"
    },
    BUN: {
      name: "BUN",
      color: "#10b981",
      dark: "#047857",
      bandFill: "rgba(16, 185, 129, 0.12)",
      freshBandFill: "rgba(16, 185, 129, 0.06)",
      bandStroke: "#a7f3d0",
      pointFill: "rgba(16, 185, 129, 0.75)",
      stroke: "#047857",
      pointStroke: "#047857",
      band: "rgba(16, 185, 129, 0.12)"
    },
    Magnesium: {
      name: "Magnesium",
      color: "#06b6d4",
      dark: "#0891b2",
      bandFill: "rgba(6, 182, 212, 0.12)",
      freshBandFill: "rgba(6, 182, 212, 0.06)",
      bandStroke: "#a5f3fc",
      pointFill: "rgba(6, 182, 212, 0.75)",
      stroke: "#0891b2",
      pointStroke: "#0891b2",
      band: "rgba(6, 182, 212, 0.12)"
    },
    Phosphate: {
      name: "Phosphate",
      color: "#e11d48",
      dark: "#be123c",
      bandFill: "rgba(225, 29, 72, 0.12)",
      freshBandFill: "rgba(225, 29, 72, 0.06)",
      bandStroke: "#fecdd3",
      pointFill: "rgba(225, 29, 72, 0.75)",
      stroke: "#be123c",
      pointStroke: "#be123c",
      band: "rgba(225, 29, 72, 0.12)"
    },
    Albumin: {
      name: "Albumin",
      color: "#0284c7",
      dark: "#0369a1",
      bandFill: "rgba(2, 132, 199, 0.12)",
      freshBandFill: "rgba(2, 132, 199, 0.06)",
      bandStroke: "#bae6fd",
      pointFill: "rgba(2, 132, 199, 0.75)",
      stroke: "#0369a1",
      pointStroke: "#0369a1",
      band: "rgba(2, 132, 199, 0.12)"
    },
    TotalProtein: {
      name: "Total Protein",
      color: "#6366f1",
      dark: "#4f46e5",
      bandFill: "rgba(99, 102, 241, 0.12)",
      freshBandFill: "rgba(99, 102, 241, 0.06)",
      bandStroke: "#c7d2fe",
      pointFill: "rgba(99, 102, 241, 0.75)",
      stroke: "#4f46e5",
      pointStroke: "#4f46e5",
      band: "rgba(99, 102, 241, 0.12)"
    },
    Globulin: {
      name: "Globulin",
      color: "#8b5cf6",
      dark: "#6d28d9",
      bandFill: "rgba(139, 92, 246, 0.12)",
      freshBandFill: "rgba(139, 92, 246, 0.06)",
      bandStroke: "#ddd6fe",
      pointFill: "rgba(139, 92, 246, 0.75)",
      stroke: "#6d28d9",
      pointStroke: "#6d28d9",
      band: "rgba(139, 92, 246, 0.12)"
    },
    AGratio: {
      name: "A/G ratio",
      color: "#0d9488",
      dark: "#0f766e",
      bandFill: "rgba(13, 148, 136, 0.12)",
      freshBandFill: "rgba(13, 148, 136, 0.06)",
      bandStroke: "#99f6e4",
      pointFill: "rgba(13, 148, 136, 0.75)",
      stroke: "#0f766e",
      pointStroke: "#0f766e",
      band: "rgba(13, 148, 136, 0.12)"
    },
    Cholesterol: {
      name: "Cholesterol",
      color: "#0d9488",
      dark: "#0f766e",
      bandFill: "rgba(13, 148, 136, 0.12)",
      freshBandFill: "rgba(13, 148, 136, 0.06)",
      bandStroke: "#99f6e4",
      pointFill: "rgba(13, 148, 136, 0.75)",
      stroke: "#0f766e",
      pointStroke: "#0f766e",
      band: "rgba(13, 148, 136, 0.12)"
    },
    Bilirubin: {
      name: "Bilirubin",
      color: "#e11d48",
      dark: "#be123c",
      bandFill: "rgba(225, 29, 72, 0.12)",
      freshBandFill: "rgba(225, 29, 72, 0.06)",
      bandStroke: "#fecdd3",
      pointFill: "rgba(225, 29, 72, 0.75)",
      stroke: "#be123c",
      pointStroke: "#be123c",
      band: "rgba(225, 29, 72, 0.12)"
    },
    IgG: {
      name: "IgG (Serum / Colostrum)",
      color: "#2563eb",
      dark: "#1d4ed8",
      bandFill: "rgba(37, 99, 235, 0.12)",
      freshBandFill: "rgba(37, 99, 235, 0.06)",
      bandStroke: "#bfdbfe",
      pointFill: "rgba(37, 99, 235, 0.75)",
      stroke: "#1d4ed8",
      pointStroke: "#1d4ed8",
      band: "rgba(37, 99, 235, 0.12)"
    },
    Brix: {
      name: "Brix (%)",
      color: "#d97706",
      dark: "#b45309",
      bandFill: "rgba(217, 119, 6, 0.12)",
      freshBandFill: "rgba(217, 119, 6, 0.06)",
      bandStroke: "#fde68a",
      pointFill: "rgba(217, 119, 6, 0.75)",
      stroke: "#b45309",
      pointStroke: "#b45309",
      band: "rgba(217, 119, 6, 0.12)"
    },
    TotalSolids: {
      name: "Total Solids",
      color: "#7c3aed",
      dark: "#6d28d9",
      bandFill: "rgba(124, 58, 237, 0.12)",
      freshBandFill: "rgba(124, 58, 237, 0.06)",
      bandStroke: "#ddd6fe",
      pointFill: "rgba(124, 58, 237, 0.75)",
      stroke: "#6d28d9",
      pointStroke: "#6d28d9",
      band: "rgba(124, 58, 237, 0.12)"
    }
  };

  // Build unified lookup dictionary (supports all alias keys)
  var ITEM_THEMES = {};
  var aliasMap = {
    NEFA: ["NEFA", "nefa"],
    BHBA: ["BHBA", "bhba", "BHB", "bhb"],
    Calcium: ["Calcium", "calcium", "Ca", "ca"],
    BUN: ["BUN", "bun"],
    Magnesium: ["Magnesium", "magnesium", "Mg", "mg"],
    Phosphate: ["Phosphate", "phosphate", "IP", "ip"],
    Albumin: ["Albumin", "albumin", "alb", "ALB", "Albumine", "albumine"],
    TotalProtein: ["Total Protein", "total protein", "TotalProtein", "tp", "TP"],
    Globulin: ["Globulin", "globulin", "glob", "Glob"],
    AGratio: ["A/G ratio", "a/g ratio", "ag", "AG", "A/G"],
    Cholesterol: ["Cholesterol", "cholesterol", "cho", "CHO", "TC", "tc", "Total Cholesterol", "total cholesterol"],
    Bilirubin: ["Bilirubin", "bilirubin", "tb", "TB"],
    IgG: ["IgG", "igg", "IgG (Serum / Colostrum)"],
    Brix: ["Brix", "brix", "Brix (%)"],
    TotalSolids: ["Total Solids", "total solids"]
  };

  Object.keys(aliasMap).forEach(function (canonKey) {
    var themeObj = RAW_ITEM_THEMES[canonKey];
    if (!themeObj) return;
    aliasMap[canonKey].forEach(function (alias) {
      ITEM_THEMES[alias] = themeObj;
    });
  });

  BoviData.ITEM_THEMES = ITEM_THEMES;
  BoviData.getItemTheme = function (keyOrName) {
    if (!keyOrName) return RAW_ITEM_THEMES.NEFA;
    return ITEM_THEMES[keyOrName] || ITEM_THEMES[keyOrName.trim()] || RAW_ITEM_THEMES.NEFA;
  };

  // ----------------------------------------------------------------------------
  // 0.2 Shared Chart Toolbar Component (Single Source of Truth for Scatter Views)
  // ----------------------------------------------------------------------------
  BoviData.buildChartToolbarHtml = function (config) {
    config = config || {};
    var xAxisLabel = config.xAxisLabel || "DIM";
    var tabGroupId = config.tabGroupId || "itemTabGroup";
    var onTabClickFn = config.onTabClickFn || "scrollToChart";
    var tabs = config.tabs || [];
    var hasStageFilter = config.hasStageFilter !== false;
    var hasXAxisToggle = config.hasXAxisToggle !== false;
    var stageOptions = config.stageOptions || ["Close-up", "Fresh", "All"];
    var showTotalTests = !!config.showTotalTests;

    // Row 1: Left Filters
    var html = [
      '<div class="control-panel">',
      '  <div class="control-row-filters" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;">',
      '    <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">',
      '      <!-- 1. Sample Size (Common Global Metric) -->',
      '      <div class="ctrl-box" style="font-weight: 700; color: #0f172a; background: #f8fafc; border: 1px solid #cbd5e1; padding: 5px 12px; border-radius: 6px; font-size: 13px;">',
      '        <span style="color: #64748b; font-weight: 600;">Sample Size:</span> <strong id="toolbarSampleSize" style="color: #0f172a; font-weight: 800;">-</strong> <span id="toolbarSampleExcl" style="font-size: 11px; color: #64748b; font-weight: normal;">(excl. -)</span>',
      '      </div>',
      '      <!-- 2. Farm / Period Selection -->',
      '      <div class="farm-select-pill">',
      '        <span style="color: var(--text-muted, #64748b); font-weight: 700;">Farm:</span>',
      '        <select id="farmSelect" onchange="onFarmChange()"></select>',
      '      </div>',
      '      <div class="ctrl-box" id="periodPresetBox">',
      '        <select id="periodPresetSelect" onchange="onPeriodPresetChange(this.value)">',
      '          <option value="all" selected>Full</option>',
      '          <option value="1M">Month</option>',
      '          <option value="3M">Quarter</option>',
      '          <option value="1Y">Year</option>',
      '          <option value="custom" style="display:none">Custom</option>',
      '        </select>',
      '      </div>',
      '      <!-- Range Start / End (DIM mode only) -->',
      '      <div class="ctrl-box" id="periodDropdownGroup">',
      '        <label for="rangeStartSelect"><span>Period:</span></label>',
      '        <select id="rangeStartSelect" onchange="onRangeChange()"></select>',
      '        <span style="color: #94a3b8; font-size: 12px;">to</span>',
      '        <select id="rangeEndSelect" onchange="onRangeChange()"></select>',
      '      </div>'
    ];

    if (showTotalTests) {
      html.push(
        '      <div class="ctrl-box" style="font-weight: 700; color: #0284c7;" title="Extracted total tests">',
        '        <span id="totalTestsCount">0 tests</span>',
        '      </div>'
      );
    }

    html.push(
      '      <!-- Date Mode Period Preset Buttons (Date mode only) -->',
      '      <div class="ctrl-box" id="datePeriodBtnGroup" style="display: none; align-items: center; gap: 6px;">',
      '        <label><span style="color: var(--text-muted, #64748b); font-weight: 700;">Period:</span></label>',
      '        <div class="tab-group" id="datePresetButtons" style="display: flex; gap: 4px;">',
      '          <button type="button" class="tab-btn" data-preset="1M" onclick="setDatePreset(\'1M\')">1M</button>',
      '          <button type="button" class="tab-btn" data-preset="3M" onclick="setDatePreset(\'3M\')">3M</button>',
      '          <button type="button" class="tab-btn" data-preset="6M" onclick="setDatePreset(\'6M\')">6M</button>',
      '          <button type="button" class="tab-btn active" data-preset="1Y" onclick="setDatePreset(\'1Y\')">1Y</button>',
      '          <button type="button" class="tab-btn" data-preset="All" onclick="setDatePreset(\'All\')">All</button>',
      '        </div>',
      '      </div>',
      '      <!-- Trend Split Selector (Borders: 0, 1, 2) -->',
      '      <div class="ctrl-box" id="trendControlBox">',
      '        <label for="trendSelect"><span>Trend:</span></label>',
      '        <select id="trendSelect" onchange="onTrendChange()">',
      '          <option value="0">Off (0)</option>',
      '          <option value="1">1 Border (2P)</option>',
      '          <option value="2">2 Borders (3P)</option>',
      '        </select>',
      '      </div>',
      '      <!-- Border 1 Dropdown -->',
      '      <div class="ctrl-box" id="border1Box" style="display: none; border-color: #0284c7; background: #f0f9ff;">',
      '        <label for="border1Select"><span style="color: #0369a1;">⚡ Border 1:</span></label>',
      '        <select id="border1Select" onchange="onBorder1Change()" style="color: #0369a1;"></select>',
      '      </div>',
      '      <!-- Border 2 Dropdown -->',
      '      <div class="ctrl-box" id="border2Box" style="display: none; border-color: #9333ea; background: #faf5ff;">',
      '        <label for="border2Select"><span style="color: #7e22ce;">⚡ Border 2:</span></label>',
      '        <select id="border2Select" onchange="onBorder2Change()" style="color: #7e22ce;"></select>',
      '      </div>',
      '    </div>',
      '  </div>',
      '  <!-- Row 2: Parameter Buttons on Left + X-Axis Toggle, Collapse All on Right -->',
      '  <div class="control-row-tabs" style="display: flex; align-items: center; justify-content: space-between; gap: 14px; width: 100%; margin-top: 6px; padding-top: 6px; border-top: 1px solid #f1f5f9; flex-wrap: wrap;">',
      '    <!-- Left: Parameter Tabs / Buttons -->',
      '    <div class="tab-group" id="' + tabGroupId + '">'
    );

    tabs.forEach(function (t, idx) {
      var tabId = t.id || ("tab-" + t.key);
      var activeClass = (t.active || idx === 0) ? " active" : "";
      html.push('      <button type="button" class="tab-btn' + activeClass + '" id="' + tabId + '" onclick="' + onTabClickFn + '(\'' + t.key + '\')">' + t.label + '</button>');
    });

    html.push(
      '    </div>',
      '    <!-- Right: [XAxis ⇔ Date] Toggle & [Collapse All / Expand All] -->',
      '    <div style="display: flex; align-items: center; gap: 8px; margin-left: auto;">'
    );

    if (hasXAxisToggle) {
      html.push(
        '      <span style="font-weight: 800; font-size: 13px; color: #1e293b;" id="lblCurrentXAxis">' + xAxisLabel + '</span>',
        '      <button type="button" class="xaxis-toggle-btn" id="btnToggleXAxisTop" onclick="toggleXAxisMode()" style="padding: 4px 12px; font-size: 13px; font-weight: 700; border-radius: 8px; display: inline-flex; align-items: center; gap: 5px; cursor: pointer;">',
        '        <span>⇔</span> <span id="lblToggleXAxisTop">Date</span>',
        '      </button>'
      );
    }

    if (hasStageFilter) {
      html.push(
        '      <div class="stage-filter-group" id="dateStageFilterGroup" style="display: none;">'
      );
      stageOptions.forEach(function (opt) {
        var isAct = (opt === "All" || opt === stageOptions[0]) ? " active" : "";
        html.push('        <button type="button" class="stage-filter-btn' + isAct + '" data-stage="' + opt + '" onclick="setDateStageFilter(\'' + opt + '\')">' + opt + '</button>');
      });
      html.push('      </div>');
    }

    html.push(
      '      <button type="button" id="btnToggleAllCharts" onclick="toggleAllCharts()" class="btn-toggle-all" title="Collapse or Expand all charts">',
      '        <svg id="iconToggleAll" class="toggle-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">',
      '          <polyline points="18 15 12 9 6 15"></polyline>',
      '        </svg>',
      '        <span id="lblToggleAll">Collapse All</span>',
      '      </button>',
      '    </div>',
      '  </div>',
      '</div>'
    );

    return html.join("\n");
  };

  BoviData.initChartToolbar = function (containerOrId, config) {
    var el = (typeof containerOrId === "string") ? document.getElementById(containerOrId) : containerOrId;
    if (!el) return;
    el.innerHTML = BoviData.buildChartToolbarHtml(config);
  };

  // ----------------------------------------------------------------------------
  // 0.3 Shared App Header Component (Single Source of Truth across all Slide Views)
  // ----------------------------------------------------------------------------
  BoviData.buildHeaderHtml = function (options) {
    options = options || {};
    var currentSlide = options.currentSlide || "Transition";
    var currentView = options.currentView || "chart"; // "chart" or "results"
    var slideOptions = [
      { value: "Transition", label: "Transition" },
      { value: "Downer", label: "Downer" },
      { value: "Liver Function", label: "Liver Function" },
      { value: "Calf Nutri", label: "Calf Nutri" },
      { value: "Nutri Balance", label: "Nutri Balance" }
    ];

    var slideOptionsHtml = slideOptions.map(function (s) {
      var isSel = (s.value === currentSlide) ? " selected" : "";
      return '            <option value="' + s.value + '"' + isSel + '>' + s.label + '</option>';
    }).join("\n");

    // Dynamic Navigation Buttons based on Slide Type
    var navButtonsHtml = [];

    if (currentSlide === "Calf Nutri") {
      var isColostrum = (currentView === "colostrum");
      var colostrumClass = isColostrum ? "header-nav-btn active" : "header-nav-btn";
      var colostrumAction = isColostrum ? 'href="javascript:void(0)" title="Current: Colostrum"' : 'href="BoviData_CalfNutri_Colostrum.html" title="Switch to Colostrum"';
      navButtonsHtml.push('    <a ' + colostrumAction + ' class="' + colostrumClass + '"><span>Colostrum</span></a>');

      var isChart = (currentView === "chart");
      var chartClass = isChart ? "header-nav-btn active" : "header-nav-btn";
      var chartAction = isChart ? 'href="javascript:void(0)" title="Current: Chart"' : 'href="BoviData_CalfNutri_Plot.html" title="Switch to Chart"';
      navButtonsHtml.push('    <a ' + chartAction + ' class="' + chartClass + '"><span>Chart</span></a>');

    } else if (currentSlide === "Nutri Balance") {
      var isTable = (currentView === "table");
      var tableClass = isTable ? "header-nav-btn active" : "header-nav-btn";
      var tableAction = isTable ? 'href="javascript:void(0)" title="Current: Data table"' : 'href="BoviData_NutriBalance_Table.html" title="Switch to Data table"';
      navButtonsHtml.push('    <a ' + tableAction + ' class="' + tableClass + '"><span>Data table</span></a>');

      var isChart = (currentView === "chart");
      var chartClass = isChart ? "header-nav-btn active" : "header-nav-btn";
      var chartAction = isChart ? 'href="javascript:void(0)" title="Current: Chart"' : 'href="BoviData_NutriBalance_Plot.html" title="Switch to Chart"';
      navButtonsHtml.push('    <a ' + chartAction + ' class="' + chartClass + '"><span>Chart</span></a>');

    } else {
      var isChart = (currentView === "chart");
      var chartClass = isChart ? "header-nav-btn active" : "header-nav-btn";
      var chartAction = isChart ? 'href="javascript:void(0)" title="Current: Chart"' : 'href="javascript:void(0)" onclick="navigateToChart(\'' + currentSlide + '\')" title="Switch to Chart View"';
      navButtonsHtml.push('    <a ' + chartAction + ' class="' + chartClass + '"><span>Chart</span></a>');
    }

    var resultsBtnClass = (currentView === "results") ? "header-nav-btn active" : "header-nav-btn";
    var resultsBtnAction = (currentView === "results") ? 'href="javascript:void(0)" title="Current: Test Results"' : 'href="javascript:void(0)" onclick="navigateToResults(\'' + currentSlide + '\')" title="Switch to Test Results Table"';
    navButtonsHtml.push('    <a ' + resultsBtnAction + ' class="' + resultsBtnClass + '"><span>Test Results</span></a>');

    return [
      '<header class="app-header" id="appHeaderContainer">',
      '  <div class="app-branding">',
      '    <h1><span>Dashboard</span></h1>',
      '    <div class="header-slide-box">',
      '      <label for="slideSelect">Slide:</label>',
      '      <select id="slideSelect" onchange="onSlideChange()">',
      slideOptionsHtml,
      '      </select>',
      '    </div>',
      navButtonsHtml.join("\n"),
      '  </div>',
      '  <div class="header-actions" style="display: flex; align-items: center; gap: 8px; position: relative;">',
      '    <div id="basketEditIndicator" class="basket-edit-indicator">',
      '      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>',
      '      <span id="basketEditLabel">Editing Slide #1</span>',
      '      <span class="basket-edit-cancel-link" onclick="exitEditMode()" title="Cancel editing">Cancel</span>',
      '    </div>',
      '    <button type="button" id="btnAddToBasket" class="header-basket-add-btn" onclick="handleBasketAddOrUpdate()" title="Add current chart view to Report Basket">',
      '      <svg id="btnAddToBasketIcon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="12" x2="12" y2="18"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg>',
      '      <span id="btnAddToBasketText">Add to Basket</span>',
      '    </button>',
      '    <button type="button" id="btnViewBasket" class="header-basket-view-btn" onclick="toggleBasketDrawer()" title="View Report Basket & Checkout">',
      '      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="14" height="18" rx="2"></rect><line x1="9.5" y1="3" x2="9.5" y2="21"></line><path d="M3.5 7h3"></path><path d="M3.5 12h3"></path><path d="M3.5 17h3"></path></svg>',
      '      <span>Report Basket</span>',
      '      <span class="basket-badge" id="basketCountBadge">4</span>',
      '    </button>',
      '    <div id="basketFlyoutDrawer" class="basket-flyout-drawer">',
      '      <div class="basket-flyout-header">',
      '        <div class="basket-flyout-title">',
      '          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="14" height="18" rx="2"></rect><line x1="9.5" y1="3" x2="9.5" y2="21"></line><path d="M3.5 7h3"></path><path d="M3.5 12h3"></path><path d="M3.5 17h3"></path></svg>',
      '          <span>Basket (<span id="drawerTotalCount">4</span> Slides)</span>',
      '        </div>',
      '        <button type="button" class="btn-basket-close-icon" onclick="toggleBasketDrawer()" title="Close">×</button>',
      '      </div>',
      '      <div class="basket-flyout-body">',
      '        <div class="basket-farm-group" id="farmGroup_Farm01">',
      '          <div class="basket-farm-header">',
      '            <div class="basket-farm-name"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V7l7-4 7 4v14M10 9h4M10 13h4M10 17h4"/></svg><span>Farm_01 (Klevet Dairy)</span></div>',
      '            <div style="display: flex; align-items: center; gap: 6px;"><span class="basket-farm-count">2 slides</span><button type="button" class="btn-basket-checkout-farm" onclick="checkoutFarmReport(\'Farm_01\')" title="Checkout & Export report for Farm_01"><span>Checkout</span><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg></button></div>',
      '          </div>',
      '          <div class="basket-slide-list">',
      '            <div class="basket-slide-item" id="basketItem_1"><div class="basket-slide-info"><span class="basket-slide-title">Transition Cow</span><span class="basket-slide-cond">All Stages · 2026/08/18 – 10/24</span></div><div class="basket-item-actions"><button type="button" class="btn-basket-action preview" onclick="previewBasketSlide(\'b_1\')">Preview</button><button type="button" class="btn-basket-action" onclick="enterEditMode(\'Farm_01\', \'Transition Cow\', \'All Stages · 2026/08/18 – 10/24\', 1)">Edit</button><button type="button" class="btn-basket-action danger" onclick="deleteBasketSlide(\'b_1\')">Del</button></div></div>',
      '            <div class="basket-slide-item" id="basketItem_2"><div class="basket-slide-info"><span class="basket-slide-title">Transition Cow</span><span class="basket-slide-cond">Fresh Stage Only · 2026/10/01 – 10/24</span></div><div class="basket-item-actions"><button type="button" class="btn-basket-action preview" onclick="previewBasketSlide(\'b_2\')">Preview</button><button type="button" class="btn-basket-action" onclick="enterEditMode(\'Farm_01\', \'Transition Cow\', \'Fresh Stage Only · 2026/10/01 – 10/24\', 2)">Edit</button><button type="button" class="btn-basket-action danger" onclick="deleteBasketSlide(\'b_2\')">Del</button></div></div>',
      '          </div>',
      '        </div>',
      '        <div class="basket-farm-group" id="farmGroup_Farm02">',
      '          <div class="basket-farm-header">',
      '            <div class="basket-farm-name"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V7l7-4 7 4v14M10 9h4M10 13h4M10 17h4"/></svg><span>Farm_02 (Oosterhof Dairy)</span></div>',
      '            <div style="display: flex; align-items: center; gap: 6px;"><span class="basket-farm-count">2 slides</span><button type="button" class="btn-basket-checkout-farm" onclick="checkoutFarmReport(\'Farm_02\')" title="Checkout & Export report for Farm_02"><span>Checkout</span><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg></button></div>',
      '          </div>',
      '          <div class="basket-slide-list">',
      '            <div class="basket-slide-item" id="basketItem_3"><div class="basket-slide-info"><span class="basket-slide-title">Downer Cow</span><span class="basket-slide-cond">Cow #4028 · 2026/10/12</span></div><div class="basket-item-actions"><button type="button" class="btn-basket-action preview" onclick="previewBasketSlide(\'b_3\')">Preview</button><button type="button" class="btn-basket-action" onclick="enterEditMode(\'Farm_02\', \'Downer Cow\', \'Cow #4028 · 2026/10/12\', 3)">Edit</button><button type="button" class="btn-basket-action danger" onclick="deleteBasketSlide(\'b_3\')">Del</button></div></div>',
      '            <div class="basket-slide-item" id="basketItem_4"><div class="basket-slide-info"><span class="basket-slide-title">Liver Function</span><span class="basket-slide-cond">Close-up Group · 2026/09 – 10</span></div><div class="basket-item-actions"><button type="button" class="btn-basket-action preview" onclick="previewBasketSlide(\'b_4\')">Preview</button><button type="button" class="btn-basket-action" onclick="enterEditMode(\'Farm_02\', \'Liver Function\', \'Close-up Group · 2026/09 – 10\', 4)">Edit</button><button type="button" class="btn-basket-action danger" onclick="deleteBasketSlide(\'b_4\')">Del</button></div></div>',
      '          </div>',
      '        </div>',
      '      </div>',
      '    </div>',
      '    <div style="width: 1px; height: 22px; background: rgba(255, 255, 255, 0.2); margin: 0 4px;"></div>',
      '    <a href="javascript:void(0)" onclick="alert(\'Manual: User guides and documentation will be displayed here.\')" class="header-util-link" title="User Manual" style="color: #cbd5e1; text-decoration: none; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center; gap: 5px; padding: 4px 8px; border-radius: 6px; transition: all 0.2s ease;">',
      '      <svg style="width: 15px; height: 15px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>',
      '      <span>Manual</span>',
      '    </a>',
      '    <button type="button" onclick="alert(\'Help & Support: For assistance, please contact info@farmlabo.eu.\')" class="header-help-btn" title="Help & Support" style="width: 26px; height: 26px; border-radius: 50%; background: rgba(255, 255, 255, 0.12); border: 1px solid rgba(255, 255, 255, 0.25); color: #ffffff; font-size: 13px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s ease;">?</button>',
      '    <div class="header-user-profile" style="display: inline-flex; align-items: center; gap: 8px; background: rgba(255, 255, 255, 0.08); padding: 3px 10px; border-radius: 20px; border: 1px solid rgba(255, 255, 255, 0.15);">',
      '      <span style="font-size: 12px; font-weight: 700; color: #f1f5f9; white-space: nowrap;">Hi Mark!</span>',
      '      <div style="background: #ffffff; padding: 2px 6px; border-radius: 5px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid #cbd5e1; box-shadow: 0 1px 3px rgba(0,0,0,0.1);" title="Klevet Koeienpraktijk"><img src="logo/logo_klevet.jpeg" alt="Klevet Koeienpraktijk" style="height: 20px; width: auto; display: block; object-fit: contain;" /></div>',
      '    </div>',
      '  </div>',
      '</header>'
    ].join("\n");
  };

  BoviData.initHeader = function (containerOrId, options) {
    var el = (typeof containerOrId === "string") ? document.getElementById(containerOrId) : containerOrId;
    if (!el) return;
    el.outerHTML = BoviData.buildHeaderHtml(options);
  };

  // ----------------------------------------------------------------------------
  // 0.4 Unified Farm Master & Selector Populator
  // ----------------------------------------------------------------------------
  var MASTER_FARMS = [];
  for (var fi = 1; fi <= 50; fi++) {
    MASTER_FARMS.push("Farm_" + (fi < 10 ? "0" + fi : String(fi)));
  }
  BoviData.MASTER_FARMS = MASTER_FARMS;

  BoviData.getCurrentSelectedFarm = function () {
    var sel = document.getElementById("farmSelect");
    if (sel && sel.value && sel.value !== "all") return sel.value;
    try {
      var saved = localStorage.getItem("bovidata_selected_farm");
      if (saved && saved !== "all") return saved;
      return "Farm_01";
    } catch (e) {
      return "Farm_01";
    }
  };

  BoviData.saveCurrentSelectedFarm = function (farm) {
    if (!farm || farm === "all") return;
    try {
      localStorage.setItem("bovidata_selected_farm", farm);
    } catch (e) {}
  };

  /**
   * Populates a <select> element with a unified farm list:
   * Farm_01 through Farm_50 in strict numerical order (No "All" option).
   */
  BoviData.populateFarmSelect = function (selectOrId, farmStatsMap, selectedFarm, options) {
    var sel = (typeof selectOrId === "string") ? document.getElementById(selectOrId) : selectOrId;
    if (!sel) return;
    options = options || {};

    sel.innerHTML = "";

    // 50 Master Farms (without "All")
    MASTER_FARMS.forEach(function (fId) {
      var opt = document.createElement("option");
      opt.value = fId;
      var stat = farmStatsMap ? farmStatsMap[fId] : null;
      if (stat && stat.count > 0) {
        if (stat.dateCount != null) {
          opt.textContent = fId + " (" + stat.count + " tests / " + stat.dateCount + " dates)";
        } else {
          opt.textContent = fId + " (" + stat.count + " tests)";
        }
      } else {
        opt.textContent = fId;
      }
      sel.appendChild(opt);
    });

    // Select value (default to Farm_01 if none or "all")
    if (selectedFarm && selectedFarm !== "all") {
      sel.value = selectedFarm;
    } else {
      sel.value = "Farm_01";
    }
  };

  // ----------------------------------------------------------------------------
  // 1. Navigation & Slide Switching
  // ----------------------------------------------------------------------------

  BoviData.onSlideChange = function (selectElementId) {
    var sel = document.getElementById(selectElementId || "slideSelect");
    if (!sel) return;
    var slide = sel.value;

    var slideUrls = {
      "Transition": "BoviData_Transition.html",
      "Downer": "BoviData_DownerCow.html",
      "Downer Cow 3": "BoviData_DownerCow.html",
      "Liver Function": "BoviData_LiverFunction.html",
      "Liver Fxn 2": "BoviData_LiverFunction.html",
      "Liver Fxn 3": "BoviData_LiverFunction.html",
      "Calf Nutri": "BoviData_CalfNutri_Colostrum.html",
      "Nutri Balance": "BoviData_NutriBalance_Table.html",
      "NutriBalance": "BoviData_NutriBalance_Table.html"
    };

    var targetUrl = slideUrls[slide];
    if (targetUrl) {
      var curFarm = BoviData.getCurrentSelectedFarm();
      if (curFarm && curFarm !== "all") {
        targetUrl += (targetUrl.indexOf("?") === -1 ? "?" : "&") + "farm=" + encodeURIComponent(curFarm);
      }
      var currentPath = window.location.pathname.split("/").pop();
      if (currentPath === targetUrl.split("?")[0]) return;
      window.location.href = targetUrl;
    } else {
      alert("Slide: " + slide + " is selected. Dashboard is currently in preparation.");
    }
  };

  BoviData.navigateToChart = function (slideName) {
    var chartUrls = {
      "Transition": "BoviData_Transition.html",
      "Downer": "BoviData_DownerCow.html",
      "Downer Cow 3": "BoviData_DownerCow.html",
      "Liver Function": "BoviData_LiverFunction.html",
      "Liver Fxn 2": "BoviData_LiverFunction.html",
      "Liver Fxn 3": "BoviData_LiverFunction.html",
      "Calf Nutri": "BoviData_CalfNutri_Plot.html",
      "Nutri Balance": "BoviData_NutriBalance_Plot.html",
      "NutriBalance": "BoviData_NutriBalance_Plot.html"
    };
    var targetUrl = chartUrls[slideName] || "BoviData_Transition.html";
    var curFarm = BoviData.getCurrentSelectedFarm();
    if (curFarm && curFarm !== "all") {
      targetUrl += (targetUrl.indexOf("?") === -1 ? "?" : "&") + "farm=" + encodeURIComponent(curFarm);
    }

    var inIframe = false;
    try {
      inIframe = (window.parent && window.parent !== window);
    } catch (e) {
      inIframe = true;
    }

    if (inIframe) {
      try {
        if (typeof window.parent.showDashboardView === "function") {
          window.parent.showDashboardView(slideName);
          return;
        }
      } catch (e) {}

      try {
        window.parent.postMessage({ action: "showDashboard", slide: slideName, view: "chart" }, "*");
        return;
      } catch (e) {}

      try {
        window.top.location.href = targetUrl;
        return;
      } catch (e) {}
    }

    window.location.href = targetUrl;
  };

  BoviData.navigateToResults = function (slideName) {
    var inIframe = false;
    try {
      inIframe = (window.parent && window.parent !== window);
    } catch (e) {
      inIframe = true;
    }

    if (inIframe) {
      try {
        if (typeof window.parent.showTestResultsView === "function") {
          window.parent.showTestResultsView(slideName);
          return;
        }
      } catch (e) {}

      try {
        window.parent.postMessage({ action: "showTestResults", slide: slideName, view: "results" }, "*");
        return;
      } catch (e) {}

      try {
        window.top.location.href = "BoviData_Portal_Menu.html?view=results&slide=" + encodeURIComponent(slideName);
        return;
      } catch (e) {}
    }

    window.location.href = "BoviData_Portal_Menu.html?view=results&slide=" + encodeURIComponent(slideName);
  };

  // ----------------------------------------------------------------------------
  // 2. Date Parsing, Calendar-Unit Period Presets & < / > Stepper
  // ----------------------------------------------------------------------------

  BoviData.parseDateStr = function (str) {
    if (!str) return null;
    var clean = String(str).trim().split(" ")[0].replace(/\//g, "-");
    var parts = clean.split("-");
    if (parts.length === 3) {
      var y = parts[0].length === 4 ? parseInt(parts[0], 10) : parseInt(parts[2], 10);
      var m = parseInt(parts[1], 10) - 1;
      var d = parts[0].length === 4 ? parseInt(parts[2], 10) : parseInt(parts[0], 10);
      return new Date(y, m, d);
    }
    var dObj = new Date(str);
    return isNaN(dObj.getTime()) ? null : dObj;
  };

  BoviData.toISODate = function (d) {
    if (!d || isNaN(d.getTime())) return "";
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  };

  /**
   * Computes calendar-unit bounds { start, end } for preset anchored at endDateStr (or latest date).
   * - 1M -> calendar month [YYYY-MM-01, YYYY-MM-lastDay]
   * - 3M -> 3 calendar months ending in anchor month
   * - 6M -> 6 calendar months ending in anchor month
   * - 1Y -> 12 calendar months ending in anchor month
   */
  BoviData.computeCalendarWindow = function (preset, dates, anchorDateStr) {
    if (!dates || dates.length === 0) return { start: "", end: "" };
    if (!preset || preset === "all" || preset === "Full range" || preset === "All") {
      return { start: dates[0], end: dates[dates.length - 1] };
    }
    var refStr = anchorDateStr || dates[dates.length - 1];
    var ref = BoviData.parseDateStr(refStr);
    if (!ref) return { start: dates[0], end: dates[dates.length - 1] };

    var y = ref.getFullYear();
    var m = ref.getMonth();
    var monthsCount = 1;
    if (preset === "3M" || preset === "3m" || preset === "Past quarter") monthsCount = 3;
    else if (preset === "6M" || preset === "6m") monthsCount = 6;
    else if (preset === "1Y" || preset === "1y" || preset === "Past year") monthsCount = 12;

    var winStart = new Date(y, m - (monthsCount - 1), 1);
    var winEnd = new Date(y, m + 1, 0);
    return {
      start: BoviData.toISODate(winStart),
      end: BoviData.toISODate(winEnd)
    };
  };

  /**
   * Shifts the current period window by direction (-1 or +1) according to preset.
   * Returns null when preset is 'all' / 'Full range' / 'All' (buttons perform no action).
   */
  BoviData.stepCalendarPeriod = function (preset, curStartStr, curEndStr, direction, allDates) {
    if (!allDates || allDates.length === 0) return null;
    if (!preset || preset === "all" || preset === "Full range" || preset === "All") {
      return null;
    }

    var dir = direction < 0 ? -1 : 1;
    var minDateStr = allDates[0];
    var maxDateStr = allDates[allDates.length - 1];
    var minD = BoviData.parseDateStr(minDateStr);
    var maxD = BoviData.parseDateStr(maxDateStr);

    if (preset === "custom") {
      var sD = BoviData.parseDateStr(curStartStr) || minD;
      var eD = BoviData.parseDateStr(curEndStr) || maxD;
      var spanDays = Math.max(1, Math.round((eD.getTime() - sD.getTime()) / 86400000) + 1);
      var newS = new Date(sD.getFullYear(), sD.getMonth(), sD.getDate() + dir * spanDays);
      var newE = new Date(eD.getFullYear(), eD.getMonth(), eD.getDate() + dir * spanDays);
      if (dir < 0 && newE < minD) return null;
      if (dir > 0 && newS > maxD) return null;
      return { start: BoviData.toISODate(newS), end: BoviData.toISODate(newE) };
    }

    var stepMonths = 1;
    if (preset === "3M" || preset === "3m" || preset === "Past quarter") stepMonths = 3;
    else if (preset === "6M" || preset === "6m") stepMonths = 6;
    else if (preset === "1Y" || preset === "1y" || preset === "Past year") stepMonths = 12;

    var curEnd = BoviData.parseDateStr(curEndStr) || maxD;
    var targetEndMonth = new Date(curEnd.getFullYear(), curEnd.getMonth() + dir * stepMonths, 1);
    var targetWinStart = new Date(targetEndMonth.getFullYear(), targetEndMonth.getMonth() - (stepMonths - 1), 1);
    var targetWinEnd = new Date(targetEndMonth.getFullYear(), targetEndMonth.getMonth() + 1, 0);

    var earliestMonthStart = new Date(minD.getFullYear(), minD.getMonth(), 1);
    var latestMonthEnd = new Date(maxD.getFullYear(), maxD.getMonth() + 1, 0);

    if (dir < 0 && targetWinEnd < earliestMonthStart) return null;
    if (dir > 0 && targetWinStart > latestMonthEnd) return null;

    return {
      start: BoviData.toISODate(targetWinStart),
      end: BoviData.toISODate(targetWinEnd)
    };
  };

  /**
   * Filters date array according to selected preset (Full range, 1M, 3M, 6M, 1Y).
   */
  BoviData.getFilteredDatesForPreset = function (preset, dates) {
    if (!dates || dates.length === 0) return [];
    if (preset === "all" || preset === "Full range" || preset === "All" || !preset) {
      return dates.slice();
    }
    var win = BoviData.computeCalendarWindow(preset, dates);
    var filtered = dates.filter(function (dStr) {
      return dStr >= win.start && dStr <= win.end;
    });
    return filtered;
  };

  /**
   * Populates start/end <select> dropdowns with ALL dates (so steppers can inspect any range),
   * and sets select values to match [winStart, winEnd] cleanly even if a month has 0 records.
   */
  BoviData.syncPeriodSelectWindow = function (startSelId, endSelId, allDates, dateCountMap, winStart, winEnd) {
    var selStart = document.getElementById(startSelId || "rangeStartSelect");
    var selEnd = document.getElementById(endSelId || "rangeEndSelect");
    if (!selStart || !selEnd) return;

    selStart.innerHTML = "";
    selEnd.innerHTML = "";
    if (!allDates || allDates.length === 0) return;

    var inWin = allDates.filter(function (dt) {
      return (!winStart || dt >= winStart) && (!winEnd || dt <= winEnd);
    });

    var startVal = inWin.length > 0 ? inWin[0] : (winStart || allDates[0]);
    var endVal = inWin.length > 0 ? inWin[inWin.length - 1] : (winEnd || allDates[allDates.length - 1]);

    var hasStartOpt = allDates.indexOf(startVal) !== -1;
    var hasEndOpt = allDates.indexOf(endVal) !== -1;

    if (!hasStartOpt && startVal) {
      var oS = document.createElement("option");
      oS.value = startVal;
      oS.textContent = startVal + " (0)";
      selStart.appendChild(oS);
    }
    if (!hasEndOpt && endVal) {
      var oE = document.createElement("option");
      oE.value = endVal;
      oE.textContent = endVal + " (0)";
      selEnd.appendChild(oE);
    }

    allDates.forEach(function (dt) {
      var cnt = 0;
      if (dateCountMap && dateCountMap[dt] !== undefined) {
        cnt = typeof dateCountMap[dt] === "number" ? dateCountMap[dt] : (dateCountMap[dt].size || 0);
      }
      var text = dateCountMap ? (dt + " (" + cnt + ")") : dt;
      var optS = document.createElement("option");
      optS.value = dt;
      optS.textContent = text;
      selStart.appendChild(optS);

      var optE = document.createElement("option");
      optE.value = dt;
      optE.textContent = text;
      selEnd.appendChild(optE);
    });

    selStart.value = startVal;
    selEnd.value = endVal;
  };

  /**
   * Injects < and > stepper buttons around a container box if not already present.
   */
  BoviData.attachPeriodSteppers = function (boxOrId, onStepFn) {
    BoviData.ensureCommonStyles();
    var box = typeof boxOrId === "string" ? document.getElementById(boxOrId) : boxOrId;
    if (!box || box.getAttribute("data-stepper-attached") === "1") return;
    box.setAttribute("data-stepper-attached", "1");

    var prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "bovidata-period-step-btn";
    prevBtn.title = "Previous period";
    prevBtn.innerHTML = "&lt;";
    prevBtn.onclick = function (e) {
      e.preventDefault();
      if (typeof onStepFn === "function") onStepFn(-1);
    };

    var nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "bovidata-period-step-btn";
    nextBtn.title = "Next period";
    nextBtn.innerHTML = "&gt;";
    nextBtn.onclick = function (e) {
      e.preventDefault();
      if (typeof onStepFn === "function") onStepFn(1);
    };

    box.insertBefore(prevBtn, box.firstChild);
    box.appendChild(nextBtn);
  };

  BoviData.populatePeriodSelectors = function (dates, startSelectId, endSelectId, selectedStart, selectedEnd) {
    BoviData.syncPeriodSelectWindow(startSelectId, endSelectId, dates, null, selectedStart, selectedEnd);
  };

  // ----------------------------------------------------------------------------
  // 2b. Searchable Combobox UI for <select> Controls (Farm / Cow Selectors)
  // ----------------------------------------------------------------------------

  BoviData._closeAllCombos = function (exceptWrapper) {
    if (typeof document === "undefined") return;
    document.querySelectorAll(".bovidata-combo-wrapper").forEach(function (w) {
      if (w === exceptWrapper) return;
      var m = w.querySelector(".bovidata-combo-menu");
      var a = w.querySelector(".bovidata-combo-arrow");
      if (m) m.style.display = "none";
      if (a) a.style.transform = "rotate(0deg)";
    });
  };

  if (typeof document !== "undefined" && !BoviData._comboOutsideBound) {
    BoviData._comboOutsideBound = true;
    document.addEventListener("click", function (e) {
      var wrappers = document.querySelectorAll(".bovidata-combo-wrapper");
      wrappers.forEach(function (w) {
        if (!w.contains(e.target)) {
          var m = w.querySelector(".bovidata-combo-menu");
          var a = w.querySelector(".bovidata-combo-arrow");
          if (m) m.style.display = "none";
          if (a) a.style.transform = "rotate(0deg)";
        }
      });
    });
  }

  BoviData.enhanceSelectWithSearch = function (selectOrId, opts) {
    BoviData.ensureCommonStyles();
    opts = opts || {};
    var sel = typeof selectOrId === "string" ? document.getElementById(selectOrId) : selectOrId;
    if (!sel) return null;

    var existing = sel.parentNode && sel.parentNode.querySelector('.bovidata-combo-wrapper[data-target-select="' + sel.id + '"]');
    if (existing) {
      BoviData.syncSearchableSelect(sel);
      return existing;
    }

    sel.style.display = "none";

    var wrapper = document.createElement("div");
    wrapper.className = "bovidata-combo-wrapper";
    wrapper.setAttribute("data-target-select", sel.id);

    var trigger = document.createElement("div");
    trigger.className = "bovidata-combo-trigger";
    trigger.innerHTML =
      '<span class="bovidata-combo-trigger-text"></span>' +
      '<svg class="bovidata-combo-arrow" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';

    var menu = document.createElement("div");
    menu.className = "bovidata-combo-menu";
    menu.innerHTML =
      '<div class="bovidata-combo-search-wrap">' +
        '<input type="text" class="bovidata-combo-search-input" placeholder="' + (opts.placeholder || "Search...") + '">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="position: absolute; left: 8px; top: 50%; transform: translateY(-50%); pointer-events: none;"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>' +
      '</div>' +
      '<div class="bovidata-combo-list"></div>';

    wrapper.appendChild(trigger);
    wrapper.appendChild(menu);
    sel.parentNode.insertBefore(wrapper, sel.nextSibling);

    var searchInp = menu.querySelector(".bovidata-combo-search-input");
    var arrow = trigger.querySelector(".bovidata-combo-arrow");

    var renderList = function (q) {
      var listEl = menu.querySelector(".bovidata-combo-list");
      listEl.innerHTML = "";
      var term = (q || "").toLowerCase().trim();
      var options = Array.from(sel.options);
      var matched = options.filter(function (opt) {
        if (!term) return true;
        return (opt.textContent + " " + opt.value).toLowerCase().indexOf(term) !== -1;
      });
      if (matched.length === 0) {
        listEl.innerHTML = '<div style="padding: 10px; font-size: 12px; color: #94a3b8; text-align: center;">No matching options</div>';
        return;
      }
      matched.forEach(function (opt) {
        var row = document.createElement("div");
        row.className = "bovidata-combo-opt" + (opt.value === sel.value ? " selected" : "");
        row.textContent = opt.textContent;
        row.setAttribute("data-value", opt.value);
        row.onclick = function (e) {
          e.stopPropagation();
          sel.value = opt.value;
          menu.style.display = "none";
          arrow.style.transform = "rotate(0deg)";
          BoviData.syncSearchableSelect(sel);
          if (typeof sel.onchange === "function") {
            sel.onchange({ target: sel });
          } else {
            sel.dispatchEvent(new Event("change", { bubbles: true }));
          }
        };
        listEl.appendChild(row);
      });
    };

    trigger.onclick = function (e) {
      e.stopPropagation();
      var isOpen = (menu.style.display === "block");
      BoviData._closeAllCombos(isOpen ? null : wrapper);
      if (isOpen) {
        menu.style.display = "none";
        arrow.style.transform = "rotate(0deg)";
      } else {
        menu.style.display = "block";
        arrow.style.transform = "rotate(180deg)";
        searchInp.value = "";
        renderList("");
        setTimeout(function () { searchInp.focus(); }, 10);
      }
    };

    searchInp.onclick = function (e) { e.stopPropagation(); };
    searchInp.oninput = function () { renderList(searchInp.value); };

    wrapper._renderComboList = renderList;
    BoviData.syncSearchableSelect(sel);
    return wrapper;
  };

  BoviData.syncSearchableSelect = function (selectOrId) {
    var sel = typeof selectOrId === "string" ? document.getElementById(selectOrId) : selectOrId;
    if (!sel || !sel.parentNode) return;
    var wrapper = sel.parentNode.querySelector('.bovidata-combo-wrapper[data-target-select="' + sel.id + '"]');
    if (!wrapper) return;
    var lbl = wrapper.querySelector(".bovidata-combo-trigger-text");
    if (lbl) {
      var opt = sel.options[sel.selectedIndex] || sel.options[0];
      lbl.textContent = opt ? opt.textContent : "Select...";
    }
    var menu = wrapper.querySelector(".bovidata-combo-menu");
    if (menu && menu.style.display === "block" && typeof wrapper._renderComboList === "function") {
      var inp = wrapper.querySelector(".bovidata-combo-search-input");
      wrapper._renderComboList(inp ? inp.value : "");
    }
  };

  // ----------------------------------------------------------------------------
  // 3. Modal & Drawer Helpers
  // ----------------------------------------------------------------------------

  BoviData.openModal = function (modalId) {
    var modal = document.getElementById(modalId);
    if (modal) modal.classList.add("open");
  };

  BoviData.closeModal = function (modalId) {
    var modal = document.getElementById(modalId);
    if (modal) modal.classList.remove("open");
  };

  BoviData.closePdfExportModal = function (overlayId) {
    var overlay = document.getElementById(overlayId || "pdfExportOverlay");
    if (overlay) {
      overlay.classList.remove("open");
      overlay.style.display = "none";
    }
    if (document.body) {
      document.body.style.overflow = "auto";
    }
  };

  // ----------------------------------------------------------------------------
  // 4. Unified Reference Thresholds & Red/Yellow/Green 3-Zone Evaluation
  //    (Transition, Nutri Balance, Downer Cow [incl. DC2], Liver Function [incl. LF1/2/3])
  // ----------------------------------------------------------------------------

  BoviData.DEFAULT_THRESHOLDS = {
    "Transition": [
      {
        param: "NEFA", unit: "mmol/L",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 0.0, target: 0.1, max: 0.4 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 14, min: 0.0, target: 0.4, max: 0.6 }
      },
      {
        param: "BHB", unit: "mmol/L",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 0.0, target: 0.4, max: 0.9 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 14, min: 0.0, target: 0.6, max: 1.2 }
      },
      {
        param: "Calcium", unit: "mmol/L",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 2.1, target: 2.4, max: 2.8 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 14, min: 2.1, target: 2.2, max: 2.8 }
      },
      {
        param: "BUN", unit: "mmol/L",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 3.3, target: 4.5, max: 6.6 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 14, min: 3.3, target: 4.0, max: 6.6 }
      },
      {
        param: "Magnesium", unit: "mmol/L",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 0.8, target: 1.0, max: 1.3 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 14, min: 0.8, target: 1.0, max: 1.3 }
      },
      {
        param: "Phosphorus", unit: "mmol/L",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 1.3, target: 1.6, max: 2.4 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 14, min: 1.3, target: 1.9, max: 2.4 }
      }
    ],
    "Nutri Balance": [
      {
        param: "NEFA", unit: "mmol/L",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 0.0, target: 0.1, max: 0.4 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 30, min: 0.0, target: 0.4, max: 0.6 }
      },
      {
        param: "LHI", unit: "-",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: -2.0, target: "-", max: 0.0, direction: "lower" },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 30, min: -2.0, target: "-", max: 0.0, direction: "lower" }
      },
      {
        param: "Bilirubin", unit: "µmol/L",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 0.0, target: 5.0, max: 8.0 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 30, min: 0.0, target: 5.0, max: 8.0 }
      },
      {
        param: "Total Cholesterol", unit: "mmol/L",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 2.0, target: 2.1, max: 3.0 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 30, min: 2.4, target: 2.9, max: 5.2 }
      },
      {
        param: "NEFA / Cholesterol ratio", unit: "-",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 0.0, target: "-", max: 0.1 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 30, min: 0.0, target: "-", max: 0.1 }
      },
      {
        param: "Albumin", unit: "g/L",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 33, target: 35, max: 37 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 30, min: 32, target: 35, max: 36 }
      },
      {
        param: "Globulin", unit: "g/L",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 25, target: "-", max: 50 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 30, min: 28, target: "-", max: 45 }
      },
      {
        param: "Total Protein", unit: "g/L",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 69, target: "-", max: 85 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 30, min: 67, target: "-", max: 89 }
      },
      {
        param: "A/G ratio", unit: "-",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 0.8, target: "-", max: 0.9 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 30, min: 0.8, target: "-", max: 0.9 }
      },
      {
        param: "BUN", unit: "mmol/L",
        pre: { label: "Pre-DIM", dimMin: -20, dimMax: -1, min: 3.3, target: 4.5, max: 6.6 },
        post: { label: "Post-DIM", dimMin: 0, dimMax: 30, min: 3.3, target: 4.0, max: 6.6 }
      }
    ],
    "Downer Cow": [
      {
        param: "Calcium", unit: "mmol/L",
        pre: { label: "Downer", dimMin: "-", dimMax: "-", min: 2.0, target: "-", max: 2.3, direction: "lower" },
        post: null
      },
      {
        param: "Magnesium", unit: "mmol/L",
        pre: { label: "Downer", dimMin: "-", dimMax: "-", min: 0.8, target: "-", max: 1.0, direction: "lower" },
        post: null
      },
      {
        param: "Phosphorus", unit: "mmol/L",
        pre: { label: "Downer", dimMin: "-", dimMax: "-", min: 1.3, target: "-", max: 1.5, direction: "lower" },
        post: null
      },
      {
        param: "NEFA", unit: "mmol/L",
        pre: { label: "Downer", dimMin: "-", dimMax: "-", min: 0.4, target: "-", max: 0.6, direction: "upper" },
        post: null
      },
      {
        param: "CK", unit: "U/L",
        pre: { label: "Downer", dimMin: "-", dimMax: "-", min: 7500, target: "-", max: 9500, direction: "upper" },
        post: null
      },
      {
        param: "AST", unit: "U/L",
        pre: { label: "Downer", dimMin: "-", dimMax: "-", min: 500, target: "-", max: 950, direction: "upper" },
        post: null
      }
    ],
    "Liver Function": [
      {
        param: "AST", unit: "U/L",
        pre: { label: "Close-up", dimMin: "-", dimMax: "-", min: 47, target: "-", max: 83 },
        post: { label: "Fresh", dimMin: "-", dimMax: "-", min: 61, target: "-", max: 103 }
      },
      {
        param: "GGT", unit: "U/L",
        pre: { label: "Close-up", dimMin: "-", dimMax: "-", min: 10, target: "-", max: 37 },
        post: { label: "Fresh", dimMin: "-", dimMax: "-", min: 12, target: "-", max: 49 }
      },
      {
        param: "Albumin", unit: "g/L",
        pre: { label: "Close-up", dimMin: "-", dimMax: "-", min: 33, target: 35, max: 37 },
        post: { label: "Fresh", dimMin: "-", dimMax: "-", min: 32, target: 35, max: 36 }
      },
      {
        param: "Total Protein", unit: "g/L",
        pre: { label: "Close-up", dimMin: "-", dimMax: "-", min: 69, target: "-", max: 85 },
        post: { label: "Fresh", dimMin: "-", dimMax: "-", min: 67, target: "-", max: 89 }
      },
      {
        param: "Globulin", unit: "g/L",
        pre: { label: "Close-up", dimMin: "-", dimMax: "-", min: 25, target: "-", max: 50 },
        post: { label: "Fresh", dimMin: "-", dimMax: "-", min: 28, target: "-", max: 45 }
      },
      {
        param: "A/G ratio", unit: "-",
        pre: { label: "Close-up", dimMin: "-", dimMax: "-", min: 0.8, target: "-", max: 0.9 },
        post: { label: "Fresh", dimMin: "-", dimMax: "-", min: 0.8, target: "-", max: 0.9 }
      },
      {
        param: "Total Cholesterol", unit: "mmol/L",
        pre: { label: "Close-up", dimMin: "-", dimMax: "-", min: 2.0, target: 2.1, max: 3.0 },
        post: { label: "Fresh", dimMin: "-", dimMax: "-", min: 2.4, target: 2.9, max: 5.2 }
      },
      {
        param: "Glucose", unit: "mmol/L",
        pre: { label: "Close-up", dimMin: "-", dimMax: "-", min: 2.8, target: 3.0, max: 4.1 },
        post: { label: "Fresh", dimMin: "-", dimMax: "-", min: 2.3, target: 3.0, max: 3.8 }
      },
      {
        param: "NEFA", unit: "mmol/L",
        pre: { label: "Close-up", dimMin: "-", dimMax: "-", min: 0.0, target: "-", max: 0.2 },
        post: { label: "Fresh", dimMin: "-", dimMax: "-", min: 0.0, target: "-", max: 0.3 }
      },
      {
        param: "NEFA / Cholesterol ratio", unit: "-",
        pre: { label: "Close-up", dimMin: "-", dimMax: "-", min: 0.0, target: "-", max: 0.1 },
        post: { label: "Fresh", dimMin: "-", dimMax: "-", min: 0.0, target: "-", max: 0.1 }
      },
      {
        param: "ALT", unit: "U/L",
        pre: { label: "Close-up", dimMin: "-", dimMax: "-", min: 25, target: "-", max: 45, direction: "upper" },
        post: { label: "Fresh", dimMin: "-", dimMax: "-", min: 25, target: "-", max: 45, direction: "upper" }
      },
      {
        param: "CK", unit: "U/L",
        pre: { label: "Close-up", dimMin: "-", dimMax: "-", min: 200, target: "-", max: 500, direction: "upper" },
        post: { label: "Fresh", dimMin: "-", dimMax: "-", min: 200, target: "-", max: 500, direction: "upper" }
      }
    ]
  };

  BoviData.normalizeSlideKey = function (slideName) {
    if (!slideName) return "Transition";
    var s = String(slideName).trim();
    if (s === "NutriBalance" || s === "Nutri Balance") return "Nutri Balance";
    if (s.indexOf("Downer") === 0) return "Downer Cow";
    if (s.indexOf("Liver") === 0) return "Liver Function";
    return s;
  };

  BoviData.canonicalParamKey = function (itemKey) {
    var k = String(itemKey || "").trim().toLowerCase();
    var map = {
      "nefa": "nefa",
      "bhba": "bhb",
      "bhb": "bhb",
      "bun": "bun",
      "ca": "calcium",
      "calcium": "calcium",
      "ip": "phosphorus",
      "phosphate": "phosphorus",
      "phosphorus": "phosphorus",
      "mg": "magnesium",
      "magnesium": "magnesium",
      "alb": "albumin",
      "albumine": "albumin",
      "albumin": "albumin",
      "tp": "total protein",
      "total protein": "total protein",
      "glb": "globulin",
      "globulin": "globulin",
      "ag": "a/g ratio",
      "a/g": "a/g ratio",
      "a/g ratio": "a/g ratio",
      "tc": "total cholesterol",
      "cho": "total cholesterol",
      "cholesterol": "total cholesterol",
      "total cholesterol": "total cholesterol",
      "glu": "glucose",
      "glucose": "glucose",
      "tb": "bilirubin",
      "tbil": "bilirubin",
      "bilirubin": "bilirubin",
      "nefa_tc": "nefa / cholesterol ratio",
      "nefa/tc": "nefa / cholesterol ratio",
      "nefa / cholesterol ratio": "nefa / cholesterol ratio",
      "ck": "ck",
      "cpk": "ck",
      "ast": "ast",
      "ggt": "ggt",
      "alt": "alt",
      "lhi": "lhi",
      "ca/ip": "ca/ip",
      "ca/mg": "ca/mg"
    };
    return map[k] || k;
  };

  BoviData.sanitizeThresholdStage = function (stageObj, paramName) {
    if (!stageObj) return;
    var minV = BoviData._toNumOrNull(stageObj.min);
    var tarV = BoviData._toNumOrNull(stageObj.target);
    var maxV = BoviData._toNumOrNull(stageObj.max);

    // 1. Min が存在し、Max が "-" で、Target に値がある場合（Calcium, Magnesium, Phosphorus, LHI等）
    // Target を Max に移し、Target は "-" に設定。direction: "lower"
    if (minV !== null && maxV === null && tarV !== null) {
      stageObj.max = tarV;
      stageObj.target = "-";
      if (!stageObj.direction) stageObj.direction = "lower";
    }
    // 2. Max が存在し、Min が "-" で、Target に値がある場合（NEFA, CK, AST, ALT等）
    // Target を Min に移し、Target は "-" に設定。direction: "upper"
    else if (maxV !== null && minV === null && tarV !== null) {
      stageObj.min = tarV;
      stageObj.target = "-";
      if (!stageObj.direction) stageObj.direction = "upper";
    }

    // direction の補正
    if (!stageObj.direction && paramName) {
      var k = BoviData.canonicalParamKey(paramName);
      if (k === "calcium" || k === "magnesium" || k === "phosphorus" || k === "lhi") {
        stageObj.direction = "lower";
      } else if (k === "nefa" || k === "ast" || k === "ck" || k === "alt" || k === "ggt" || k === "bilirubin") {
        stageObj.direction = "upper";
      }
    }
  };

  BoviData.loadThresholds = function () {
    var result = JSON.parse(JSON.stringify(BoviData.DEFAULT_THRESHOLDS));
    try {
      var raw = localStorage.getItem(BoviData.THRESHOLDS_STORAGE_KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        if (saved && typeof saved === "object") {
          Object.keys(result).forEach(function (slideKey) {
            var savedList = saved[slideKey];
            if (!Array.isArray(savedList)) return;
            var byCanonical = {};
            savedList.forEach(function (it) {
              if (it && it.param) byCanonical[BoviData.canonicalParamKey(it.param)] = it;
            });
            result[slideKey] = result[slideKey].map(function (defItem) {
              var sItem = byCanonical[BoviData.canonicalParamKey(defItem.param)];
              return sItem ? Object.assign({}, defItem, sItem) : defItem;
            });
          });
        }
      }
    } catch (e) {}

    // 全アイテムをサニタイズ（Target を空いている Min/Max へ移行）
    Object.keys(result).forEach(function (slideKey) {
      if (Array.isArray(result[slideKey])) {
        result[slideKey].forEach(function (it) {
          if (!it) return;
          if (it.pre) BoviData.sanitizeThresholdStage(it.pre, it.param);
          if (it.post) BoviData.sanitizeThresholdStage(it.post, it.param);
        });
      }
    });

    return result;
  };

  BoviData.saveThresholds = function (map) {
    try {
      localStorage.setItem(BoviData.THRESHOLDS_STORAGE_KEY, JSON.stringify(map));
    } catch (e) {}
  };

  BoviData.publishThresholdsUpdate = function (map) {
    BoviData.saveThresholds(map);
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ action: "thresholdsUpdated", thresholds: map }, "*");
      }
    } catch (e) {}
  };

  BoviData.registerThresholdSync = function (onThresholdsFn) {
    if (typeof onThresholdsFn !== "function") return;
    onThresholdsFn(BoviData.loadThresholds());

    window.addEventListener("message", function (event) {
      var msg = event && event.data;
      if (!msg || typeof msg !== "object") return;
      if ((msg.action === "thresholdsUpdated" || msg.action === "thresholdsBatch") && msg.thresholds) {
        BoviData.saveThresholds(msg.thresholds);
        onThresholdsFn(msg.thresholds);
      }
    });

    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ action: "requestThresholds" }, "*");
      }
    } catch (e) {}
  };

  BoviData.findThresholdSpec = function (slideName, itemKey, thresholdsMap) {
    var map = thresholdsMap || BoviData.loadThresholds();
    var sk = BoviData.normalizeSlideKey(slideName);
    var list = map[sk];
    if (!Array.isArray(list)) return null;
    var ck = BoviData.canonicalParamKey(itemKey);
    for (var i = 0; i < list.length; i++) {
      if (BoviData.canonicalParamKey(list[i].param) === ck) return list[i];
    }
    return null;
  };

  BoviData._toNumOrNull = function (v) {
    if (v === null || v === undefined || v === "" || v === "-") return null;
    var n = Number(v);
    return isNaN(n) ? null : n;
  };

  /**
   * Determines stage boundary mode & color zones:
   * - min!=null && max==null -> lower_risk: Red (<= min) | Yellow (min..target) | Green (>= target)
   * - min==null && max!=null -> upper_risk: Green (<= target) | Yellow (target..max) | Red (>= max)
   * - min!=null && max!=null -> two_sided:  Red (< min) | Green (min..max) | Red (> max)
   */
  BoviData.describeThresholdZones = function (stageObj) {
    if (!stageObj) return { mode: "none", min: null, target: null, max: null, zones: [] };
    var minV = BoviData._toNumOrNull(stageObj.min);
    var tarV = BoviData._toNumOrNull(stageObj.target);
    var maxV = BoviData._toNumOrNull(stageObj.max);
    var dir = stageObj.direction;

    // 1. direction指定またはminとmaxがありtargetが空の片側リスク判定
    if (minV !== null && maxV !== null && tarV === null) {
      if (!dir && stageObj.param) {
        var k = BoviData.canonicalParamKey(stageObj.param);
        if (k === "calcium" || k === "magnesium" || k === "phosphorus" || k === "lhi") dir = "lower";
        else if (k === "nefa" || k === "ast" || k === "ck" || k === "alt" || k === "ggt" || k === "bilirubin") dir = "upper";
      }
      if (dir === "lower" || dir === "upper") {
        if (dir === "lower") {
          return {
            mode: "lower_risk", min: minV, target: null, max: maxV,
            zones: [
              { color: "#ef4444", bg: "#fee2e2", status: "red", from: -Infinity, to: minV },
              { color: "#f59e0b", bg: "#fef9c3", status: "yellow", from: minV, to: maxV },
              { color: "#10b981", bg: "#dcfce7", status: "green", from: maxV, to: Infinity }
            ]
          };
        } else {
          return {
            mode: "upper_risk", min: minV, target: null, max: maxV,
            zones: [
              { color: "#10b981", bg: "#dcfce7", status: "green", from: -Infinity, to: minV },
              { color: "#f59e0b", bg: "#fef9c3", status: "yellow", from: minV, to: maxV },
              { color: "#ef4444", bg: "#fee2e2", status: "red", from: maxV, to: Infinity }
            ]
          };
        }
      }
    }

    if (minV !== null && maxV === null) {
      if (tarV !== null && tarV > minV) {
        return {
          mode: "lower_risk", min: minV, target: tarV, max: null,
          zones: [
            { color: "#ef4444", bg: "#fee2e2", status: "red", from: -Infinity, to: minV },
            { color: "#f59e0b", bg: "#fef9c3", status: "yellow", from: minV, to: tarV },
            { color: "#10b981", bg: "#dcfce7", status: "green", from: tarV, to: Infinity }
          ]
        };
      }
      return {
        mode: "lower_risk_2", min: minV, target: tarV, max: null,
        zones: [
          { color: "#ef4444", bg: "#fee2e2", status: "red", from: -Infinity, to: minV },
          { color: "#10b981", bg: "#dcfce7", status: "green", from: minV, to: Infinity }
        ]
      };
    }

    if (minV === null && maxV !== null) {
      if (tarV !== null && tarV < maxV) {
        return {
          mode: "upper_risk", min: null, target: tarV, max: maxV,
          zones: [
            { color: "#10b981", bg: "#dcfce7", status: "green", from: -Infinity, to: tarV },
            { color: "#f59e0b", bg: "#fef9c3", status: "yellow", from: tarV, to: maxV },
            { color: "#ef4444", bg: "#fee2e2", status: "red", from: maxV, to: Infinity }
          ]
        };
      }
      return {
        mode: "upper_risk_2", min: null, target: tarV, max: maxV,
        zones: [
          { color: "#10b981", bg: "#dcfce7", status: "green", from: -Infinity, to: maxV },
          { color: "#ef4444", bg: "#fee2e2", status: "red", from: maxV, to: Infinity }
        ]
      };
    }

    if (minV !== null && maxV !== null) {
      return {
        mode: "two_sided", min: minV, target: tarV, max: maxV,
        zones: [
          { color: "#ef4444", bg: "#fee2e2", status: "red", from: -Infinity, to: minV },
          { color: "#10b981", bg: "#dcfce7", status: "green", from: minV, to: maxV },
          { color: "#ef4444", bg: "#fee2e2", status: "red", from: maxV, to: Infinity }
        ]
      };
    }

    return { mode: "none", min: null, target: null, max: null, zones: [] };
  };

  BoviData.evaluateThresholdStage = function (stageObj, rawVal) {
    var neutral = { status: "neutral", textColor: "#334155", badgeColor: "#64748b", mode: "none" };
    if (rawVal === null || rawVal === undefined || rawVal === "") return neutral;
    var val = Number(rawVal);
    if (isNaN(val) || !stageObj) return neutral;

    var desc = BoviData.describeThresholdZones(stageObj);
    var status = "green";

    if (desc.mode === "lower_risk") {
      var lowCut = desc.min;
      var highCut = (desc.target !== null && desc.target !== undefined) ? desc.target : desc.max;
      if (val <= lowCut) status = "red";
      else if (highCut !== null && highCut !== undefined && val < highCut) status = "yellow";
      else status = "green";
    } else if (desc.mode === "lower_risk_2") {
      status = (val <= desc.min) ? "red" : "green";
    } else if (desc.mode === "upper_risk") {
      var greenCut = (desc.target !== null && desc.target !== undefined) ? desc.target : desc.min;
      var redCut = desc.max;
      if (greenCut !== null && greenCut !== undefined && val <= greenCut) status = "green";
      else if (val < redCut) status = "yellow";
      else status = "red";
    } else if (desc.mode === "upper_risk_2") {
      status = (val >= desc.max) ? "red" : "green";
    } else if (desc.mode === "two_sided") {
      status = (val < desc.min || val > desc.max) ? "red" : "green";
    } else {
      return neutral;
    }

    var textMap = { green: "#15803d", yellow: "#b45309", red: "#dc2626" };
    var badgeMap = { green: "#10b981", yellow: "#f59e0b", red: "#ef4444" };
    return {
      status: status,
      textColor: textMap[status] || "#334155",
      badgeColor: badgeMap[status] || "#64748b",
      mode: desc.mode
    };
  };

  BoviData.evaluateValueStatus = function (slideName, itemKey, rawVal, dim, thresholdsMap) {
    var spec = BoviData.findThresholdSpec(slideName, itemKey, thresholdsMap);
    if (!spec) {
      return { status: "neutral", textColor: "#334155", badgeColor: "#64748b", mode: "none" };
    }
    var stageObj = spec.pre;
    if (spec.post) {
      if (dim === null || dim === undefined || dim === "") {
        stageObj = spec.post;
      } else {
        stageObj = (Number(dim) < 0) ? spec.pre : spec.post;
      }
    }
    return BoviData.evaluateThresholdStage(stageObj, rawVal);
  };

  // ----------------------------------------------------------------------------
  // 5. Record Override Sync (Portal Test Results <-> Dashboard Views)
  // ----------------------------------------------------------------------------

  BoviData.loadLocalOverrides = function () {
    try {
      var raw = localStorage.getItem(BoviData.OVERRIDE_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (e) {}
    return {};
  };

  BoviData.saveLocalOverride = function (rec) {
    if (!rec || rec.raw_id === undefined || rec.raw_id === null) return;
    try {
      var map = BoviData.loadLocalOverrides();
      map[String(rec.raw_id)] = {
        raw_id: rec.raw_id,
        dim: rec.dim !== undefined ? rec.dim : null,
        woa: rec.woa !== undefined ? rec.woa : null,
        parity: rec.parity !== undefined ? rec.parity : null
      };
      localStorage.setItem(BoviData.OVERRIDE_STORAGE_KEY, JSON.stringify(map));
    } catch (e) {}
  };

  BoviData.publishRecordUpdate = function (rec) {
    if (!rec || rec.raw_id === undefined || rec.raw_id === null) return;
    BoviData.saveLocalOverride(rec);
    var payload = {
      raw_id: rec.raw_id,
      dim: rec.dim !== undefined ? rec.dim : null,
      woa: rec.woa !== undefined ? rec.woa : null,
      parity: rec.parity !== undefined ? rec.parity : null
    };
    if (window.location && window.location.protocol !== "file:") {
      fetch("/api/portal-records/" + encodeURIComponent(rec.raw_id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dim: payload.dim, woa: payload.woa, parity: payload.parity })
      }).catch(function () {});
    }
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({
          action: "recordUpdated",
          record: payload
        }, "*");
      }
    } catch (e) {}
  };

  BoviData.registerRecordSync = function (cfg) {
    if (!cfg || typeof cfg.applyOverride !== "function") return;
    var applyAll = function (overridesMap) {
      if (!overridesMap || typeof overridesMap !== "object") return false;
      var changed = false;
      Object.keys(overridesMap).forEach(function (k) {
        if (cfg.applyOverride(overridesMap[k])) {
          changed = true;
        }
      });
      return changed;
    };

    var localMap = BoviData.loadLocalOverrides();
    if (applyAll(localMap) && typeof cfg.onSynced === "function") {
      cfg.onSynced();
    }

    var lastApiSyncAt = 0;
    var syncFromApi = function (force) {
      if (!window.location || window.location.protocol === "file:") return;
      var now = Date.now();
      if (!force && now - lastApiSyncAt < 3000) return;
      lastApiSyncAt = now;
      fetch("/api/portal-records?limit=5000", { cache: "no-store" })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          if (!data || !Array.isArray(data.records)) return;
          var changed = false;
          data.records.forEach(function (r) {
            if (cfg.applyOverride(r)) changed = true;
          });
          if (changed && typeof cfg.onSynced === "function") {
            cfg.onSynced();
          }
        })
        .catch(function () {});
    };

    syncFromApi(true);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") syncFromApi(false);
    });
    window.addEventListener("focus", function () { syncFromApi(false); });

    window.addEventListener("message", function (event) {
      if (!event.data) return;
      if (event.data.action === "recordUpdated" && event.data.record) {
        BoviData.saveLocalOverride(event.data.record);
        if (cfg.applyOverride(event.data.record) && typeof cfg.onSynced === "function") {
          cfg.onSynced();
        }
      } else if (event.data.action === "recordOverridesBatch" && event.data.overrides) {
        var ovs = event.data.overrides;
        Object.keys(ovs).forEach(function (k) { BoviData.saveLocalOverride(ovs[k]); });
        if (applyAll(ovs) && typeof cfg.onSynced === "function") {
          cfg.onSynced();
        }
      }
    });

    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ action: "requestRecordOverrides" }, "*");
      }
    } catch (e) {}
  };

  BoviData.getActiveUserId = function () {
    try {
      var params = new URLSearchParams(window.location.search);
      return params.get("user") || "m.vankleef";
    } catch (e) {
      return "m.vankleef";
    }
  };

  BoviData.formatSampleCountHtml = function (counted, uncounted) {
    var html = '<div style="line-height: 1.15;">' + counted + '</div>';
    if (typeof uncounted === "number" && uncounted >= 0) {
      html += '<div style="font-size: 11px; font-weight: 600; color: #64748b; line-height: 1.2; margin-top: 2px; white-space: nowrap;" title="Uncounted tests in selected farm &amp; period (missing DIM / Weeks of Age, stage filter, or missing value)">(excl. ' + uncounted + ')</div>';
    }
    return html;
  };

  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape" || e.keyCode === 27) {
      var openModals = document.querySelectorAll(".modal.open, .pdf-modal-overlay.open, #standardsModal.open, #detailModal.open");
      openModals.forEach(function (m) {
        m.classList.remove("open");
      });
      var overlay = document.querySelector(".modal-overlay.open");
      if (overlay) overlay.classList.remove("open");
    }
  });

  /**
   * Evaluates Calf Nutri Colostrum & Metabolic scores, remarks, and responsible parameter red flags.
   * Week 1 = 2-7 days (age === 1), Week 2 = 8-14 days (age === 2).
   */
  BoviData.evaluateCalfScores = function (age, vals) {
    var v = vals || {};
    var pick = function () {
      for (var i = 0; i < arguments.length; i++) {
        var raw = v[arguments[i]];
        var n = BoviData._toNumOrNull(raw);
        if (n !== null) return n;
      }
      return null;
    };
    var ggt = pick("GGT");
    var tp = pick("TP", "Total Protein");
    var alb = pick("ALB", "Albumin", "Albumine");
    var tc = pick("TC", "Total Cholesterol", "Cholesterol");

    var col_score = null, col_level = null, col_remarks = "";
    var met_score = null, met_level = null, met_remarks = "";
    var colRedGGT = false, colRedTP = false, metRedALB = false, metRedTC = false;

    if (age === 1) {
      col_score = "Optimal"; col_level = 4;
      if ((ggt !== null && ggt < 100) || (tp !== null && tp < 50)) { col_score = "Insufficient"; col_level = 1; }
      else if (ggt === null || tp === null) { col_score = "N/A"; col_level = 0; }
      else if (ggt < 300 || tp < 58) { col_score = "Moderate"; col_level = 2; }
      else if (ggt < 600 || tp < 62) { col_score = "Good"; col_level = 3; }

      if (col_level === 1 || col_level === 2) {
        colRedGGT = (ggt !== null && ggt < 300);
        colRedTP = (tp !== null && tp < 58);
      }
      if (col_level >= 1 && col_level <= 3) {
        if (ggt !== null && ggt < 300 && tp !== null && tp < 58) col_remarks = "colostrum quantity and quality";
        else if (ggt !== null && ggt < 300 && (tp === null || tp >= 58)) col_remarks = "colostrum quantity (volume, timing)";
        else if ((ggt === null || ggt >= 300) && tp !== null && tp < 58) col_remarks = "colostrum quality";
      }

      met_score = "Optimal"; met_level = 4;
      if ((alb !== null && alb < 25) || (tc !== null && tc < 1.0)) { met_score = "Insufficient"; met_level = 1; }
      else if (alb === null || tc === null) { met_score = "N/A"; met_level = 0; }
      else if (alb < 28 || tc < 1.5) { met_score = "Moderate"; met_level = 2; }
      else if (alb < 32 || tc < 2.5) { met_score = "Good"; met_level = 3; }

      if (met_level === 1 || met_level === 2) {
        metRedALB = (alb !== null && alb < 28);
        metRedTC = (tc !== null && tc < 1.5);
      }
      if (met_level >= 1 && met_level <= 3) {
        if (alb !== null && alb < 28 && tc !== null && tc < 1.5) met_remarks = "protein supply dam, colostrum/milk supply calf";
        else if (alb !== null && alb < 28) met_remarks = "protein supply dam";
        else if (tc !== null && tc < 1.5) met_remarks = "colostrum/milk supply calf";
      }
    } else if (age === 2) {
      col_score = "Optimal"; col_level = 4;
      if ((ggt !== null && ggt < 50) || (tp !== null && tp < 50)) { col_score = "Insufficient"; col_level = 1; }
      else if (ggt === null || tp === null) { col_score = "N/A"; col_level = 0; }
      else if (ggt < 100 || tp < 55) { col_score = "Moderate"; col_level = 2; }
      else if (ggt < 200 || tp < 60) { col_score = "Good"; col_level = 3; }

      if (col_level === 1 || col_level === 2) {
        colRedGGT = (ggt !== null && ggt < 100);
        colRedTP = (tp !== null && tp < 55);
      }
      if (col_level >= 1 && col_level <= 3) {
        if (ggt !== null && ggt < 100 && tp !== null && tp < 55) col_remarks = "colostrum quantity and quality";
        else if (ggt !== null && ggt < 100 && (tp === null || tp >= 55)) col_remarks = "colostrum quantity (volume, timing)";
        else if ((ggt === null || ggt >= 100) && tp !== null && tp < 55) col_remarks = "colostrum quality";
      }

      met_score = "Optimal"; met_level = 4;
      if ((alb !== null && alb < 26) || (tc !== null && tc < 1.2)) { met_score = "Insufficient"; met_level = 1; }
      else if (alb === null || tc === null) { met_score = "N/A"; met_level = 0; }
      else if (alb < 28 || tc < 1.8) { met_score = "Moderate"; met_level = 2; }
      else if (alb < 32 || tc < 2.8) { met_score = "Good"; met_level = 3; }

      if (met_level === 1 || met_level === 2) {
        metRedALB = (alb !== null && alb < 28);
        metRedTC = (tc !== null && tc < 1.8);
      }
      if (met_level >= 1 && met_level <= 3) {
        if (alb !== null && alb < 28 && tc !== null && tc < 1.8) met_remarks = "protein supply dam and early milk supply, colostrum/milk supply calf";
        else if (alb !== null && alb < 28) met_remarks = "protein supply dam and early milk supply";
        else if (tc !== null && tc < 1.8) met_remarks = "colostrum/milk supply calf";
      }
    }

    return {
      col_score: col_score, col_level: col_level, col_remarks: col_remarks,
      met_score: met_score, met_level: met_level, met_remarks: met_remarks,
      colRedGGT: colRedGGT, colRedTP: colRedTP,
      metRedALB: metRedALB, metRedTC: metRedTC
    };
  };

  BoviData.NB_CLASS_META = [
    { key: "Class A", letter: "A", badgeText: "A - Healthy Profile", fullName: "Class A - Healthy Profile", badgeClass: "badge-a", action: "Reference profile", color: "#15803d", badgeCss: "background: #dcfce7; color: #14532d; border: 1px solid #86efac;" },
    { key: "Class B", letter: "B", badgeText: "B - Compensated Challenge", fullName: "Class B - Compensated Challenge", badgeClass: "badge-b", action: "Watch list", color: "#84cc16", badgeCss: "background: #f0fdf4; color: #4d7c0f; border: 1px solid #bef264;" },
    { key: "Class C", letter: "C", badgeText: "C - Inflammatory Alert", fullName: "Class C - Inflammatory Alert", badgeClass: "badge-c", action: "Targeted monitoring", color: "#eab308", badgeCss: "background: #fef9c3; color: #a16207; border: 1px solid #fde047;" },
    { key: "Class D", letter: "D", badgeText: "D - Metabolic Alert", fullName: "Class D - Metabolic Alert", badgeClass: "badge-d", action: "Targeted monitoring", color: "#f59e0b", badgeCss: "background: #fef3c7; color: #b45309; border: 1px solid #fcd34d;" },
    { key: "Class E", letter: "E", badgeText: "E - Severe Inflammatory Stress", fullName: "Class E - Severe Inflammatory Stress", badgeClass: "badge-e", action: "Inflammation/protein review", color: "#f97316", badgeCss: "background: #ffedd5; color: #c2410c; border: 1px solid #fdba74;" },
    { key: "Class F", letter: "F", badgeText: "F - Severe Metabolic Stress", fullName: "Class F - Severe Metabolic Stress", badgeClass: "badge-f", action: "Metabolic/liver review", color: "#ef4444", badgeCss: "background: #fee2e2; color: #dc2626; border: 1px solid #fca5a5;" },
    { key: "MSS", letter: "G", badgeText: "G - Multi-System Stress", fullName: "Class G - Multi-System Stress", badgeClass: "badge-mss", action: "Highest review priority", color: "#991b1b", badgeCss: "background: #fecaca; color: #7f1d1d; border: 1px solid #f87171;" }
  ];

  /**
   * Evaluates FarmLabo Nutri Balance decision tree, severity scores, Critical Core, and abnormal flags.
   */
  BoviData.evaluateNutriBalanceDecision = function (vals, opts) {
    var v = vals || {};
    var o = opts || {};
    var pick = function () {
      for (var i = 0; i < arguments.length; i++) {
        var raw = v[arguments[i]];
        var n = BoviData._toNumOrNull(raw);
        if (n !== null) return n;
      }
      return null;
    };
    var alb = pick("alb", "Albumin", "ALB", "Albumine");
    var cho = pick("cho", "TC", "Total Cholesterol", "Cholesterol");
    var tb = pick("tb", "Bilirubin", "TB", "TBil");
    var nefa = pick("nefa", "NEFA");
    var bun = pick("bun", "BUN");
    var tp = pick("tp", "TP", "Total Protein");
    var rawGlb = pick("glb", "GLB", "Globulin");
    var rawAg = pick("ag", "A/G", "A/G ratio", "AG");

    var glb = (rawGlb !== null) ? rawGlb : ((tp !== null && alb !== null) ? Math.max(0, tp - alb) : null);
    var glbCorr = (glb !== null) ? ((glb > 100) ? 100 : glb) : null;
    var agRatio = (rawAg !== null) ? rawAg : ((glb !== null && glb > 0 && alb !== null) ? (alb / glb) : null);
    var rawLhi = pick("lhi", "LHI");
    var lhi = (rawLhi !== null) ? rawLhi : ((alb !== null && cho !== null && tb !== null) ? (0.202927 * alb + 0.673970 * cho - 0.052698 * tb - 9.809208) : null);
    var rawNefaCho = pick("NEFA/TC", "NEFA / Cholesterol ratio");
    var nefaCho = (rawNefaCho !== null) ? rawNefaCho : ((nefa !== null && cho !== null && cho > 0) ? (nefa / cho) : null);

    var TB_CUTOFF = 0.80 * 17.104;
    var CHO_CUTOFF = 85 / 38.67;

    var isAlbAlert = (alb !== null && alb < 36.4);
    var isNefaAlert = (nefa !== null && nefa >= 0.700);
    var isTbAlert = (tb !== null && tb >= TB_CUTOFF);
    var isChoAlert = Boolean(o.choAlert || (cho !== null && cho < CHO_CUTOFF));
    var isGlbAlert = (glbCorr !== null && glbCorr >= 43.6);
    var isAgAlert = (agRatio !== null && agRatio <= 0.91);
    var isLhiAlert = (lhi !== null && lhi <= -2.0);

    var metabolicScore = (isNefaAlert ? 1 : 0) + (isLhiAlert ? 1 : 0) + (isTbAlert ? 1 : 0) + (isChoAlert ? 1 : 0);
    var inflammationScore = (isAlbAlert ? 1 : 0) + (isGlbAlert ? 1 : 0) + (isAgAlert ? 1 : 0);
    var criticalCore = ((metabolicScore >= 3 && inflammationScore >= 2) || (metabolicScore >= 2 && inflammationScore >= 3));

    var metaIdx = 0; // Class A default
    if (o.forceMss || (metabolicScore >= 2 && inflammationScore >= 2)) metaIdx = 6; // G
    else if (metabolicScore >= 3 && inflammationScore < 2) metaIdx = 5; // F
    else if (inflammationScore >= 3 && metabolicScore < 2) metaIdx = 4; // E
    else if (metabolicScore >= 2) metaIdx = 3; // D
    else if (inflammationScore >= 2) metaIdx = 2; // C
    else if (metabolicScore + inflammationScore >= 1) metaIdx = 1; // B

    var meta = BoviData.NB_CLASS_META[metaIdx];
    return {
      alb: alb, cho: cho, tb: tb, nefa: nefa, bun: bun, tp: tp,
      glb: glb, glbCorr: glbCorr, agRatio: agRatio, lhi: lhi, nefaCho: nefaCho,
      isAlbAlert: isAlbAlert, isNefaAlert: isNefaAlert, isTbAlert: isTbAlert,
      isChoAlert: isChoAlert, isGlbAlert: isGlbAlert, isAgAlert: isAgAlert, isLhiAlert: isLhiAlert,
      metabolicScore: metabolicScore, inflammationScore: inflammationScore, criticalCore: criticalCore,
      classKey: meta.key, classLetter: meta.letter, className: meta.fullName,
      classBadgeText: meta.badgeText, badgeClass: meta.badgeClass,
      action: meta.action, color: meta.color, badgeCss: meta.badgeCss, meta: meta
    };
  };

  window.onSlideChange = function () { BoviData.onSlideChange("slideSelect"); };
  window.navigateToChart = BoviData.navigateToChart;
  window.navigateToResults = BoviData.navigateToResults;
  window.parseDateStr = BoviData.parseDateStr;
  window.getFilteredDatesForPreset = BoviData.getFilteredDatesForPreset;
  window.closePdfExportModal = function () { BoviData.closePdfExportModal("pdfExportOverlay"); };

  /* =========================================================================
     Report Basket & Subtle Edit Mode Shared Handlers (Dynamic State)
     ========================================================================= */
  var STORAGE_KEY_BASKET = "bovidata_report_basket_items";
  var currentEditSlide = null;

  var DEFAULT_BASKET_ITEMS = [
    { id: 'b_1', farmId: 'Farm_01', farmName: 'Farm_01 (Klevet Dairy)', slideId: 'Transition', slideTitle: 'Transition Cow', condition: 'All Stages · 2026/08/18 – 10/24', comment: 'All stages transition profile. NEFA elevation observed in close-up group.' },
    { id: 'b_2', farmId: 'Farm_01', farmName: 'Farm_01 (Klevet Dairy)', slideId: 'Transition', slideTitle: 'Transition Cow', condition: 'Fresh Stage Only · 2026/10/01 – 10/24', comment: 'Fresh stage follow-up. Ketone levels within normal limits.' },
    { id: 'b_3', farmId: 'Farm_02', farmName: 'Farm_02 (Oosterhof Dairy)', slideId: 'Downer', slideTitle: 'Downer Cow', condition: 'Cow #4028 · 2026/10/12', comment: 'Cow #4028 acute recumbency evaluation. Severe hypocalcemia noted.' },
    { id: 'b_4', farmId: 'Farm_02', farmName: 'Farm_02 (Oosterhof Dairy)', slideId: 'Liver Function', slideTitle: 'Liver Function', condition: 'Close-up Group · 2026/09 – 10', comment: 'Close-up group liver function screening. AST slightly elevated.' }
  ];

  window.getBasketItems = function () {
    try {
      var raw = localStorage.getItem(STORAGE_KEY_BASKET);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return DEFAULT_BASKET_ITEMS.slice();
  };

  window.saveBasketItems = function (items) {
    try {
      localStorage.setItem(STORAGE_KEY_BASKET, JSON.stringify(items));
    } catch (e) {}
    window.renderBasketDrawer();
  };

  window.renderBasketDrawer = function () {
    var items = window.getBasketItems();
    var count = items.length;

    // Update Badges
    var badges = document.querySelectorAll('#basketCountBadge, .basket-badge');
    badges.forEach(function (b) { b.textContent = count; });
    var drawerCounts = document.querySelectorAll('#drawerTotalCount');
    drawerCounts.forEach(function (dc) { dc.textContent = count; });

    var bodyContainers = document.querySelectorAll('.basket-flyout-body');
    if (bodyContainers.length === 0) return;

    // Group items by farmId
    var groups = {};
    items.forEach(function (it) {
      if (!groups[it.farmId]) {
        groups[it.farmId] = { farmName: it.farmName || it.farmId, list: [] };
      }
      groups[it.farmId].list.push(it);
    });

    var html = '';
    var farmKeys = Object.keys(groups);
    if (farmKeys.length === 0) {
      html = '<div style="padding: 24px; text-align: center; color: #94a3b8; font-size: 12px; font-weight: 600;">Report Basket is empty.</div>';
    } else {
      farmKeys.forEach(function (fId) {
        var g = groups[fId];
        html += '<div class="basket-farm-group" id="farmGroup_' + fId + '">';
        html += '  <div class="basket-farm-header">';
        html += '    <div class="basket-farm-name">';
        html += '      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V7l7-4 7 4v14M10 9h4M10 13h4M10 17h4"/></svg>';
        html += '      <span>' + g.farmName + '</span>';
        html += '    </div>';
        html += '    <div style="display: flex; align-items: center; gap: 6px;">';
        html += '      <span class="basket-farm-count">' + g.list.length + ' slides</span>';
        html += '      <button type="button" class="btn-basket-checkout-farm" onclick="checkoutFarmReport(\'' + fId + '\')" title="Checkout & Export report for ' + g.farmName + '">';
        html += '        <span>Checkout</span>';
        html += '        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>';
        html += '      </button>';
        html += '    </div>';
        html += '  </div>';
        html += '  <div class="basket-slide-list">';
        g.list.forEach(function (slide, idx) {
          html += '    <div class="basket-slide-item" id="basketItem_' + slide.id + '">';
          html += '      <div class="basket-slide-info">';
          html += '        <span class="basket-slide-title">' + slide.slideTitle + '</span>';
          html += '        <span class="basket-slide-cond">' + slide.condition + '</span>';
          html += '      </div>';
          html += '      <div class="basket-item-actions">';
          html += '        <button type="button" class="btn-basket-action preview" onclick="previewBasketSlide(\'' + slide.id + '\')" title="Preview report and edit notes for this condition">Preview</button>';
          html += '        <button type="button" class="btn-basket-action" onclick="enterEditMode(\'' + fId + '\', \'' + slide.slideTitle + '\', \'' + slide.condition + '\', \'' + slide.id + '\')">Edit</button>';
          html += '        <button type="button" class="btn-basket-action danger" onclick="deleteBasketSlide(\'' + slide.id + '\')">Del</button>';
          html += '      </div>';
          html += '    </div>';
        });
        html += '  </div>';
        html += '</div>';
      });
    }

    bodyContainers.forEach(function (bc) {
      bc.innerHTML = html;
    });

    // Also ensure drawer header has no general checkout button, only title and close
    var headers = document.querySelectorAll('.basket-flyout-header');
    headers.forEach(function (h) {
      h.innerHTML = `
        <div class="basket-flyout-title">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <rect x="6" y="3" width="14" height="18" rx="2"></rect>
            <line x1="9.5" y1="3" x2="9.5" y2="21"></line>
            <path d="M3.5 7h3"></path>
            <path d="M3.5 12h3"></path>
            <path d="M3.5 17h3"></path>
          </svg>
          <span>Basket (<span id="drawerTotalCount">${count}</span> Slides)</span>
        </div>
        <button type="button" class="btn-basket-close-icon" onclick="toggleBasketDrawer()" title="Close">×</button>
      `;
    });
  };

  window.toggleBasketDrawer = function () {
    var drawer = document.getElementById('basketFlyoutDrawer');
    if (!drawer) return;
    var isVisible = drawer.style.display === 'block';
    drawer.style.display = isVisible ? 'none' : 'block';
    if (!isVisible) {
      window.renderBasketDrawer();
    }
  };

  window.enterEditMode = function (farmId, slideName, conditionText, id) {
    currentEditSlide = { farmId: farmId, slideName: slideName, conditionText: conditionText, id: id };
    var drawer = document.getElementById('basketFlyoutDrawer');
    if (drawer) drawer.style.display = 'none';

    var indicator = document.getElementById('basketEditIndicator');
    var label = document.getElementById('basketEditLabel');
    if (indicator && label) {
      label.textContent = 'Editing: ' + slideName + ' (' + farmId + ')';
      indicator.style.display = 'inline-flex';
    }

    var addBtn = document.getElementById('btnAddToBasket');
    var addBtnText = document.getElementById('btnAddToBasketText');
    var addBtnIcon = document.getElementById('btnAddToBasketIcon');
    if (addBtn && addBtnText) {
      addBtn.classList.add('editing-mode');
      addBtnText.textContent = 'Update Slide';
      if (addBtnIcon) {
        addBtnIcon.innerHTML = '<polyline points="20 6 9 17 4 12"></polyline>';
      }
    }
  };

  window.exitEditMode = function () {
    currentEditSlide = null;
    var indicator = document.getElementById('basketEditIndicator');
    if (indicator) indicator.style.display = 'none';

    var addBtn = document.getElementById('btnAddToBasket');
    var addBtnText = document.getElementById('btnAddToBasketText');
    var addBtnIcon = document.getElementById('btnAddToBasketIcon');
    if (addBtn && addBtnText) {
      addBtn.classList.remove('editing-mode');
      addBtnText.textContent = 'Add to Basket';
      if (addBtnIcon) {
        addBtnIcon.innerHTML = '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="12" x2="12" y2="18"></line><line x1="9" y1="15" x2="15" y2="15"></line>';
      }
    }
  };

  // Toast Notification for Basket Actions
  window.showBasketToast = function (message, type) {
    var toast = document.getElementById('basketActionToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'basketActionToast';
      toast.style.cssText = 'position: fixed; bottom: 24px; right: 24px; background: #0f172a; color: #ffffff; padding: 10px 18px; border-radius: 8px; font-size: 12.5px; font-weight: 600; box-shadow: 0 8px 24px rgba(0,0,0,0.18); z-index: 99999; display: flex; align-items: center; gap: 8px; transition: opacity 0.25s ease, transform 0.25s ease; opacity: 0; transform: translateY(10px); pointer-events: none; border: 1px solid rgba(255,255,255,0.1);';
      document.body.appendChild(toast);
    }
    var icon = type === 'error' ? '⚠' : '✓';
    var iconColor = type === 'error' ? '#ef4444' : '#38bdf8';
    toast.innerHTML = '<span style="color: ' + iconColor + '; font-weight: 800;">' + icon + '</span> <span>' + message + '</span>';
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
    }, 3200);
  };

  window.handleBasketAddOrUpdate = function () {
    var items = window.getBasketItems();
    var curFarm = (typeof selectedFarm !== 'undefined' && selectedFarm) ? selectedFarm : 'Farm_01';
    if (typeof tableSelectedFarm !== 'undefined' && tableSelectedFarm) curFarm = tableSelectedFarm;
    var farmSel = document.getElementById('farmSelect') || document.getElementById('tableFarmSelect');
    if (farmSel && farmSel.value) curFarm = farmSel.value;
    if (curFarm === 'ALL') curFarm = 'Farm_01';

    var curFarmName = curFarm === 'Farm_01' ? 'Farm_01 (Klevet Dairy)' : curFarm === 'Farm_02' ? 'Farm_02 (Oosterhof Dairy)' : curFarm;

    // Detect slide title
    var slideTitle = 'Transition Cow';
    var pageTitle = document.title || '';
    if (pageTitle.indexOf('Downer') !== -1 || window.location.pathname.indexOf('Downer') !== -1) slideTitle = 'Downer Cow';
    else if (pageTitle.indexOf('Liver') !== -1 || window.location.pathname.indexOf('Liver') !== -1) slideTitle = 'Liver Function';
    else if (pageTitle.indexOf('NutriBalance') !== -1 || window.location.pathname.indexOf('NutriBalance') !== -1) {
      slideTitle = (window.location.pathname.indexOf('Table') !== -1 || pageTitle.indexOf('Table') !== -1) ? 'Nutri Balance (Table)' : 'Nutri Balance';
    }
    else if (pageTitle.indexOf('CalfNutri') !== -1 || window.location.pathname.indexOf('CalfNutri') !== -1) {
      slideTitle = (window.location.pathname.indexOf('Colostrum') !== -1 || pageTitle.indexOf('Colostrum') !== -1) ? 'Calf Nutri (Colostrum)' : 'Calf Nutri';
    }

    // Detect condition summary
    var cond = 'All Stages';
    var pStart = (typeof rangeStartDate !== 'undefined' && rangeStartDate) ? rangeStartDate : '2026/08/18';
    var pEnd = (typeof rangeEndDate !== 'undefined' && rangeEndDate) ? rangeEndDate : '2026/10/24';
    if (typeof tableStartDate !== 'undefined' && tableStartDate) pStart = tableStartDate;
    if (typeof tableEndDate !== 'undefined' && tableEndDate) pEnd = tableEndDate;
    cond += ' · ' + pStart + ' – ' + pEnd;

    if (currentEditSlide) {
      // Update existing item
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === currentEditSlide.id) {
          items[i].condition = cond;
          items[i].slideTitle = slideTitle;
          break;
        }
      }
      window.saveBasketItems(items);
      window.showBasketToast('Updated in Report Basket: ' + slideTitle);
      window.exitEditMode();
    } else {
      // Add new item
      var newId = 'b_' + Date.now();
      items.push({
        id: newId,
        farmId: curFarm,
        farmName: curFarmName,
        slideId: slideTitle,
        slideTitle: slideTitle,
        condition: cond,
        comment: ''
      });
      window.saveBasketItems(items);
      window.showBasketToast('Added to Report Basket: ' + slideTitle + ' (' + curFarm + ')');
    }
  };

  window.deleteBasketSlide = function (id) {
    var items = window.getBasketItems();
    items = items.filter(function (it) { return it.id !== id; });
    window.saveBasketItems(items);
    window.showBasketToast('Slide removed from Basket');
  };

  window.checkoutFarmReport = function (farmId) {
    var items = window.getBasketItems();
    var farmSlides = items.filter(function (it) { return it.farmId === farmId; });
    if (farmSlides.length === 0) {
      window.showBasketToast('No slides in basket for ' + farmId, 'error');
      return;
    }
    var drawer = document.getElementById('basketFlyoutDrawer');
    if (drawer) drawer.style.display = 'none';

    // Open Unified Basket Report Preview Modal
    window.openBasketReportModal(farmId);
  };

  /**
   * Unified Basket Report Preview Modal
   * Displays all basket slides for the given farm:
   * - Header: Farmer Info (Name/Address), Vet/Clinic Info (Name/Address/Logo), BoviLab/BoviData System Logo
   * - Recommendation text area with instant preview
   * - Each Slide: Chart followed directly by Data Table
   * - Clear page breaks between slides
   */
  /**
   * Helper: Render Horizontal Gauge Bar SVG matching browser screen style for Downer Cow and Liver Function
   * Compact width (380px) to fit in 2-column (3 rows x 2 cols) grid layouts.
   */
  function renderHorizontalGaugeSvg(cfg, val) {
    var svgW = 380, svgH = 32;
    var padL = 8, padR = 12;
    var plotW = svgW - padL - padR;
    var barY = 7, barH = 6.5;
    var scaleVal = function (v) {
      var clamped = Math.max(cfg.min, Math.min(cfg.max, v));
      return padL + ((clamped - cfg.min) / (cfg.max - cfg.min)) * plotW;
    };

    var svg = `<svg viewBox="0 0 ${svgW} ${svgH}" width="100%" height="${svgH}" style="display:block;">`;

    // Multi-color zones
    cfg.zones.forEach(function (z, idx) {
      var x1 = scaleVal(z.from);
      var x2 = scaleVal(z.to);
      var w = Math.max(0, x2 - x1);
      var rx = (idx === 0 || idx === cfg.zones.length - 1) ? 3 : 0;
      svg += `<rect x="${x1}" y="${barY}" width="${w}" height="${barH}" fill="${z.color}" rx="${rx}" ry="${rx}"/>`;
    });

    // Value circle marker (solid dark blue/black circle with white border, matching browser)
    if (val !== null && val !== undefined && !isNaN(val)) {
      var cx = scaleVal(val);
      var cy = barY + barH / 2;
      svg += `<circle cx="${cx}" cy="${cy}" r="6" fill="#0f172a" stroke="#ffffff" stroke-width="2"/>`;
    }

    // Ticks & labels
    cfg.ticks.forEach(function (t) {
      var tx = scaleVal(t);
      svg += `<line x1="${tx}" y1="${barY + barH}" x2="${tx}" y2="${barY + barH + 4}" stroke="#94a3b8" stroke-width="1"/>`;
      var lblStr = (cfg.decimals > 0 && t % 1 !== 0) ? t.toFixed(cfg.decimals) : String(t);
      svg += `<text x="${tx}" y="${barY + barH + 12}" font-size="8" fill="#64748b" text-anchor="middle" font-family="sans-serif">${lblStr}</text>`;
    });

    svg += `</svg>`;
    return svg;
  }

  function renderCowGaugeRow(name, val, unit, decimals, min, max, ticks, zones) {
    var valStr = (val !== null && val !== undefined && !isNaN(val)) ? Number(val).toFixed(decimals) : '--';
    var valColor = '#0f172a';
    if (val !== null && val !== undefined && !isNaN(val)) {
      for (var i = 0; i < zones.length; i++) {
        if (val >= zones[i].from && val <= zones[i].to) {
          valColor = zones[i].color === '#10b981' ? '#15803d' : (zones[i].color === '#f59e0b' ? '#b45309' : '#dc2626');
          break;
        }
      }
    }

    var svgW = 280, svgH = 22;
    var padL = 4, padR = 6;
    var plotW = svgW - padL - padR;
    var barY = 3, barH = 5;
    var scaleVal = function (v) {
      var clamped = Math.max(min, Math.min(max, v));
      return padL + ((clamped - min) / (max - min)) * plotW;
    };

    var svg = `<svg viewBox="0 0 ${svgW} ${svgH}" width="100%" height="${svgH}" style="display:block; overflow:visible;">`;
    
    // 1. Color Zones
    zones.forEach(function (z) {
      var x1 = scaleVal(z.from);
      var x2 = scaleVal(z.to);
      var w = Math.max(0, x2 - x1);
      svg += `<rect x="${x1}" y="${barY}" width="${w}" height="${barH}" fill="${z.color}" rx="1.5"/>`;
    });

    // 2. Tick marks and numeric labels
    if (Array.isArray(ticks)) {
      ticks.forEach(function (t) {
        var tx = scaleVal(t);
        svg += `<line x1="${tx}" y1="${barY + barH}" x2="${tx}" y2="${barY + barH + 3}" stroke="#94a3b8" stroke-width="1"/>`;
        svg += `<text x="${tx}" y="${barY + barH + 11}" text-anchor="middle" font-size="7.5" fill="#64748b" font-weight="600">${t}</text>`;
      });
    }

    // 3. Current Value Marker (Black circle with white border)
    if (val !== null && val !== undefined && !isNaN(val)) {
      var cx = scaleVal(val);
      var cy = barY + barH / 2;
      svg += `<circle cx="${cx}" cy="${cy}" r="4" fill="#000000" stroke="#ffffff" stroke-width="1.5"/>`;
    }
    svg += `</svg>`;

    return `
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:2px;">
        <div style="width:88px; flex-shrink:0; line-height:1.15;">
          <div style="font-size:9px; font-weight:700; color:#334155;">${name}:</div>
          <div style="font-size:9.5px; font-weight:800; color:${valColor};">${valStr} ${unit}</div>
        </div>
        <div style="flex:1;">
          ${svg}
        </div>
      </div>
    `;
  }

  function renderSingleDownerCowCard(cow, farmId) {
    var cId = cow.cow_id || 'Unknown';
    var dStr = cow.date_display || cow.date || '18-08-2025';
    var metaInfo = [];
    if (cow.parity !== null && cow.parity !== undefined && cow.parity !== '') metaInfo.push(`Parity: ${cow.parity}`);
    if (cow.dim !== null && cow.dim !== undefined && cow.dim !== '') metaInfo.push(`DIM: ${cow.dim}`);
    var metaStr = metaInfo.length ? `<span style="font-size:9px; color:#64748b; font-weight:600; margin-left:6px;">(${metaInfo.join(' · ')})</span>` : '';

    return `
      <div class="unified-chart-card unified-cow-cell" style="background:#ffffff; border:1px solid #cbd5e1; border-radius:8px; padding:8px 12px; box-sizing:border-box; display:flex; flex-direction:column; justify-content:space-between; min-height:225px; max-height:245px;">
        <!-- Clean Cow Header (No redundant badges or action buttons) -->
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; padding-bottom:3px; margin-bottom:5px;">
          <div style="display:flex; align-items:baseline;">
            <span style="font-size:12px; font-weight:800; color:#0f172a;">Cow ID: ${cId}</span>
            ${metaStr}
          </div>
          <span style="font-size:10px; font-weight:700; color:#475569; font-family:monospace;">${dStr}</span>
        </div>

        <!-- Metabolic Gauges (Ca, P, Mg, NEFA) matching Attachment 5 ranges & ticks -->
        <div style="display:flex; flex-direction:column; gap:1px;">
          ${renderCowGaugeRow('Calcium', cow.Calcium, 'mmol/L', 3, 1.3, 3.0, [1.3, 1.5, 2.0, 2.3, 2.5, 3.0], [{from:1.3, to:2.0, color:'#ef4444'}, {from:2.0, to:2.3, color:'#f59e0b'}, {from:2.3, to:3.0, color:'#10b981'}])}
          ${renderCowGaugeRow('Phosphorus', cow.Phosphorus, 'mmol/L', 2, 1.0, 1.7, [1.0, 1.2, 1.3, 1.5, 1.7], [{from:1.0, to:1.3, color:'#ef4444'}, {from:1.3, to:1.5, color:'#f59e0b'}, {from:1.5, to:1.7, color:'#10b981'}])}
          ${renderCowGaugeRow('Magnesium', cow.Magnesium, 'mmol/L', 2, 0.6, 1.3, [0.6, 0.7, 0.8, 1.0, 1.1, 1.3], [{from:0.6, to:0.8, color:'#ef4444'}, {from:0.8, to:1.0, color:'#f59e0b'}, {from:1.0, to:1.3, color:'#10b981'}])}
          ${renderCowGaugeRow('NEFA', cow.NEFA, 'mmol/L', 3, 0.0, 0.7, [0, 0.2, 0.4, 0.6, 0.7], [{from:0, to:0.4, color:'#10b981'}, {from:0.4, to:0.6, color:'#f59e0b'}, {from:0.6, to:0.7, color:'#ef4444'}])}
        </div>

        <!-- Prognosis Section matching Attachment 5 -->
        <div style="border-top:1px dashed #cbd5e1; padding-top:2px; margin-top:2px;">
          <div style="text-align:center; font-size:9.5px; font-weight:800; color:#334155; line-height:1.1;">
            Prognosis
          </div>
          <div style="text-align:center; font-size:7px; color:#64748b; line-height:1.1; margin-bottom:2px;">
            * Note: Although less specific to muscle, AST is more suitable than CK as an indicator for downer prognosis.
          </div>
          <div style="display:flex; flex-direction:column; gap:1px;">
            ${renderCowGaugeRow('AST', cow.AST, 'U/L', 0, 0, 1000, [0, 250, 500, 750, 950, 1000], [{from:0, to:500, color:'#10b981'}, {from:500, to:950, color:'#f59e0b'}, {from:950, to:1000, color:'#ef4444'}])}
            ${renderCowGaugeRow('CK', cow.CK, 'U/L', 0, 0, 10000, [0, 2500, 5000, 7500, 9500, 10000], [{from:0, to:7500, color:'#10b981'}, {from:7500, to:9500, color:'#f59e0b'}, {from:9500, to:10000, color:'#ef4444'}])}
          </div>
        </div>
      </div>
    `;
  }

  function renderSingleLiverCowCard(cow, farmId) {
    var cId = cow.cow_id || 'Unknown';
    var dStr = cow.date_display || cow.date || '26-10-2026';
    var dimInfo = (cow.dim !== null && cow.dim !== undefined && cow.dim !== '') ? `<span style="font-size:9px; color:#64748b; font-weight:600; margin-left:6px;">(DIM: +${cow.dim}d)</span>` : '';

    return `
      <div class="unified-chart-card unified-cow-cell" style="background:#ffffff; border:1px solid #cbd5e1; border-radius:8px; padding:8px 12px; box-sizing:border-box; display:flex; flex-direction:column; justify-content:space-between; min-height:225px; max-height:245px;">
        <!-- Clean Cow Header (No redundant badges or action buttons) -->
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; padding-bottom:3px; margin-bottom:5px;">
          <div style="display:flex; align-items:baseline;">
            <span style="font-size:12px; font-weight:800; color:#0f172a;">Cow ID: ${cId}</span>
            ${dimInfo}
          </div>
          <span style="font-size:10px; font-weight:700; color:#475569; font-family:monospace;">${dStr}</span>
        </div>

        <!-- Liver Function Gauges (6 items) -->
        <div style="display:flex; flex-direction:column; gap:2px;">
          ${renderCowGaugeRow('AST', cow.AST, 'U/L', 0, 10, 500, [10, 100, 200, 300, 400, 500], [{from:10, to:83, color:'#10b981'}, {from:83, to:150, color:'#f59e0b'}, {from:150, to:500, color:'#ef4444'}])}
          ${renderCowGaugeRow('GGT', cow.GGT, 'U/L', 0, 10, 300, [10, 50, 100, 150, 200, 300], [{from:10, to:37, color:'#10b981'}, {from:37, to:60, color:'#f59e0b'}, {from:60, to:300, color:'#ef4444'}])}
          ${renderCowGaugeRow('Total Cholesterol', cow.TC, 'mmol/L', 2, 1.5, 6.0, [1.5, 2.5, 3.5, 4.5, 6.0], [{from:1.5, to:2.0, color:'#ef4444'}, {from:2.0, to:4.5, color:'#10b981'}, {from:4.5, to:6.0, color:'#f59e0b'}])}
          ${renderCowGaugeRow('NEFA', cow.NEFA, 'mmol/L', 3, 0.0, 0.5, [0.0, 0.1, 0.2, 0.3, 0.4, 0.5], [{from:0.0, to:0.2, color:'#10b981'}, {from:0.2, to:0.35, color:'#f59e0b'}, {from:0.35, to:0.5, color:'#ef4444'}])}
          ${renderCowGaugeRow('Albumin', cow.ALB, 'g/L', 1, 25, 50, [25, 30, 35, 40, 45, 50], [{from:25, to:32, color:'#ef4444'}, {from:32, to:38, color:'#10b981'}, {from:38, to:50, color:'#f59e0b'}])}
          ${renderCowGaugeRow('Total Protein', cow.TP, 'g/L', 1, 40, 100, [40, 50, 60, 70, 80, 100], [{from:40, to:67, color:'#ef4444'}, {from:67, to:89, color:'#10b981'}, {from:89, to:100, color:'#f59e0b'}])}
        </div>
      </div>
    `;
  }

  /**
   * Helper: Shared Cow Records Resolver ensuring chart cards and data table present the EXACT same cows
   */
  function getSlideCowRecords(slide, farmId) {
    var title = slide.slideTitle || '';
    if (title.indexOf('Downer') !== -1) {
      var dList = (typeof window.downerData !== 'undefined' && Array.isArray(window.downerData)) ? window.downerData : [];
      var cows = dList.filter(function (d) { return (!farmId || d.farm_id === farmId); });
      if (cows.length === 0) {
        cows = [
          { cow_id: 'NL-4021', farm_id: farmId, parity: 2, date_display: '18-08-2025', date: '2025-08-18', Calcium: 1.56, Phosphorus: 1.08, Magnesium: 1.20, NEFA: 0.528, AST: 120, CK: 277, diag: 'Hypocalcemia' },
          { cow_id: 'NL-4022', farm_id: farmId, parity: 3, date_display: '18-08-2025', date: '2025-08-18', Calcium: 1.82, Phosphorus: 1.25, Magnesium: 0.95, NEFA: 0.740, AST: 210, CK: 1250, diag: 'Downer Alert' },
          { cow_id: 'NL-4023', farm_id: farmId, parity: 2, date_display: '12-10-2026', date: '2026-10-12', Calcium: 1.38, Phosphorus: 1.10, Magnesium: 0.68, NEFA: 1.150, AST: 185, CK: 2450, diag: 'Severe Hypocalcemia' },
          { cow_id: 'NL-4024', farm_id: farmId, parity: 1, date_display: '14-10-2026', date: '2026-10-14', Calcium: 2.10, Phosphorus: 1.45, Magnesium: 0.88, NEFA: 0.450, AST: 95, CK: 180, diag: 'Mild Risk' },
          { cow_id: 'NL-4025', farm_id: farmId, parity: 4, date_display: '15-10-2026', date: '2026-10-15', Calcium: 1.45, Phosphorus: 1.18, Magnesium: 0.72, NEFA: 0.620, AST: 340, CK: 4800, diag: 'Recumbent / Severe' },
          { cow_id: 'NL-4026', farm_id: farmId, parity: 2, date_display: '16-10-2026', date: '2026-10-16', Calcium: 1.95, Phosphorus: 1.32, Magnesium: 1.05, NEFA: 0.380, AST: 150, CK: 850, diag: 'Normal Prognosis' },
          { cow_id: 'NL-4027', farm_id: farmId, parity: 3, date_display: '18-10-2026', date: '2026-10-18', Calcium: 1.62, Phosphorus: 1.05, Magnesium: 0.61, NEFA: 0.890, AST: 520, CK: 7200, diag: 'Severe Muscle Damage' },
          { cow_id: 'NL-4028', farm_id: farmId, parity: 3, date_display: '19-10-2026', date: '2026-10-19', Calcium: 2.35, Phosphorus: 1.55, Magnesium: 1.12, NEFA: 0.310, AST: 85, CK: 220, diag: 'Good Prognosis' },
          { cow_id: 'NL-4029', farm_id: farmId, parity: 2, date_display: '20-10-2026', date: '2026-10-20', Calcium: 1.50, Phosphorus: 1.12, Magnesium: 0.77, NEFA: 0.710, AST: 280, CK: 3100, diag: 'Hypocalcemia / Downer' },
          { cow_id: 'NL-4030', farm_id: farmId, parity: 2, date_display: '21-10-2026', date: '2026-10-21', Calcium: 1.70, Phosphorus: 1.28, Magnesium: 0.82, NEFA: 0.580, AST: 190, CK: 1600, diag: 'Moderate Risk' },
          { cow_id: 'NL-4031', farm_id: farmId, parity: 1, date_display: '22-10-2026', date: '2026-10-22', Calcium: 1.28, Phosphorus: 0.98, Magnesium: 0.55, NEFA: 1.250, AST: 780, CK: 9800, diag: 'Critical / Guarded' }
        ];
      }
      return cows;
    }
    if (title.indexOf('Liver') !== -1) {
      var lList = (typeof window.liverData !== 'undefined' && Array.isArray(window.liverData)) ? window.liverData : [];
      var cows = lList.filter(function (d) { return (!farmId || d.farm_id === farmId); });
      if (cows.length === 0) {
        cows = [
          { cow_id: '1916.20', farm_id: farmId, dim: 20, date_display: '26-10-2026', date: '2026-10-26', AST: 173, GGT: 56, ALB: 37.3, TC: 2.12, NEFA: 1.25, TP: 66.6, stat: 'Moderate Hepatic Load' },
          { cow_id: '275.11', farm_id: farmId, dim: 11, date_display: '16-07-2026', date: '2026-07-16', AST: 110, GGT: 28, ALB: 35.1, TC: 3.20, NEFA: 0.45, TP: 72.0, stat: 'Normal Liver Profile' },
          { cow_id: '304.05', farm_id: farmId, dim: 5, date_display: '18-09-2026', date: '2026-09-18', AST: 145, GGT: 42, ALB: 33.5, TC: 1.95, NEFA: 0.88, TP: 64.0, stat: 'Fatty Liver Alert' },
          { cow_id: '412.14', farm_id: farmId, dim: 14, date_display: '22-09-2026', date: '2026-09-22', AST: 88, GGT: 22, ALB: 36.8, TC: 3.80, NEFA: 0.28, TP: 75.2, stat: 'Normal Liver Profile' },
          { cow_id: '501.08', farm_id: farmId, dim: 8, date_display: '05-10-2026', date: '2026-10-05', AST: 215, GGT: 68, ALB: 31.0, TC: 1.80, NEFA: 1.42, TP: 61.5, stat: 'High Hepatic Stress' },
          { cow_id: '618.19', farm_id: farmId, dim: 19, date_display: '14-10-2026', date: '2026-10-14', AST: 125, GGT: 35, ALB: 35.5, TC: 2.90, NEFA: 0.52, TP: 69.8, stat: 'Normal Liver Profile' }
        ];
      }
      return cows;
    }
    return [];
  }

  /**
   * Helper: Generate an array of Chart Card HTML strings for a given slide.
   * Each card is sized to fit a 2-column grid (3 rows x 2 cols = max 6 per page).
   * - DN & LF: Each tested cow is ONE CELL (card) with all metabolic & prognosis gauge bars, matching browser screen Attachment 5.
   * - Transition, NB, Calf: Scatter plots with top Pre/Post mean & Risk-Rate summary, no DIM view button, matching browser color themes.
   */
  function generateSlideChartCards(slide, farmId) {
    var title = slide.slideTitle || '';
    var cards = [];

    // ==========================================
    // 1. Downer Cow (DN): 1 Cow Card per Tested Cow (3 rows x 2 cols)
    // ==========================================
    if (title.indexOf('Downer') !== -1) {
      var cows = getSlideCowRecords(slide, farmId);
      cows.forEach(function (cow) {
        cards.push(renderSingleDownerCowCard(cow, farmId));
      });
      return cards;
    }

    // ==========================================
    // 2. Liver Function (LF): 1 Cow Card per Tested Cow (3 rows x 2 cols)
    // ==========================================
    if (title.indexOf('Liver') !== -1) {
      var cows = getSlideCowRecords(slide, farmId);
      cows.forEach(function (cow) {
        cards.push(renderSingleLiverCowCard(cow, farmId));
      });
      return cards;
    }

    // ==========================================
    // 3. Transition Cow (6 scatter charts)
    // ==========================================
    var scatterConfigs = [];
    if (title.indexOf('Transition') !== -1) {
      scatterConfigs = [
        {
          name: 'NEFA', unit: 'mmol/L', minY: 0, maxY: 1.4,
          preRange: [0, 0.40], postRange: [0, 0.60], preTarget: 0.10, postTarget: 0.40,
          preMean: '0.31 mmol/L', postMean: '0.46 mmol/L', riskRate: '22% (37/167)', exclPrimiRisk: '8% (14/167)',
          desc: 'Close-up limit: <=0.40 mmol/L, Fresh limit: <=0.60 mmol/L. Dotted green is target.',
          points: [
            { dim: -10, v: 0.25 }, { dim: -8, v: 0.15 }, { dim: -6, v: 0.18 }, { dim: -5, v: 0.32 },
            { dim: -4, v: 0.28 }, { dim: -3, v: 0.38 }, { dim: -2, v: 0.52 }, { dim: -1, v: 0.45 },
            { dim: 1, v: 0.35 }, { dim: 2, v: 0.48 }, { dim: 3, v: 0.82 }, { dim: 4, v: 0.56, isPrim: true },
            { dim: 5, v: 0.62 }, { dim: 6, v: 0.29 }, { dim: 7, v: 0.75 }, { dim: 8, v: 0.42, isPrim: true }, { dim: 10, v: 0.35 }
          ]
        },
        {
          name: 'BHBA', unit: 'mmol/L', minY: 0, maxY: 2.5,
          preRange: [0, 0.8], postRange: [0, 1.2], preTarget: 0.6, postTarget: 0.8,
          preMean: '0.58 mmol/L', postMean: '0.88 mmol/L', riskRate: '16% (27/167)', exclPrimiRisk: '6% (10/167)',
          desc: 'Subclinical ketosis threshold: >=1.20 mmol/L in fresh cows.',
          points: [
            { dim: -10, v: 0.42 }, { dim: -8, v: 0.41 }, { dim: -6, v: 0.45 }, { dim: -5, v: 0.62 },
            { dim: -4, v: 0.50 }, { dim: -3, v: 0.58 }, { dim: -2, v: 0.72 }, { dim: -1, v: 0.68 },
            { dim: 1, v: 0.78 }, { dim: 2, v: 0.85 }, { dim: 3, v: 1.45 }, { dim: 4, v: 1.10, isPrim: true },
            { dim: 5, v: 0.92 }, { dim: 6, v: 0.38 }, { dim: 7, v: 1.25 }, { dim: 8, v: 0.65 }, { dim: 10, v: 0.45 }
          ]
        },
        {
          name: 'BUN', unit: 'mmol/L', minY: 1.0, maxY: 9.0,
          preRange: [2.5, 7.5], postRange: [2.5, 7.5], preTarget: 4.8, postTarget: 4.8,
          preMean: '4.85 mmol/L', postMean: '4.72 mmol/L', riskRate: '4% (7/167)', exclPrimiRisk: '2% (3/167)',
          desc: 'Protein-Energy balance index. Target reference: 2.5 - 7.5 mmol/L.',
          points: [
            { dim: -10, v: 4.2 }, { dim: -8, v: 4.8 }, { dim: -6, v: 5.1 }, { dim: -5, v: 5.2 },
            { dim: -4, v: 4.9 }, { dim: -3, v: 4.6 }, { dim: -2, v: 5.5 }, { dim: -1, v: 4.8 },
            { dim: 1, v: 4.3 }, { dim: 2, v: 4.9 }, { dim: 3, v: 4.5 }, { dim: 4, v: 4.1 },
            { dim: 5, v: 5.4 }, { dim: 6, v: 4.1 }, { dim: 7, v: 6.2 }, { dim: 8, v: 5.0 }, { dim: 10, v: 4.9 }
          ]
        },
        {
          name: 'Calcium', unit: 'mmol/L', minY: 1.2, maxY: 3.0,
          preRange: [2.10, 2.80], postRange: [2.00, 2.60], preTarget: 2.35, postTarget: 2.25,
          preMean: '2.28 mmol/L', postMean: '2.15 mmol/L', riskRate: '12% (20/167)', exclPrimiRisk: '5% (8/167)',
          desc: 'Subclinical hypocalcemia alert threshold: <2.00 mmol/L in fresh period.',
          points: [
            { dim: -10, v: 2.35 }, { dim: -8, v: 2.18 }, { dim: -6, v: 2.40 }, { dim: -5, v: 2.04 },
            { dim: -4, v: 2.28 }, { dim: -3, v: 2.31 }, { dim: -2, v: 2.22 }, { dim: -1, v: 2.15 },
            { dim: 1, v: 2.05 }, { dim: 2, v: 1.98 }, { dim: 3, v: 1.95 }, { dim: 4, v: 2.25 },
            { dim: 5, v: 2.12 }, { dim: 6, v: 2.25 }, { dim: 7, v: 2.08 }, { dim: 8, v: 2.15 }, { dim: 10, v: 2.14 }
          ]
        },
        {
          name: 'Phosphate', unit: 'mmol/L', minY: 0.8, maxY: 3.0,
          preRange: [1.40, 2.60], postRange: [1.30, 2.50], preTarget: 1.90, postTarget: 1.80,
          preMean: '1.95 mmol/L', postMean: '1.82 mmol/L', riskRate: '6% (10/167)', exclPrimiRisk: '3% (5/167)',
          desc: 'Inorganic phosphorus reference: 1.30 - 2.50 mmol/L.',
          points: [
            { dim: -10, v: 1.95 }, { dim: -8, v: 2.05 }, { dim: -6, v: 2.12 }, { dim: -5, v: 1.92 },
            { dim: -4, v: 1.85 }, { dim: -3, v: 2.02 }, { dim: -2, v: 1.75 }, { dim: -1, v: 1.68 },
            { dim: 1, v: 1.62 }, { dim: 2, v: 1.75 }, { dim: 3, v: 1.80 }, { dim: 4, v: 2.12 },
            { dim: 5, v: 1.90 }, { dim: 6, v: 2.12 }, { dim: 7, v: 1.82 }, { dim: 8, v: 1.95 }, { dim: 10, v: 2.01 }
          ]
        },
        {
          name: 'Magnesium', unit: 'mmol/L', minY: 0.4, maxY: 1.6,
          preRange: [0.75, 1.25], postRange: [0.75, 1.25], preTarget: 0.95, postTarget: 0.95,
          preMean: '0.98 mmol/L', postMean: '0.96 mmol/L', riskRate: '3% (5/167)', exclPrimiRisk: '1% (2/167)',
          desc: 'Neuromuscular cofactor. Target reference: 0.75 - 1.25 mmol/L.',
          points: [
            { dim: -10, v: 0.98 }, { dim: -8, v: 1.02 }, { dim: -6, v: 0.95 }, { dim: -5, v: 0.98 },
            { dim: -4, v: 1.05 }, { dim: -3, v: 0.92 }, { dim: -2, v: 0.88 }, { dim: -1, v: 0.91 },
            { dim: 1, v: 0.89 }, { dim: 2, v: 0.94 }, { dim: 3, v: 0.91 }, { dim: 4, v: 1.08 },
            { dim: 5, v: 0.95 }, { dim: 6, v: 1.08 }, { dim: 7, v: 1.01 }, { dim: 8, v: 0.98 }, { dim: 10, v: 1.04 }
          ]
        }
      ];
    }
    // 4. Nutri Balance (5 charts)
    else if (title.indexOf('Nutri') !== -1) {
      scatterConfigs = [
        {
          name: 'Total Protein', unit: 'g/L', minY: 50, maxY: 90,
          preRange: [65, 82], postRange: [65, 82], preTarget: 73, postTarget: 73,
          preMean: '73.2 g/L', postMean: '71.5 g/L', riskRate: '8% (2/24)', exclPrimiRisk: '4% (1/24)',
          desc: 'Serum total protein reference: 65 - 82 g/L',
          points: [{ dim: -9, v: 72 }, { dim: -6, v: 74 }, { dim: -3, v: 71 }, { dim: 2, v: 68 }, { dim: 5, v: 70 }, { dim: 8, v: 72 }, { dim: 12, v: 75 }]
        },
        {
          name: 'Albumin', unit: 'g/L', minY: 20, maxY: 45,
          preRange: [28, 38], postRange: [28, 38], preTarget: 33, postTarget: 33,
          preMean: '34.5 g/L', postMean: '32.1 g/L', riskRate: '12% (3/24)', exclPrimiRisk: '4% (1/24)',
          desc: 'Nutritional protein reservoir. Target: >=30 g/L',
          points: [{ dim: -9, v: 34 }, { dim: -6, v: 35.8 }, { dim: -3, v: 33 }, { dim: 2, v: 32 }, { dim: 5, v: 30.5 }, { dim: 8, v: 34.2 }, { dim: 12, v: 31.0 }]
        },
        {
          name: 'Globulin', unit: 'g/L', minY: 25, maxY: 55,
          preRange: [32, 48], postRange: [32, 48], preTarget: 40, postTarget: 40,
          preMean: '37.8 g/L', postMean: '39.4 g/L', riskRate: '4% (1/24)', exclPrimiRisk: '0% (0/24)',
          desc: 'Immune & inflammatory protein fraction',
          points: [{ dim: -9, v: 38 }, { dim: -6, v: 36.4 }, { dim: -3, v: 38 }, { dim: 2, v: 36 }, { dim: 5, v: 39.5 }, { dim: 8, v: 38.5 }, { dim: 12, v: 42.1 }]
        },
        {
          name: 'A/G Ratio', unit: 'ratio', minY: 0.4, maxY: 1.4,
          preRange: [0.65, 1.05], postRange: [0.65, 1.05], preTarget: 0.85, postTarget: 0.85,
          preMean: '0.91', postMean: '0.82', riskRate: '8% (2/24)', exclPrimiRisk: '4% (1/24)',
          desc: 'Albumin to Globulin ratio',
          points: [{ dim: -9, v: 0.89 }, { dim: -6, v: 0.98 }, { dim: -3, v: 0.87 }, { dim: 2, v: 0.89 }, { dim: 5, v: 0.77 }, { dim: 8, v: 0.89 }, { dim: 12, v: 0.74 }]
        },
        {
          name: 'BUN', unit: 'mmol/L', minY: 1.0, maxY: 9.0,
          preRange: [2.8, 6.8], postRange: [2.8, 6.8], preTarget: 4.8, postTarget: 4.8,
          preMean: '4.6 mmol/L', postMean: '5.2 mmol/L', riskRate: '12% (3/24)', exclPrimiRisk: '4% (1/24)',
          desc: 'Rumen degradable protein & liver urea synthesis indicator',
          points: [{ dim: -9, v: 5.1 }, { dim: -6, v: 3.9 }, { dim: -3, v: 4.4 }, { dim: 2, v: 4.8 }, { dim: 5, v: 5.9 }, { dim: 8, v: 4.6 }, { dim: 12, v: 6.2 }]
        }
      ];
    }
    // 5. Calf Nutri (3 charts)
    else {
      scatterConfigs = [
        {
          name: 'Brix% (IgG Ref)', unit: '%', minY: 10, maxY: 35,
          preRange: [22, 35], postRange: [22, 35], preTarget: 25, postTarget: 25,
          preMean: '-', postMean: '24.2%', riskRate: '8% (1/12)', exclPrimiRisk: '0%',
          desc: 'High Quality Colostrum threshold: >=22% Brix (50g/L IgG)',
          points: [{ dim: 1, v: 24.5 }, { dim: 1, v: 26.0 }, { dim: 1, v: 19.8 }, { dim: 2, v: 23.2 }, { dim: 2, v: 27.5 }]
        },
        {
          name: 'Total Protein', unit: 'g/L', minY: 35, maxY: 75,
          preRange: [50, 65], postRange: [50, 65], preTarget: 58, postTarget: 58,
          preMean: '-', postMean: '59.5 g/L', riskRate: '8% (1/12)', exclPrimiRisk: '0%',
          desc: 'Calf Passive Transfer Success: >=55 g/L TP',
          points: [{ dim: 1, v: 58 }, { dim: 1, v: 62 }, { dim: 1, v: 48 }, { dim: 2, v: 56 }, { dim: 2, v: 64 }]
        },
        {
          name: 'Total Solids', unit: 'g/dL', minY: 6, maxY: 16,
          preRange: [8.5, 12.5], postRange: [8.5, 12.5], preTarget: 10.5, postTarget: 10.5,
          preMean: '-', postMean: '10.8 g/dL', riskRate: '8% (1/12)', exclPrimiRisk: '0%',
          desc: 'Serum Total Solids estimation',
          points: [{ dim: 1, v: 10.2 }, { dim: 1, v: 11.5 }, { dim: 1, v: 8.1 }, { dim: 2, v: 9.8 }, { dim: 2, v: 11.0 }]
        }
      ];
    }

    // Render Scatter Cards
    var w = 380, h = 130;
    var mLeft = 36, mRight = 16, mTop = 16, mBottom = 18;
    var plotW = w - mLeft - mRight;
    var plotH = h - mTop - mBottom;
    var minDim = -20, maxDim = 10;

    var scaleX = function (dim) {
      return mLeft + ((dim - minDim) / (maxDim - minDim)) * plotW;
    };

    scatterConfigs.forEach(function (cfg) {
      var scaleY = function (val) {
        var clamped = Math.max(cfg.minY, Math.min(cfg.maxY, val));
        return mTop + plotH - ((clamped - cfg.minY) / (cfg.maxY - cfg.minY)) * plotH;
      };

      var svg = `<svg width="100%" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:4px;display:block;">`;

      // Horizontal grid lines
      var yStep = (cfg.maxY - cfg.minY) / 3;
      for (var i = 0; i <= 3; i++) {
        var yVal = cfg.minY + yStep * i;
        var sy = scaleY(yVal);
        svg += `<line x1="${mLeft}" y1="${sy}" x2="${mLeft + plotW}" y2="${sy}" stroke="#f1f5f9" stroke-width="1"/>`;
        svg += `<text x="${mLeft - 4}" y="${sy + 3}" text-anchor="end" font-size="7.5" fill="#64748b" font-family="sans-serif">${yVal.toFixed(1)}</text>`;
      }

      // DIM Axis lines
      var dims = [-20, -15, -10, -5, 0, 5, 10];
      dims.forEach(function (d) {
        var sx = scaleX(d);
        svg += `<line x1="${sx}" y1="${mTop}" x2="${sx}" y2="${mTop + plotH}" stroke="${d === 0 ? '#0f172a' : '#f8fafc'}" stroke-width="${d === 0 ? '1.5' : '1'}"/>`;
        svg += `<text x="${sx}" y="${mTop + plotH + 11}" text-anchor="middle" font-size="7.5" fill="#64748b" font-family="sans-serif">${d === 0 ? '0d' : d}</text>`;
      });

      // Target/Normal Shaded Bands & Theme Colors
      var x0 = scaleX(0);
      var thm = BoviData.getItemTheme(cfg.name);

      // Pre-calving (Close-up) Band & Target Line
      var preX1 = scaleX(minDim), preX2 = x0;
      var preYTop = scaleY(cfg.preRange[1]), preYBottom = scaleY(cfg.preRange[0]);
      svg += `<rect x="${preX1}" y="${preYTop}" width="${preX2 - preX1}" height="${Math.max(2, preYBottom - preYTop)}" fill="${thm.band}" stroke="${thm.color}" stroke-opacity="0.3" stroke-width="0.5"/>`;
      var preTgtY = scaleY(cfg.preTarget);
      svg += `<line x1="${preX1}" y1="${preTgtY}" x2="${preX2}" y2="${preTgtY}" stroke="${thm.dark}" stroke-width="1.2" stroke-dasharray="3,2"/>`;

      // Post-calving (Fresh) Band & Target Line
      var postX1 = x0, postX2 = scaleX(maxDim);
      var postYTop = scaleY(cfg.postRange[1]), postYBottom = scaleY(cfg.postRange[0]);
      svg += `<rect x="${postX1}" y="${postYTop}" width="${postX2 - postX1}" height="${Math.max(2, postYBottom - postYTop)}" fill="${thm.band}" stroke="${thm.color}" stroke-opacity="0.3" stroke-width="0.5"/>`;
      var postTgtY = scaleY(cfg.postTarget);
      svg += `<line x1="${postX1}" y1="${postTgtY}" x2="${postX2}" y2="${postTgtY}" stroke="${thm.dark}" stroke-width="1.2" stroke-dasharray="3,2"/>`;

      // 0d divider
      svg += `<line x1="${x0}" y1="${mTop}" x2="${x0}" y2="${mTop + plotH}" stroke="#0f172a" stroke-width="1.2"/>`;

      // Scatter Points (Using browser-matched theme color & Close-up / Fresh differentiation)
      cfg.points.forEach(function (p) {
        var cx = scaleX(p.dim);
        var cy = scaleY(p.v);
        var isCloseUp = (p.dim <= 0);
        var ptFill = isCloseUp ? thm.color : 'none';
        var ptStroke = isCloseUp ? thm.dark : thm.color;
        var ptStrokeW = isCloseUp ? '0.9' : '1.3';
        var ptFillOp = isCloseUp ? '0.85' : '1';

        svg += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${ptFill}" fill-opacity="${ptFillOp}" stroke="${ptStroke}" stroke-width="${ptStrokeW}"/>`;
        if (p.isPrim) {
          svg += `<circle cx="${cx}" cy="${cy}" r="1.2" fill="#000000"/>`;
        }
      });

      svg += `</svg>`;

      // Header summary line: Pre/Post Mean, Risk-Rate with browser-matched color indicator
      cards.push(`
        <div class="unified-chart-card">
          <div class="unified-chart-card-title">
            <span style="font-size:12.5px;font-weight:700;color:#0f172a;display:inline-flex;align-items:center;">
              <span style="width:8px;height:8px;border-radius:2px;background:${thm.color};display:inline-block;margin-right:6px;"></span>
              ${cfg.name} <span style="font-size:10px;font-weight:normal;color:#64748b;margin-left:3px;">(${cfg.unit})</span>
            </span>
            <div style="display:flex;align-items:center;gap:8px;font-size:9.5px;">
              <span style="color:#475569;">Pre: <strong>${cfg.preMean}</strong></span>
              <span style="color:#475569;">Post: <strong>${cfg.postMean}</strong></span>
              <span style="color:#dc2626;font-weight:700;">Risk: ${cfg.riskRate}</span>
            </div>
          </div>
          ${svg}
          <div class="unified-chart-card-caption">
            <span>${cfg.desc}</span>
          </div>
        </div>
      `);
    });

    return cards;
  }

  /**
   * Helper: Generate Detailed Data Table for a given slide
   */
  function generateSlideDataTable(slide, farmId) {
    var title = slide.slideTitle || '';
    var thead = '';
    var tbody = '';

    if (title.indexOf('Transition') !== -1) {
      var rows = [
        { date: '2026-10-18 09:30', dim: '-8', cow: 'NL-4081', bhba: '0.41', nefa: '0.32', bun: '4.8', ca: '2.18', p: '2.05', mg: '1.02', stat: 'Normal' },
        { date: '2026-10-18 09:35', dim: '-5', cow: 'NL-4082', bhba: '0.62', nefa: '0.58', bun: '5.2', ca: '2.04', p: '1.92', mg: '0.98', stat: 'Attention' },
        { date: '2026-10-18 09:42', dim: '-2', cow: 'NL-4079', bhba: '0.72', nefa: '0.52', bun: '5.5', ca: '2.22', p: '1.75', mg: '0.88', stat: 'Attention' },
        { date: '2026-10-18 09:48', dim: '+2', cow: 'NL-4088', bhba: '0.85', nefa: '0.48', bun: '4.9', ca: '1.98', p: '1.75', mg: '0.94', stat: 'Hypocalcemia' },
        { date: '2026-10-18 09:55', dim: '+3', cow: 'NL-4083', bhba: '1.45', nefa: '0.82', bun: '4.5', ca: '1.95', p: '1.80', mg: '0.91', stat: 'High Risk' },
        { date: '2026-10-18 10:02', dim: '+5', cow: 'NL-4090', bhba: '0.92', nefa: '0.62', bun: '5.4', ca: '2.12', p: '1.90', mg: '0.95', stat: 'Attention' },
        { date: '2026-10-18 10:10', dim: '+6', cow: 'NL-4084', bhba: '0.38', nefa: '0.29', bun: '4.1', ca: '2.25', p: '2.12', mg: '1.08', stat: 'Normal' },
        { date: '2026-10-18 10:18', dim: '+7', cow: 'NL-4092', bhba: '1.25', nefa: '0.75', bun: '6.2', ca: '2.08', p: '1.82', mg: '1.01', stat: 'High Risk' },
        { date: '2026-10-18 10:25', dim: '+10', cow: 'NL-4085', bhba: '0.45', nefa: '0.35', bun: '4.9', ca: '2.14', p: '2.01', mg: '1.04', stat: 'Normal' }
      ];
      thead = `
        <tr>
          <th>Date & Time</th><th>DIM</th><th>Cow ID</th>
          <th>BHBA (mmol/L)</th><th>NEFA (mmol/L)</th><th>BUN (mmol/L)</th><th>Ca (mmol/L)</th><th>P (mmol/L)</th><th>Mg (mmol/L)</th><th>Status</th>
        </tr>
      `;
      tbody = rows.map(function (r) {
        var statColor = r.stat === 'Normal' ? '#047857' : r.stat === 'Attention' ? '#b45309' : '#b91c1c';
        var statBg = r.stat === 'Normal' ? '#ecfdf5' : r.stat === 'Attention' ? '#fef3c7' : '#fee2e2';
        return `
          <tr>
            <td style="font-family:monospace;font-weight:600;">${r.date}</td>
            <td style="font-weight:700;">${r.dim}</td>
            <td style="font-weight:700;color:#0284c7;">${r.cow}</td>
            <td style="font-weight:600;color:${parseFloat(r.bhba)>=1.2?'#dc2626':'inherit'};">${r.bhba}</td>
            <td style="font-weight:600;color:${parseFloat(r.nefa)>=0.6?'#dc2626':parseFloat(r.nefa)>=0.4?'#d97706':'inherit'};">${r.nefa}</td>
            <td>${r.bun}</td>
            <td style="color:${parseFloat(r.ca)<2.0?'#dc2626':'inherit'};font-weight:${parseFloat(r.ca)<2.0?'700':'normal'};">${r.ca}</td>
            <td>${r.p}</td>
            <td>${r.mg}</td>
            <td><span style="font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:4px;background:${statBg};color:${statColor};">${r.stat}</span></td>
          </tr>
        `;
      }).join('');
    } else if (title.indexOf('Nutri') !== -1) {
      var nbRows = [
        { date: '2026-10-18', cow: 'NL-2914', dim: 'Fresh (+8d)', tp: '72.0', alb: '34.2', glob: '38.5', ag: '0.89', bun: '4.6', stat: 'Balanced' },
        { date: '2026-10-18', cow: 'NL-2915', dim: 'Fresh (+12d)', tp: '73.1', alb: '31.0', glob: '42.1', ag: '0.74', bun: '6.2', stat: 'Energy Deficit' },
        { date: '2026-10-18', cow: 'NL-2916', dim: 'Close-up (-6d)', tp: '72.2', alb: '35.8', glob: '36.4', ag: '0.98', bun: '3.9', stat: 'Balanced' },
        { date: '2026-10-18', cow: 'NL-2917', dim: 'Close-up (-9d)', tp: '72.5', alb: '33.5', glob: '39.0', ag: '0.86', bun: '5.1', stat: 'Balanced' }
      ];
      thead = `<tr><th>Date</th><th>Cow ID</th><th>Stage/DIM</th><th>TP (g/L)</th><th>Albumin (g/L)</th><th>Globulin (g/L)</th><th>A/G Ratio</th><th>BUN (mmol/L)</th><th>Metabolic Assessment</th></tr>`;
      tbody = nbRows.map(function (r) {
        return `
          <tr>
            <td style="font-family:monospace;font-weight:600;">${r.date}</td>
            <td style="font-weight:700;color:#0284c7;">${r.cow}</td>
            <td>${r.dim}</td>
            <td>${r.tp}</td>
            <td style="font-weight:600;">${r.alb}</td>
            <td>${r.glob}</td>
            <td>${r.ag}</td>
            <td>${r.bun}</td>
            <td><span style="font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:4px;background:${r.stat==='Balanced'?'#ecfdf5':'#fee2e2'};color:${r.stat==='Balanced'?'#047857':'#b91c1c'};">${r.stat}</span></td>
          </tr>
        `;
      }).join('');
    } else if (title.indexOf('Downer') !== -1) {
      // Synchronized with Chart Cards (getSlideCowRecords)
      var dwRows = getSlideCowRecords(slide, farmId);
      thead = `<tr><th>Date</th><th>Cow ID</th><th>Parity</th><th>Calcium (mmol/L)</th><th>Phosphorus (mmol/L)</th><th>Magnesium (mmol/L)</th><th>NEFA (mmol/L)</th><th>AST (U/L)</th><th>CK (U/L)</th><th>Clinical Assessment</th></tr>`;
      tbody = dwRows.map(function (r) {
        var caNum = parseFloat(r.Calcium);
        var isCaLow = !isNaN(caNum) && caNum < 2.0;
        var ckNum = parseFloat(r.CK);
        var isCkHigh = !isNaN(ckNum) && ckNum > 1000;
        var astNum = parseFloat(r.AST);
        var isAstHigh = !isNaN(astNum) && astNum > 160;
        var diag = r.diag || (isCaLow && isCkHigh ? 'Severe Hypocalcemia / Trauma' : (isCaLow ? 'Hypocalcemia Risk' : (isCkHigh ? 'Recumbent Muscle Strain' : 'Observation Required')));
        var statBg = isCaLow || isCkHigh ? '#fee2e2' : '#fef3c7';
        var statColor = isCaLow || isCkHigh ? '#b91c1c' : '#b45309';

        return `
          <tr>
            <td style="font-family:monospace;font-weight:600;">${r.date_display || r.date}</td>
            <td style="font-weight:800;color:#0284c7;">${r.cow_id}</td>
            <td>${r.parity !== null && r.parity !== undefined ? r.parity : '-'}</td>
            <td style="font-weight:${isCaLow?'800':'600'};color:${isCaLow?'#dc2626':'inherit'};">${Number(r.Calcium).toFixed(3)}</td>
            <td style="font-weight:600;">${Number(r.Phosphorus).toFixed(2)}</td>
            <td style="font-weight:600;">${Number(r.Magnesium).toFixed(2)}</td>
            <td style="font-weight:600;color:${parseFloat(r.NEFA)>=0.6?'#dc2626':'inherit'};">${Number(r.NEFA).toFixed(3)}</td>
            <td style="font-weight:600;color:${isAstHigh?'#dc2626':'inherit'};">${Math.round(r.AST)}</td>
            <td style="font-weight:700;color:${isCkHigh?'#dc2626':'inherit'};">${Math.round(r.CK)}</td>
            <td><span style="font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:4px;background:${statBg};color:${statColor};">${diag}</span></td>
          </tr>
        `;
      }).join('');
    } else if (title.indexOf('Liver') !== -1) {
      // Synchronized with Chart Cards (getSlideCowRecords)
      var lfRows = getSlideCowRecords(slide, farmId);
      thead = `<tr><th>Date</th><th>Cow ID</th><th>Stage/DIM</th><th>AST (U/L)</th><th>GGT (U/L)</th><th>Total Cholesterol (mmol/L)</th><th>NEFA (mmol/L)</th><th>Albumin (g/L)</th><th>Total Protein (g/L)</th><th>Assessment</th></tr>`;
      tbody = lfRows.map(function (r) {
        var isAstHigh = parseFloat(r.AST) > 83;
        var isGgtHigh = parseFloat(r.GGT) > 37;
        var stat = r.stat || (isAstHigh && isGgtHigh ? 'Hepatic Stress' : 'Normal Profile');
        var statBg = isAstHigh || isGgtHigh ? '#fee2e2' : '#ecfdf5';
        var statColor = isAstHigh || isGgtHigh ? '#b91c1c' : '#047857';
        var dimStr = (r.dim !== null && r.dim !== undefined) ? `+${r.dim}d` : '-';

        return `
          <tr>
            <td style="font-family:monospace;font-weight:600;">${r.date_display || r.date}</td>
            <td style="font-weight:800;color:#0284c7;">${r.cow_id}</td>
            <td>${dimStr}</td>
            <td style="font-weight:600;color:${isAstHigh?'#dc2626':'inherit'};">${Math.round(r.AST)}</td>
            <td style="font-weight:600;color:${isGgtHigh?'#dc2626':'inherit'};">${Math.round(r.GGT)}</td>
            <td style="font-weight:600;">${Number(r.TC).toFixed(2)}</td>
            <td style="font-weight:600;color:${parseFloat(r.NEFA)>=0.4?'#dc2626':'inherit'};">${Number(r.NEFA).toFixed(3)}</td>
            <td style="font-weight:600;">${Number(r.ALB).toFixed(1)}</td>
            <td style="font-weight:600;">${Number(r.TP).toFixed(1)}</td>
            <td><span style="font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:4px;background:${statBg};color:${statColor};">${stat}</span></td>
          </tr>
        `;
      }).join('');
    } else {
      thead = `<tr><th>Date</th><th>Sample ID</th><th>Cow ID</th><th>Target Parameter</th><th>Measured Value</th><th>Reference Status</th></tr>`;
      tbody = `
        <tr><td style="font-family:monospace;">2026-10-18</td><td>S-901</td><td style="font-weight:700;color:#0284c7;">NL-104</td><td>Biomarkers</td><td>In Target Range</td><td><span style="font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:4px;background:#ecfdf5;color:#047857;">Normal</span></td></tr>
      `;
    }

    return `
      <div class="unified-table-wrap">
        <table class="unified-data-table">
          <thead>${thead}</thead>
          <tbody>${tbody}</tbody>
        </table>
      </div>
    `;
  }

  /**
   * Unified Basket Report Preview Modal
   * Bundles all basket slides for the given farm with dynamic 3x2 page-flow:
   * - Cover Page: 3-column header + Meta row + Notes + Title + 2 rows x 2 cols (max 4 charts).
   * - Page 2: Compact header + Title + 3 rows x 2 cols (max 6 charts).
   * - Page 3: Compact header + Title + Remaining chart(s) + Direct Detailed Data Table.
   */
  window.openBasketReportModal = function (farmId) {
    var items = window.getBasketItems();
    var farmSlides = items.filter(function (it) { return it.farmId === farmId; });
    if (farmSlides.length === 0) {
      window.showBasketToast('No slides in basket for ' + farmId, 'error');
      return;
    }

    var farmName = farmSlides[0].farmName || (farmId === 'Farm_01' ? 'Klevet Dairy Farm' : farmId === 'Farm_02' ? 'Oosterhof Dairy Farm' : farmId);
    var farmAddress = farmId === 'Farm_01' 
      ? 'Kerkstraat 12, 5476 AA Vorstenbosch, Netherlands' 
      : farmId === 'Farm_02' 
      ? 'Dorpsweg 45, 9301 KH Roden, Netherlands' 
      : 'Regional Dairy Cooperative Area, Site #' + farmId.replace('Farm_', '');
    var vetName = 'Dr. Mark van Kleef (Klevet Koeienpraktijk)';
    var vetAddress = 'Derpt 14, 5476VW Vorstenbosch, Netherlands';
    var vetLogoUrl = 'logo/logo_klevet.jpeg';
    var issuedDate = '12 November 2026';

    // Ensure modal container exists
    var modal = document.getElementById('unifiedBasketReportModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'unifiedBasketReportModal';
      document.body.appendChild(modal);
    }

    // Dynamic Multi-Page Sheets Construction per Slide
    var sheetsHtml = '';
    farmSlides.forEach(function (slide, slideIdx) {
      var slideNum = slideIdx + 1;
      var title = slide.slideTitle || 'Clinical Slide';
      var cond = slide.condition || 'Default Period';

      var cards = generateSlideChartCards(slide, farmId);
      var totalCards = cards.length;
      var dataTableHtml = generateSlideDataTable(slide, farmId);

      // Dynamic Multi-Page Slicing per Slide:
      // - Page 1 (Cover): Farmer/Vet/BoviLab Header + Notes + Slide Title + max 4 charts (2x2)
      // - Page 2+: Up to 6 charts (3x2) per page
      // - Final Page: Remaining charts + Data Table (if remaining cards <= 2), OR Dedicated Data Table Page (if remaining cards > 2)
      var pages = [];
      if (totalCards <= 2) {
        pages.push({ pageNum: 1, isCover: true, cards: cards, hasTable: true });
      } else if (totalCards <= 6) {
        pages.push({ pageNum: 1, isCover: true, cards: cards, hasTable: false });
        pages.push({ pageNum: 2, isCover: false, cards: [], hasTable: true });
      } else {
        // Cover gets first 6 cards (2x3)
        pages.push({ pageNum: 1, isCover: true, cards: cards.slice(0, 6), hasTable: false });
        var remainingCards = cards.slice(6);
        var curPage = 2;
        while (remainingCards.length > 0) {
          if (remainingCards.length <= 6) {
            var fitsTable = (remainingCards.length <= 2);
            pages.push({ pageNum: curPage, isCover: false, cards: remainingCards, hasTable: fitsTable });
            curPage++;
            if (!fitsTable) {
              pages.push({ pageNum: curPage, isCover: false, cards: [], hasTable: true });
            }
            break;
          } else {
            pages.push({ pageNum: curPage, isCover: false, cards: remainingCards.slice(0, 6), hasTable: false });
            remainingCards = remainingCards.slice(6);
            curPage++;
          }
        }
      }

      // ==========================================
      // PAGE 1: COVER SHEET HEADER
      // ==========================================
      var coverHeaderHtml = `
        <!-- 3-Column Header: 1. Farmer, 2. Vet & Logo, 3. BoviLab/BoviData -->
        <div class="unified-report-header-grid">
          <div class="unified-header-col-farmer">
            <div class="unified-header-section-title">Client Farmer Information</div>
            <div class="unified-header-main-name">${farmName}</div>
            <div class="unified-header-subtext">
              ${farmAddress}<br/>
              <span style="font-weight:600;color:#0284c7;">Farm Code: ${farmId}</span>
            </div>
          </div>

          <div class="unified-header-col-vet">
            <div class="unified-header-section-title">Attending Veterinary Clinic</div>
            <div class="unified-header-main-name">${vetName}</div>
            <div class="unified-header-subtext">
              ${vetAddress}<br/>
              Tel: +31 (0)413 229 200 &nbsp;|&nbsp; info@klevet.nl
            </div>
            <img src="${vetLogoUrl}" alt="Klevet Koeienpraktijk" class="unified-vet-logo-img" />
          </div>

          <div class="unified-header-col-system">
            <div class="unified-system-logo">BoviLab</div>
            <div class="unified-system-tagline">On-Farm Blood Testing System</div>
            <div class="unified-system-subportal">BoviData Analytics Portal</div>
            <div style="font-size:10px;color:#64748b;margin-top:4px;">Unified Herd Report</div>
          </div>
        </div>

        <!-- Metadata Sub-Bar -->
        <div class="unified-report-meta-row">
          <div>Report Issue Date: <strong>${issuedDate}</strong></div>
          <div>Total Bundled Slides: <strong>${farmSlides.length} Slide(s)</strong></div>
          <div>Attending Veterinarian: <strong>Dr. Mark van Kleef</strong></div>
          <div>Report Status: <span style="font-weight:800;color:#15803d;background:#dcfce7;padding:2px 7px;border-radius:4px;">✓ Validated</span></div>
        </div>

        <!-- Dynamic Recommendations Preview -->
        <div class="unified-report-comment-preview" id="unifiedCommentPreview">
          <strong>Clinical Recommendations & Action Notes:</strong><br/>
          <span id="unifiedCommentText">${farmSlides[0].notes || 'Close-up dry cow ration appears stable. Recommend re-testing fresh cow group (+2 to +14d) in 2 weeks to verify post-calving ketone normalization.'}</span>
        </div>
      `;

      var slideTitleBar = `
        <div style="display:flex;justify-content:space-between;align-items:center;background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #0284c7;border-radius:4px;padding:8px 12px;margin-bottom:14px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:11px;font-weight:800;background:#0284c7;color:#ffffff;padding:2px 6px;border-radius:3px;">Slide ${slideNum}</span>
            <span style="font-size:14px;font-weight:800;color:#0f172a;">${title}</span>
          </div>
          <span style="font-size:11.5px;font-weight:600;color:#475569;background:#ffffff;padding:3px 8px;border:1px solid #cbd5e1;border-radius:4px;">Filter: ${cond}</span>
        </div>
      `;

      pages.forEach(function (pg) {
        var pageHeaderHtml = '';
        if (pg.isCover) {
          pageHeaderHtml = coverHeaderHtml;
        } else {
          pageHeaderHtml = `
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #cbd5e1;padding-bottom:10px;margin-bottom:16px;">
              <div>
                <span style="font-size:13px;font-weight:800;color:#0f172a;">${farmName}</span>
                <span style="font-size:11px;color:#64748b;margin-left:8px;">Farm Code: ${farmId}</span>
              </div>
              <div style="display:flex;align-items:center;gap:12px;">
                <span style="font-size:11px;color:#475569;">Dr. Mark van Kleef · ${issuedDate}</span>
                <span style="font-size:11px;font-weight:700;color:#0284c7;background:#e0f2fe;padding:2px 8px;border-radius:12px;">Slide ${slideNum} (Page ${pg.pageNum})</span>
              </div>
            </div>
          `;
        }

        var gridHtml = '';
        if (pg.cards.length > 0) {
          gridHtml = `
            <div class="unified-charts-grid">
              ${pg.cards.join('')}
            </div>
          `;
        }

        var tableHtml = pg.hasTable ? dataTableHtml : '';
        var isLastPageOfSlide = (pg.pageNum === pages.length);
        var slideComment = slide.comment || slide.notes || '';
        var slideCommentHtml = '';
        if (isLastPageOfSlide) {
          slideCommentHtml = `
            <div class="unified-report-slide-comment-box" style="margin-top: 18px; padding: 12px 16px; background: #f8fafc; border: 1.5px solid #cbd5e1; border-left: 4px solid #0284c7; border-radius: 6px;">
              <div style="font-weight: 800; color: #0f172a; font-size: 12px; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
                <svg width="13" height="13" style="width:13px !important;height:13px !important;flex-shrink:0;" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                <span>Condition Notes & Clinical Recommendations (${title} · ${cond})</span>
              </div>
              <div style="font-size: 11.5px; color: #334155; line-height: 1.5; white-space: pre-wrap;">${slideComment || '(No specific condition notes recorded)'}</div>
            </div>
          `;
        }

        sheetsHtml += `
          <div class="unified-slide-sheet" id="unifiedSlideSheet_${slideIdx}_p${pg.pageNum}">
            ${pageHeaderHtml}
            ${slideTitleBar}
            ${gridHtml}
            ${tableHtml}
            ${slideCommentHtml}
          </div>
        `;
      });
    });

    // Populate Modal HTML
    modal.innerHTML = `
      <!-- Top Action Bar -->
      <div class="unified-report-topbar">
        <div class="unified-report-comment-input-area">
          <label for="unifiedReportCommentInput">Clinical Recommendations / Report Notes (Editable):</label>
          <textarea id="unifiedReportCommentInput" class="unified-report-textarea" placeholder="Enter clinical notes, feeding advice, or follow-up treatment plans for ${farmName}...">${farmSlides[0].notes || 'Close-up dry cow ration appears stable. Recommend re-testing fresh cow group (+2 to +14d) in 2 weeks to verify post-calving ketone normalization.'}</textarea>
        </div>
        <div class="unified-report-topbar-actions">
          <button type="button" class="btn-unified-pdf-download" onclick="window.confirmUnifiedReportExport('${farmId}')" title="Export and Print Unified Report">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg>
            <span>Export Report</span>
          </button>
          <button type="button" class="btn-unified-modal-close" onclick="window.closeBasketReportModal()" title="Close Preview">
            ✕ Close
          </button>
        </div>
      </div>

      <!-- Multi-Slide Unified Document Sheet Container -->
      <div class="unified-report-sheets-container">
        ${sheetsHtml}
      </div>
    `;

    // Hook up dynamic comment preview
    var commentInput = document.getElementById('unifiedReportCommentInput');
    var commentText = document.getElementById('unifiedCommentText');
    if (commentInput && commentText) {
      commentInput.addEventListener('input', function () {
        commentText.textContent = this.value || '(No recommendations specified)';
      });
    }

    // Show modal
    modal.classList.add('open');
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
  };

  window.closeBasketReportModal = function () {
    var modal = document.getElementById('unifiedBasketReportModal');
    if (modal) {
      modal.classList.remove('open');
      modal.style.display = 'none';
    }
    document.body.style.overflow = '';
  };

  window.confirmUnifiedReportExport = function (farmId) {
    var items = window.getBasketItems();
    var farmSlides = items.filter(function (it) { return it.farmId === farmId; });
    var commentInput = document.getElementById('unifiedReportCommentInput');
    var notes = commentInput ? commentInput.value : '';

    var slideTitles = [];
    farmSlides.forEach(function (s) {
      if (slideTitles.indexOf(s.slideTitle) === -1) slideTitles.push(s.slideTitle);
    });
    var unifiedSlideLabel = slideTitles.join(' & ');
    var nowIsoDate = '2026-11-12';
    var farmDisplayName = farmSlides.length > 0 ? (farmSlides[0].farmName || farmId) : farmId;

    var newReportRecord = {
      id: 'REP-' + Date.now().toString().slice(-4),
      farm_id: farmId,
      farm_name: farmDisplayName,
      date: nowIsoDate,
      period_label: nowIsoDate,
      slide: 'Unified (' + unifiedSlideLabel + ')',
      type: 'basket',
      cows: 25 + Math.floor(Math.random() * 15),
      slides: slideTitles,
      items: farmSlides,
      notes: notes,
      file_name: 'Report_' + farmId + '_Unified_' + Date.now().toString().slice(-6) + '.pdf',
      author: 'Dr. Mark van Kleef',
      created_at: new Date().toISOString()
    };

    // Save to Saved Reports Store
    try {
      var rawReports = localStorage.getItem('bovidata_saved_reports_v1');
      var allReports = rawReports ? JSON.parse(rawReports) : [];
      allReports.unshift(newReportRecord);
      localStorage.setItem('bovidata_saved_reports_v1', JSON.stringify(allReports));
    } catch (e) {}

    // Clear checked out items from basket
    var remainingItems = items.filter(function (it) { return it.farmId !== farmId; });
    window.saveBasketItems(remainingItems);

    // Notify parent window (Portal Menu) if running in iframe
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ action: 'reportExported', report: newReportRecord }, '*');
      }
    } catch (e) {}

    window.showBasketToast('Report registered to Calendar & Farm Profile! Opening Print / PDF...');
    setTimeout(function () {
      window.print();
    }, 400);
  };

  /**
   * Single Condition / Slide Report Preview Modal with Comments Editor
   * Allows previewing the report for a specific filter condition and appending condition-specific comments.
   * Comments are displayed at the end of this preview report and stored in basket items.
   */
  window.previewBasketSlide = function (slideId) {
    var items = window.getBasketItems();
    var slide = items.find(function (it) { return it.id === slideId; });
    if (!slide) {
      window.showBasketToast('Slide not found in Basket', 'error');
      return;
    }

    var drawer = document.getElementById('basketFlyoutDrawer');
    if (drawer) drawer.style.display = 'none';

    var farmId = slide.farmId || 'Farm_01';
    var farmName = slide.farmName || (farmId === 'Farm_01' ? 'Klevet Dairy Farm' : farmId === 'Farm_02' ? 'Oosterhof Dairy Farm' : farmId);
    var farmAddress = farmId === 'Farm_01' 
      ? 'Kerkstraat 12, 5476 AA Vorstenbosch, Netherlands' 
      : farmId === 'Farm_02' 
      ? 'Dorpsweg 45, 9301 KH Roden, Netherlands' 
      : 'Regional Dairy Cooperative Area, Site #' + farmId.replace('Farm_', '');
    var vetName = 'Dr. Mark van Kleef (Klevet Koeienpraktijk)';
    var vetAddress = 'Derpt 14, 5476VW Vorstenbosch, Netherlands';
    var vetLogoUrl = 'logo/logo_klevet.jpeg';
    var issuedDate = '12 November 2026';

    var modal = document.getElementById('singleSlideBasketReportModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'singleSlideBasketReportModal';
      modal.className = 'unified-basket-report-modal';
      document.body.appendChild(modal);
    }

    var title = slide.slideTitle || 'Clinical Slide';
    var cond = slide.condition || 'Default Period';
    var cards = generateSlideChartCards(slide, farmId);
    var totalCards = cards.length;
    var dataTableHtml = generateSlideDataTable(slide, farmId);
    var currentComment = slide.comment || slide.notes || '';

    // Page Slicing (Same robust logic as full unified report)
    var pages = [];
    if (totalCards <= 2) {
      pages.push({ pageNum: 1, isCover: true, cards: cards, hasTable: true });
    } else if (totalCards <= 6) {
      pages.push({ pageNum: 1, isCover: true, cards: cards, hasTable: false });
      pages.push({ pageNum: 2, isCover: false, cards: [], hasTable: true });
    } else {
      pages.push({ pageNum: 1, isCover: true, cards: cards.slice(0, 6), hasTable: false });
      var remainingCards = cards.slice(6);
      var curPage = 2;
      while (remainingCards.length > 0) {
        if (remainingCards.length <= 6) {
          var fitsTable = (remainingCards.length <= 2);
          pages.push({ pageNum: curPage, isCover: false, cards: remainingCards, hasTable: fitsTable });
          curPage++;
          if (!fitsTable) {
            pages.push({ pageNum: curPage, isCover: false, cards: [], hasTable: true });
          }
          break;
        } else {
          pages.push({ pageNum: curPage, isCover: false, cards: remainingCards.slice(0, 6), hasTable: false });
          remainingCards = remainingCards.slice(6);
          curPage++;
        }
      }
    }

    var coverHeaderHtml = `
      <div class="unified-report-header-grid">
        <div class="unified-header-col-farmer">
          <div class="unified-header-section-title">Client Farmer Information</div>
          <div class="unified-header-main-name">${farmName}</div>
          <div class="unified-header-subtext">
            ${farmAddress}<br/>
            <span style="font-weight:600;color:#0284c7;">Farm Code: ${farmId}</span>
          </div>
        </div>

        <div class="unified-header-col-vet">
          <div class="unified-header-section-title">Attending Veterinary Clinic</div>
          <div class="unified-header-main-name">${vetName}</div>
          <div class="unified-header-subtext">
            ${vetAddress}<br/>
            Tel: +31 (0)413 229 200 &nbsp;|&nbsp; info@klevet.nl
          </div>
          <img src="${vetLogoUrl}" alt="Klevet Koeienpraktijk" class="unified-vet-logo-img" />
        </div>

        <div class="unified-header-col-system">
          <div class="unified-system-logo">BoviLab</div>
          <div class="unified-system-tagline">On-Farm Blood Testing System</div>
          <div class="unified-system-subportal">BoviData Analytics Portal</div>
          <div style="font-size:10px;color:#64748b;margin-top:4px;">Single Condition Report</div>
        </div>
      </div>

      <div class="unified-report-meta-row">
        <div>Report Issue Date: <strong>${issuedDate}</strong></div>
        <div>Target Slide: <strong>${title}</strong></div>
        <div>Attending Veterinarian: <strong>Dr. Mark van Kleef</strong></div>
        <div>Report Status: <span style="font-weight:800;color:#15803d;background:#dcfce7;padding:2px 7px;border-radius:4px;">✓ Validated</span></div>
      </div>
    `;

    var slideTitleBar = `
      <div style="display:flex;justify-content:space-between;align-items:center;background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #0284c7;border-radius:4px;padding:8px 12px;margin-bottom:14px;">
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="font-size:11px;font-weight:800;background:#0284c7;color:#ffffff;padding:2px 6px;border-radius:3px;">Condition Preview</span>
          <span style="font-size:14px;font-weight:800;color:#0f172a;">${title}</span>
        </div>
        <span style="font-size:11.5px;font-weight:600;color:#475569;background:#ffffff;padding:3px 8px;border:1px solid #cbd5e1;border-radius:4px;">Filter: ${cond}</span>
      </div>
    `;

    var commentFooterHtml = `
      <div class="unified-report-slide-comment-box" id="singleSlideCommentPreviewBox" style="margin-top: 20px; padding: 14px 18px; background: #f8fafc; border: 1.5px solid #cbd5e1; border-left: 4px solid #0284c7; border-radius: 6px;">
        <div style="font-weight: 800; color: #0f172a; font-size: 13px; margin-bottom: 6px; display: flex; align-items: center; gap: 6px;">
          <svg width="14" height="14" style="width:14px !important;height:14px !important;flex-shrink:0;" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
          <span>Comments & Clinical Recommendations (${title} · ${cond})</span>
        </div>
        <div id="singleSlideCommentDisplay" style="font-size: 12px; color: #334155; line-height: 1.6; white-space: pre-wrap;">${currentComment || '(No specific condition notes recorded yet)'}</div>
      </div>
    `;

    var sheetsHtml = '';
    pages.forEach(function (pg) {
      var pageHeaderHtml = '';
      if (pg.isCover) {
        pageHeaderHtml = coverHeaderHtml;
      } else {
        pageHeaderHtml = `
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #cbd5e1;padding-bottom:10px;margin-bottom:16px;">
            <div>
              <span style="font-size:13px;font-weight:800;color:#0f172a;">${farmName}</span>
              <span style="font-size:11px;color:#64748b;margin-left:8px;">Farm Code: ${farmId}</span>
            </div>
            <div style="display:flex;align-items:center;gap:12px;">
              <span style="font-size:11px;color:#475569;">Dr. Mark van Kleef · ${issuedDate}</span>
              <span style="font-size:11px;font-weight:700;color:#0284c7;background:#e0f2fe;padding:2px 8px;border-radius:12px;">${title} (Page ${pg.pageNum})</span>
            </div>
          </div>
        `;
      }

      var gridHtml = pg.cards.length > 0 ? `<div class="unified-charts-grid">${pg.cards.join('')}</div>` : '';
      var tableHtml = pg.hasTable ? dataTableHtml : '';
      var isLastPage = (pg.pageNum === pages.length);
      var endComment = isLastPage ? commentFooterHtml : '';

      sheetsHtml += `
        <div class="unified-slide-sheet" id="singleSlideSheet_p${pg.pageNum}">
          ${pageHeaderHtml}
          ${slideTitleBar}
          ${gridHtml}
          ${tableHtml}
          ${endComment}
        </div>
      `;
    });

    modal.innerHTML = `
      <div class="unified-report-topbar" style="display: flex; align-items: center; justify-content: space-between; gap: 16px;">
        <div class="unified-report-comment-input-area" style="flex: 1;">
          <label for="singleSlideCommentInput" style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
            <span style="background: #0284c7; color: #ffffff; font-size: 10px; font-weight: 800; padding: 1px 6px; border-radius: 3px;">Filter Condition</span>
            <span>Notes & Comments for ${title} (${cond}):</span>
          </label>
          <textarea id="singleSlideCommentInput" class="unified-report-textarea" style="height: 48px; min-height: 48px; width: 100%; box-sizing: border-box;" placeholder="Add condition-specific comments, recommendations, or nutritional adjustments here..." oninput="window.updateBasketSlideComment('${slide.id}', this.value)">${currentComment}</textarea>
        </div>
        <div class="unified-report-topbar-actions" style="display: flex; align-items: center; gap: 8px;">
          <button type="button" class="btn-unified-pdf-download" onclick="window.printSingleSlideReport('${slide.id}')" title="Print or Save PDF for this Condition Report">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg>
            <span>Export Condition Report</span>
          </button>
          <button type="button" class="btn-unified-modal-close" onclick="window.closeSingleSlideReportModal()" title="Close Preview">
            ✕ Close
          </button>
        </div>
      </div>

      <div class="unified-report-sheets-container">
        ${sheetsHtml}
      </div>
    `;

    modal.classList.add('open');
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
  };

  window.updateBasketSlideComment = function (slideId, text) {
    var items = window.getBasketItems();
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === slideId) {
        items[i].comment = text;
        items[i].notes = text;
        break;
      }
    }
    window.saveBasketItems(items);
    var disp = document.getElementById('singleSlideCommentDisplay');
    if (disp) {
      disp.textContent = text || '(No specific condition notes recorded yet)';
    }
  };

  window.closeSingleSlideReportModal = function () {
    var modal = document.getElementById('singleSlideBasketReportModal');
    if (modal) {
      modal.classList.remove('open');
      modal.style.display = 'none';
    }
    document.body.style.overflow = '';
  };

  window.printSingleSlideReport = function (slideId) {
    window.showBasketToast('Generating condition report PDF...');
    setTimeout(function () {
      window.print();
    }, 300);
  };

  // Auto-init on page load
  document.addEventListener('DOMContentLoaded', function () {
    window.renderBasketDrawer();
  });

  document.addEventListener('click', function (e) {
    var drawer = document.getElementById('basketFlyoutDrawer');
    var viewBtn = document.getElementById('btnViewBasket');
    if (drawer && drawer.style.display === 'block') {
      if (!drawer.contains(e.target) && !viewBtn.contains(e.target)) {
        drawer.style.display = 'none';
      }
    }
  });

  window.BoviData = BoviData;

})(window);
