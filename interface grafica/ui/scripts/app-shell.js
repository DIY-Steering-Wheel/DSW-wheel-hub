(function () {
  var app = {
    state: {
      snapshot: null,
      currentTab: "connection",
      pollHandle: null,
      apiWaitHandle: null,
      pollRequestHandle: null,
      pollInFlight: false,
      booted: false,
      apiReady: false,
      connecting: false,
      autoConnectPending: true,
      profileSelection: "",
      brakeScalingDraft: null,
      firmwareUiStep: 1,
      firmwareMatches: [],
      firmwareSearch: null,
      firmwareExternal: null,
      firmwareExternalMessage: "",
      firmwarePickerPending: false,
      firmwareActionPending: "",
      firmwareError: "",
      firmwareFilterState: {},
      windowSettings: {
        theme: "default",
        fontScale: "default"
      },
      eepromSaveTimer: null,
      eepromSaveDeadline: 0,
      eepromSaveTick: null,
      staticData: {
        firmware_catalog: [],
        firmware_feature_options: [],
        output_frequency_options: []
      },
      helpTopics: {}
    },
    tabs: {}
  };

  var defaultHelpTopics = {
    "about-overview": {
      title: "About",
      what: "Resume o software, sua versao instalada e os links principais do projeto DSW Wheel.",
      when: "Use quando quiser localizar o repositorio, documentacao e referencias do projeto.",
      care: "Os links externos abrem fora do app.",
      example: "Abra o repositorio para consultar arquivos, atualizacoes e material de configuracao do volante."
    },
    "about-links": {
      title: "Links uteis",
      what: "Agrupa os atalhos principais do projeto, como repositorio, issues e comunidade.",
      when: "Use quando precisar baixar atualizacoes, relatar problemas ou buscar apoio.",
      care: "Os links externos abrem fora do app.",
      example: "Abra Issues para relatar um bug ou o Discord para pedir ajuda rapida."
    },
    "about-firmware": {
      title: "Projeto conectado",
      what: "Mostra o firmware detectado, a placa, as flags e os recursos principais da base conectada.",
      when: "Use para conferir compatibilidade antes de mexer em FFB, pedais ou gravacao.",
      care: "Os dados dependem da leitura atual da placa.",
      example: "Se a flag de XY nao aparecer, a aba de cambio pode ficar indisponivel."
    },
    "about-credits": {
      title: "Creditos",
      what: "Lista os autores essenciais e a origem do trabalho de firmware usado pelo projeto.",
      when: "Use para referencia historica ou para chegar aos repositorios dos autores.",
      care: "Nem todos os autores historicos possuem link publico confirmado aqui.",
      example: "Abra o GitHub do autor principal para acompanhar a linha do firmware."
    },
    "wheel-basics": {
      title: "Basico do volante",
      what: "Reune rotacao maxima, encoder CPR/PPR, ganho geral de FFB e a resolucao de saida lida da firmware.",
      when: "Use ao configurar a base logo apos conectar ou trocar de firmware.",
      care: "CPR e PPR precisam ser coerentes com o encoder fisico para evitar escala errada.",
      example: "Se seu encoder for 600 PPR, o valor final costuma ficar em 2400 CPR."
    },
    "wheel-actions": {
      title: "Acoes do volante",
      what: "Executa comandos de servico como recentralizar, recalibrar e resetar Z-index quando a firmware suportar.",
      when: "Use apos trocar encoder, recenter ou quando o eixo perder referencia.",
      care: "Alguns botoes so aparecem em firmwares que realmente suportam a acao.",
      example: "Use Recentralizar volante quando o centro fisico e o centro logico estiverem desalinhados."
    },
    "wheel-monitor": {
      title: "Monitor do joystick",
      what: "Mostra o dispositivo detectado no Windows, os eixos ativos e os botoes pressionados em tempo real.",
      when: "Use para diagnostico rapido depois de conectar a placa ou aplicar um perfil.",
      care: "A leitura depende de o Windows reconhecer corretamente o joystick pelo VID/PID.",
      example: "Gire o volante e pressione botoes para validar se tudo esta chegando ao sistema."
    },
    "firmware-tools": {
      title: "Ferramentas do Lobby",
      what: "Agrupa gravacao de firmware, utilitarios externos e o navegador de ligacoes eletricas.",
      when: "Use antes de configurar a base ou quando precisar testar, atualizar ou consultar diagramas.",
      care: "Ferramentas externas abrem fora do app e podem exigir permissao do Windows.",
      example: "Abra Ligacoes Eletricas para conferir um pinout antes de soldar sensores ou botoes."
    },
    "firmware-wizard": {
      title: "Wizard de firmware",
      what: "Guia a escolha da placa e do firmware, detecta o bootloader e mostra o resultado da gravação.",
      when: "Use ao gravar firmware em Pro Micro, Leonardo ou Micro com bootloader AVR109.",
      care: "Escolha a placa correta e nao desconecte a USB durante a gravacao.",
      example: "Escolha a placa e a versão, clique em Gravar firmware e pressione RESET quando o assistente pedir."
    },
    "profiles-manager": {
      title: "Gerenciador de perfis",
      what: "Permite criar, sobrescrever, renomear, apagar e aplicar perfis de configuracao da base.",
      when: "Use para salvar presets de volante, FFB, pedais e cambio.",
      care: "Aplicar um perfil envia configuracoes diretamente para a base conectada.",
      example: "Crie um perfil para drift e outro para formula sem precisar refazer todos os ajustes."
    },
    "shifter-grid": {
      title: "Matriz visual do cambio",
      what: "Exibe as zonas do eixo X/Y, a marcha atual, o neutro real e a posicao ao vivo do seletor.",
      when: "Use ao calibrar um cambio H analogico XY.",
      care: "O N central representa neutro real, entao ele deve aparecer quando nenhuma marcha estiver encaixada.",
      example: "Se a bolinha ficar entre zonas, ajuste as divisorias ate a marcha correta aparecer."
    },
    "shifter-settings": {
      title: "Faixas e comportamento",
      what: "Controla os cortes X/Y e opcoes como reverse invertido, modo 8 marchas e inversao de eixos.",
      when: "Use quando o mapeamento fisico do cambio nao bate com a marcha reconhecida.",
      care: "Confirme qual porta e qual logica de reverse sua montagem usa antes de inverter sinais.",
      example: "Ative modo 8 marchas apenas se o hardware realmente tiver essa posicao adicional."
    },
    "ffb-output": {
      title: "Saida e mapeamento FFB",
      what: "Agrupa o modo de saída, frequência PWM/RCM, correção de fase, PWM Balance, monitor serial e eixo do xFFB quando suportados.",
      when: "Use ao casar a firmware com seu driver, ponte H ou saida analogica.",
      care: "Mude a frequencia e a correcao de fase apenas se souber como seu hardware responde.",
      example: "Se sua ponte H trabalha melhor com outra frequencia PWM, ajuste aqui e teste a resposta."
    }
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function hasApi() {
    return !!(window.pywebview && window.pywebview.api);
  }

  function text(value, fallback) {
    if (value === null || value === undefined || value === "") {
      return fallback || "-";
    }
    return String(value);
  }

  function setText(id, value, fallback) {
    var element = byId(id);
    if (!element) {
      return;
    }
    element.textContent = text(value, fallback);
  }

  function clearChildren(element) {
    while (element && element.firstChild) {
      element.removeChild(element.firstChild);
    }
  }

  function addClass(element, className) {
    if (element && element.classList) {
      element.classList.add(className);
    }
  }

  function removeClass(element, className) {
    if (element && element.classList) {
      element.classList.remove(className);
    }
  }

  function toggleHidden(element, hidden) {
    if (!element) {
      return;
    }
    if (hidden) {
      addClass(element, "is-hidden");
    } else {
      removeClass(element, "is-hidden");
    }
  }

  function idleSet(id, value) {
    var element = byId(id);
    if (!element || document.activeElement === element) {
      return;
    }
    element.value = value === null || value === undefined ? "" : value;
  }

  function idleCheck(id, value) {
    var element = byId(id);
    if (!element || document.activeElement === element) {
      return;
    }
    element.checked = !!value;
  }

  function percent(value) {
    var number = Number(value || 0);
    if (number < 0) {
      number = 0;
    }
    if (number > 100) {
      number = 100;
    }
    return number.toFixed(2).replace(".00", "") + "%";
  }

  function hex4(value) {
    var raw = Number(value || 0).toString(16).toUpperCase();
    while (raw.length < 4) {
      raw = "0" + raw;
    }
    return raw;
  }

  function boolText(value) {
    return value ? "Sim" : "Nao";
  }

  function appendOption(select, value, label, selected) {
    var option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = !!selected;
    select.appendChild(option);
  }

  function getModal(id) {
    if (!window.bootstrap) {
      return null;
    }
    return window.bootstrap.Modal.getOrCreateInstance(byId(id));
  }

  function openHelp(key) {
    var topic = app.state.helpTopics[key] || defaultHelpTopics[key];
    if (!topic) {
      return;
    }
    setText("uiHelpTitle", topic.title, "");
    setText("uiHelpWhat", topic.what, "");
    setText("uiHelpWhen", topic.when, "");
    setText("uiHelpCare", topic.care, "");
    setText("uiHelpExample", topic.example || "-", "");
    getModal("uiHelpModal").show();
  }

  function loadWindowSettings() {
    var theme = "";
    var fontScale = "";
    try {
      theme = window.localStorage.getItem("brwheel.theme") || "default";
      fontScale = window.localStorage.getItem("brwheel.fontScale") || "default";
    } catch (error) {
      theme = "default";
      fontScale = "default";
    }
    app.state.windowSettings.theme = theme;
    app.state.windowSettings.fontScale = fontScale;
    applyWindowSettings();
  }

  function persistWindowSettings() {
    try {
      window.localStorage.setItem("brwheel.theme", app.state.windowSettings.theme);
      window.localStorage.setItem("brwheel.fontScale", app.state.windowSettings.fontScale);
    } catch (error) {
      return;
    }
  }

  function applyWindowSettings() {
    var body = document.body;
    if (!body) {
      return;
    }
    body.setAttribute("data-theme", app.state.windowSettings.theme || "default");
    body.setAttribute("data-font-scale", app.state.windowSettings.fontScale || "default");
    idleSet("windowThemeSelect", app.state.windowSettings.theme || "default");
    idleSet("windowFontScaleSelect", app.state.windowSettings.fontScale || "default");
  }

  function setButtonState(id, enabled) {
    var button = byId(id);
    if (button) {
      button.disabled = !enabled;
    }
  }

  function renderPortSelect(id, ports, activePort, lastPort) {
    var select = byId(id);
    var currentValue = select ? select.value : "";
    var selectedValue = activePort || currentValue || lastPort;
    var likelyPort = "";
    var hasSelectedValue = false;
    var index;
    if (!select) {
      return;
    }

    clearChildren(select);
    if (!ports.length) {
      appendOption(select, "", "Nenhuma porta encontrada", true);
      return;
    }

    for (index = 0; index < ports.length; index += 1) {
      if (!likelyPort && ports[index].likely) {
        likelyPort = ports[index].device;
      }
      if (ports[index].device === selectedValue) {
        hasSelectedValue = true;
      }
      appendOption(
        select,
        ports[index].device,
        (ports[index].likely ? "* " : "") + ports[index].device + " - " + text(ports[index].description || ports[index].product, "porta serial"),
        ports[index].device === selectedValue
      );
    }

    if (!select.value && ports.length) {
      select.value = (hasSelectedValue ? selectedValue : "") || likelyPort || ports[0].device;
    }
  }

  function renderPortSelects(snapshot) {
    renderPortSelect("dockPortSelect", snapshot.ports, snapshot.connection.port, snapshot.last_port);
  }

  function renderProfiles(snapshot) {
    var select = byId("dockProfileSelect");
    var current = app.state.profileSelection || (select ? select.value : "");
    var exists = false;
    var index;
    if (!select) {
      return;
    }

    clearChildren(select);
    appendOption(select, "", "Perfis salvos", !current);
    for (index = 0; index < snapshot.profiles.length; index += 1) {
      appendOption(
        select,
        snapshot.profiles[index].file,
        snapshot.profiles[index].name + (snapshot.profiles[index].firmware ? " - " + snapshot.profiles[index].firmware : ""),
        snapshot.profiles[index].file === current
      );
      if (snapshot.profiles[index].file === current) {
        exists = true;
      }
    }

    if (!exists) {
      current = "";
      select.value = "";
    }
    app.state.profileSelection = current;
  }

  function hasSelectedProfile() {
    return !!app.state.profileSelection;
  }

  function selectedProfileFile() {
    return app.state.profileSelection || "";
  }

  function feedback(message, kind) {
    var serialPanel = byId("serialFeedback");
    var connectionHint = byId("connectionHint");
    var statusBadge = byId("dockStatus");

    if (serialPanel) {
      serialPanel.className = "note-panel";
      if (kind === "success") {
        addClass(serialPanel, "success");
      }
      if (kind === "error") {
        addClass(serialPanel, "error");
      }
      serialPanel.textContent = message || "";
    }

    if (connectionHint && app.state.currentTab === "connection" && message) {
      connectionHint.textContent = message;
    }

    if (statusBadge && message) {
      statusBadge.title = message;
    }
  }

  function callApi(method, args) {
    args = args || [];
    if (!hasApi()) {
      feedback("Backend serial ainda nao ficou pronto no WebView.", "error");
      return Promise.resolve({ ok: false, message: "api-unavailable" });
    }
    try {
      return window.pywebview.api[method].apply(window.pywebview.api, args).then(
        function (result) {
          if (result && result.data) {
            app.render(result.data);
          }
          if (method === "run_action" && args && args[0] === "save_eeprom" && result && result.ok) {
            clearEepromAutosave();
          } else if (shouldScheduleEepromSave(method, result)) {
            scheduleEepromAutosave();
          }
          if (result && result.message) {
            feedback(result.message, result.ok ? "success" : "error");
          }
          return result;
        },
        function (error) {
          feedback(String(error), "error");
          return { ok: false, message: String(error) };
        }
      );
    } catch (error) {
      feedback(String(error), "error");
      return Promise.resolve({ ok: false, message: String(error) });
    }
  }

  function buildCurrentProfileJson(snapshot, name) {
    return JSON.stringify(
      {
        schema_version: 1,
        name: name || "",
        created_at: "",
        firmware_version: snapshot.firmware.version,
        firmware_flags: snapshot.firmware.flags,
        settings: snapshot.settings,
        shifter: snapshot.shifter,
        manual_calibration: snapshot.manual_calibration
      },
      null,
      2
    );
  }

  function flagTitle(flag) {
    var options = app.state.staticData.firmware_feature_options || [];
    var index;
    for (index = 0; index < options.length; index += 1) {
      if (options[index].flag === flag) {
        return options[index].title;
      }
    }
    return String(flag || "").toUpperCase();
  }

  function joinFlagTitles(flags) {
    var labels = [];
    var index;
    for (index = 0; index < (flags || []).length; index += 1) {
      labels.push(flagTitle(flags[index]));
    }
    return labels.join(", ");
  }

  function renderSummary(snapshot) {
    var dockStatus = byId("dockStatus");
    setText("dockTx", percent(snapshot.serial_stats.tx_usage_percent), "");
    setText("dockRx", percent(snapshot.serial_stats.rx_usage_percent), "");
    setText("dockCmd", text(snapshot.serial_stats.commands_total, "0"), "0");
    setText("dockStatus", snapshot.connected ? "Online" : "Offline", "");

    if (dockStatus) {
      dockStatus.classList.toggle("is-online", Boolean(snapshot.connected));
    }

    if (!snapshot.connected || !(snapshot.capabilities && snapshot.capabilities.supports_save)) {
      clearEepromAutosave();
    }
    updateEepromSaveButton(snapshot);
  }

  function activateTab(tabName) {
    var buttons = document.querySelectorAll(".nav-tab");
    var pages = document.querySelectorAll(".tab-page");
    var index;

    for (index = 0; index < buttons.length; index += 1) {
      removeClass(buttons[index], "active");
      if (buttons[index].getAttribute("data-tab") === tabName) {
        addClass(buttons[index], "active");
      }
    }

    for (index = 0; index < pages.length; index += 1) {
      removeClass(pages[index], "active");
      if (pages[index].id === "tab-" + tabName) {
        addClass(pages[index], "active");
      }
    }

    app.state.currentTab = tabName;
  }

  function bindTabs() {
    var buttons = document.querySelectorAll(".nav-tab");
    var index;
    for (index = 0; index < buttons.length; index += 1) {
      buttons[index].onclick = function () {
        if (!this.disabled) {
          activateTab(this.getAttribute("data-tab"));
        }
      };
    }
  }

  function bindHelpTriggers() {
    document.addEventListener("click", function (event) {
      var trigger = event.target.closest(".help-trigger");
      if (!trigger) {
        return;
      }
      event.preventDefault();
      openHelp(trigger.getAttribute("data-help-key"));
    });
  }

  function lockTabs(snapshot) {
    var buttons = document.querySelectorAll(".nav-tab");
    var index;
    for (index = 0; index < buttons.length; index += 1) {
      var tabName = buttons[index].getAttribute("data-tab");
      var enabled = tabName === "connection" || tabName === "about";
      if (snapshot.connected) {
        enabled = true;
      }
      if (tabName === "shifter") {
        enabled = snapshot.connected && snapshot.shifter.available;
      }
      buttons[index].disabled = !enabled;
      if (enabled) {
        removeClass(buttons[index], "is-locked");
      } else {
        addClass(buttons[index], "is-locked");
      }
    }

    toggleHidden(document.querySelector('.nav-tab[data-tab="shifter"]'), !snapshot.shifter.available);

    if (!snapshot.connected && app.state.currentTab !== "connection" && app.state.currentTab !== "about") {
      activateTab("connection");
    }
    if (!snapshot.shifter.available && app.state.currentTab === "shifter") {
      activateTab("about");
    }
  }

  function renderFooterLocks(snapshot) {
    var hasProfiles = snapshot.profiles && snapshot.profiles.length;
    setButtonState("dockConnectToggle", !!byId("dockPortSelect").value || snapshot.connected);
    setButtonState("dockSaveEeprom", snapshot.connected && snapshot.capabilities && snapshot.capabilities.supports_save);
    setButtonState("dockProfileEdit", !!hasProfiles || snapshot.connected);
    byId("dockConnectToggle").textContent = snapshot.connected ? "Desconectar" : "Conectar";
  }

  function renderFirmwareFeatureFilters() {
    var wrap = byId("firmwareFeatureFilters");
    var options = app.state.staticData.firmware_feature_options || [];
    var index;
    if (!wrap || app.state.renderedFirmwareFeatures === options) {
      return;
    }
    app.state.renderedFirmwareFeatures = options;

    clearChildren(wrap);
    for (index = 0; index < options.length; index += 1) {
      var item = document.createElement("button");
      var state = normalizeFirmwareFilterMode(app.state.firmwareFilterState[options[index].flag]);
      var badge = document.createElement("strong");
      var span = document.createElement("span");
      item.type = "button";
      item.className = "filter-chip firmware-filter-chip";
      item.setAttribute("data-flag", options[index].flag);
      item.setAttribute("data-mode", state);
      badge.className = "firmware-filter-badge";
      span.className = "firmware-filter-label";
      span.textContent = options[index].title;
      updateFirmwareFilterChip(item, badge, span, state);
      item.appendChild(badge);
      item.appendChild(span);
      wrap.appendChild(item);
      item.onclick = function () {
        var nextState = nextFirmwareFilterMode(this.getAttribute("data-mode") || "ignore");
        var currentBadge = this.querySelector(".firmware-filter-badge");
        var currentLabel = this.querySelector(".firmware-filter-label");
        this.setAttribute("data-mode", nextState);
        app.state.firmwareFilterState[this.getAttribute("data-flag")] = nextState;
        updateFirmwareFilterChip(this, currentBadge, currentLabel, nextState);
      };
    }
  }

  function renderFirmwareBoardSelect(snapshot) {
    var select = byId("firmwareBoardSelect");
    var source = snapshot && snapshot.firmware_board ? snapshot.firmware_board : app.state.staticData.firmware_board;
    var options = source && source.options ? source.options : [];
    var selected = source && source.selected ? source.selected : "promicro";
    var index;
    if (!select || (select.value === selected && select.options.length === options.length)) {
      return;
    }

    clearChildren(select);
    for (index = 0; index < options.length; index += 1) {
      appendOption(select, options[index].key, options[index].title, options[index].key === selected);
    }
  }

  function selectedFirmwareFilters() {
    var inputs = document.querySelectorAll(".firmware-filter-chip");
    var include = [];
    var exclude = [];
    var index;
    for (index = 0; index < inputs.length; index += 1) {
      var flag = inputs[index].getAttribute("data-flag");
      var mode = inputs[index].getAttribute("data-mode") || "ignore";
      app.state.firmwareFilterState[flag] = mode;
      if (mode === "include") {
        include.push(flag);
      } else if (mode === "exclude") {
        exclude.push(flag);
      }
    }
    return { include: include, exclude: exclude };
  }

  function nextFirmwareFilterMode(mode) {
    if (mode === "include") {
      return "exclude";
    }
    if (mode === "exclude") {
      return "ignore";
    }
    return "include";
  }

  function normalizeFirmwareFilterMode(mode) {
    if (mode === true) {
      return "include";
    }
    if (mode === "include" || mode === "exclude") {
      return mode;
    }
    return "ignore";
  }

  function updateFirmwareFilterChip(node, badge, label, mode) {
    node.className = "filter-chip firmware-filter-chip";
    if (mode === "include") {
      addClass(node, "is-include");
      badge.textContent = "+";
      badge.title = "Obrigatorio";
      label.title = "Deve existir no firmware";
      return;
    }
    if (mode === "exclude") {
      addClass(node, "is-exclude");
      badge.textContent = "-";
      badge.title = "Proibido";
      label.title = "Nao pode existir no firmware";
      return;
    }
    badge.textContent = "\u2022";
    badge.title = "Ignorado";
    label.title = "Nao influencia a busca";
  }

  function currentFirmwarePool() {
    if (app.state.firmwareSearch) {
      return app.state.firmwareMatches;
    }
    return app.state.staticData.firmware_catalog || [];
  }

  function findFirmwareRecord(name) {
    var pool = currentFirmwarePool();
    var index;
    for (index = 0; index < pool.length; index += 1) {
      if (pool[index].name === name) {
        return pool[index];
      }
    }
    return null;
  }

  function selectedFirmwareRecord() {
    return byId("firmwareSourceSelect").value === "external"
      ? app.state.firmwareExternal
      : findFirmwareRecord(byId("firmwareSelect").value);
  }

  function renderFirmwareSelect(preferredName) {
    var snapshot = app.state.snapshot || { flash_state: {} };
    var select = byId("firmwareSelect");
    var pool = currentFirmwarePool();
    var selected = "";
    var index;
    var matched = false;
    if (!select) {
      return;
    }
    if (app.state.renderedFirmwarePool === pool) {
      if (preferredName) {
        select.value = preferredName;
      }
      return;
    }
    app.state.renderedFirmwarePool = pool;

    if (preferredName) {
      selected = preferredName;
    } else if (select.value) {
      selected = select.value;
    }

    clearChildren(select);
    appendOption(select, "", pool.length ? "Selecione uma versão" : "Nenhum firmware encontrado", true);

    for (index = 0; index < pool.length; index += 1) {
      var isSelected = pool[index].name === selected;
      if (isSelected) {
        matched = true;
      }
      appendOption(
        select,
        pool[index].name,
        pool[index].code + " - " + pool[index].folder,
        isSelected
      );
    }

    if (!matched) {
      select.value = "";
    }

    renderFirmwareDescription(snapshot, selectedFirmwareRecord());
  }

  function renderFirmwareDescription(snapshot, record) {
    var flash = snapshot.flash_state || {};
    var panel = byId("firmwareDescription");
    var log = byId("firmwareFlashLog");
    var recommendation = byId("firmwareRecommendationState");
    var perfect;

    if (!panel) {
      return;
    }

    if (!record || record.external) {
      panel.textContent = "Escolha um firmware para ver os recursos.";
    } else {
      perfect = !record.missing_flags || !record.missing_flags.length;
      panel.textContent =
        (record.description_pt || record.description_en || "Sem descricao.") +
        (record.minimum_app_version ? " Requer wheel control " + record.minimum_app_version + " ou mais novo." : "") +
        (record.matched_flags && record.matched_flags.length ? " Recursos atendidos: " + joinFlagTitles(record.matched_flags) + "." : "") +
        (!perfect ? " Recursos desejados que faltam: " + joinFlagTitles(record.missing_flags) + "." : "") +
        (record.excluded_flags && record.excluded_flags.length ? " Recursos proibidos encontrados: " + joinFlagTitles(record.excluded_flags) + "." : "") +
        (record.extra_flags && record.extra_flags.length ? " Extras presentes: " + joinFlagTitles(record.extra_flags) + "." : "");
    }

    if (recommendation) {
      if (!record || record.external) {
        recommendation.textContent = app.state.firmwareSearch && !app.state.firmwareMatches.length
          ? "Nenhuma versão encontrada. Revise os filtros e busque novamente."
          : "Marque os recursos desejados para filtrar as versões.";
      } else if (record.excluded_flags && record.excluded_flags.length) {
        recommendation.textContent = "Nao existe resultado limpo para esse filtro. Este build ainda traz: " + joinFlagTitles(record.excluded_flags) + ".";
      } else if (record.missing_flags && record.missing_flags.length) {
        recommendation.textContent = "Nao existe combinacao perfeita para esse filtro. Este build cobre " + record.match_count + " recurso(s) e nao possui: " + joinFlagTitles(record.missing_flags) + ".";
      } else {
        recommendation.textContent = app.state.firmwareSearch
          ? "Esta versão atende aos filtros atuais."
          : "Use os filtros se quiser buscar uma versão por recurso.";
      }
    }

    setText("firmwareSummaryPort", text(flash.bootloader_port, "A detectar"), "A detectar");
    setText("firmwareSummaryFirmware", record ? (record.external ? record.name : record.code + " - " + record.folder) : "Nenhum", "Nenhum");
    var review = byId("firmwareExternalReview");
    var board = snapshot.firmware_board || app.state.staticData.firmware_board || {};
    var target = (board.options || []).find(function (item) { return item.key === board.selected; });
    setText("firmwareSummaryBoard", target ? target.title : "", "");
    toggleHidden(review, !record || !record.external);
    setText("firmwareExternalReview", "Arquivo externo. Confirme que ele foi compilado para " + (target ? target.title : "a placa selecionada") + ".", "");
    if (log) {
      var hasLog = !!flash.last_log && ["flash-complete", "flash-error", "flash-timeout"].includes(flash.wizard_stage);
      toggleHidden(byId("firmwareLogDetails"), !hasLog);
      if (log.value !== (hasLog ? flash.last_log : "")) {
        log.value = hasLog ? flash.last_log : "";
      }
    }
  }

  function paintWizardStep(id, state) {
    var node = byId(id);
    if (!node) {
      return;
    }
    node.className = "wizard-step";
    addClass(node, state);
    if (state === "is-current") {
      node.setAttribute("aria-current", "step");
    } else {
      node.removeAttribute("aria-current");
    }
  }

  function wizardNote(snapshot) {
    var flash = snapshot.flash_state || {};
    if (flash.wizard_stage === "armed") {
      var board = snapshot.firmware_board && snapshot.firmware_board.selected;
      return (board === "promicro" ? "Pressione RESET duas vezes rapidamente no Pro Micro." :
        "Pressione RESET na placa agora.") + " A gravação começa quando o bootloader aparecer.";
    }
    if (flash.wizard_stage === "flashing") {
      return "Gravando firmware em " + flash.bootloader_port + ". Mantenha o cabo USB conectado.";
    }
    if (flash.wizard_stage === "flash-complete") {
      return "Firmware gravado com sucesso.";
    }
    if (app.state.firmwareError) {
      return app.state.firmwareError;
    }
    if (app.state.firmwareActionPending === "flash") {
      return "Preparando a detecção da placa...";
    }
    return "Confira a placa e o firmware. Clique em Gravar firmware e aguarde o pedido para pressionar RESET.";
  }

  function renderFirmwareFooter(snapshot) {
    var flash = snapshot.flash_state || {};
    var cancelButton = byId("firmwareCancel");
    var nextButton = byId("firmwareNextStep");
    var prevButton = byId("firmwarePrevStep");
    var record = selectedFirmwareRecord();
    var step = app.state.firmwareUiStep;
    var busy = !!flash.busy || app.state.firmwarePickerPending || !!app.state.firmwareActionPending;
    var complete = flash.wizard_stage === "flash-complete";

    if (!nextButton || !prevButton) {
      return;
    }

    prevButton.disabled = step <= 1 || busy || complete;
    cancelButton.disabled = busy;
    cancelButton.textContent = complete || app.state.firmwareError ? "Fechar" : "Cancelar";
    byId("firmwareClose").disabled = busy;
    byId("firmwareBoardSelect").disabled = busy;
    byId("firmwareFindBest").disabled = busy;
    nextButton.disabled = busy || (step === 1 ? !byId("firmwareBoardSelect").value : !record);
    nextButton.textContent = complete ? "Nova gravação" : "Continuar";
    if (step === 3 && !complete) {
      nextButton.textContent = flash.wizard_stage === "flashing" ? "Gravando..." :
        (busy ? "Aguardando placa..." : (app.state.firmwareError ? "Tentar novamente" : "Gravar firmware"));
    }
  }

  function renderFirmwareWizard(snapshot) {
    var flash = snapshot.flash_state || {};
    var selectedRecord = selectedFirmwareRecord();
    var step = app.state.firmwareUiStep;
    var index;

    for (index = 1; index <= 3; index += 1) {
      toggleHidden(byId("firmwarePage" + index), index !== step);
      paintWizardStep("firmwareStep" + index, index < step || flash.wizard_stage === "flash-complete"
        ? "is-done" : (index === step ? "is-current" : "is-waiting"));
    }

    var note = byId("firmwareWizardNote");
    var message = wizardNote(snapshot);
    if (note.textContent !== message) {
      note.textContent = message;
    }
    note.classList.toggle("error", !!app.state.firmwareError);
    note.classList.toggle("success", flash.wizard_stage === "flash-complete");
    renderFirmwareDescription(snapshot, selectedRecord);
    renderFirmwareFooter(snapshot);
    renderFirmwareSource();
  }

  function fillProfileOptions(snapshot) {
    var selected = selectedProfileFile();
    var selectedProfile = null;
    var index;

    for (index = 0; index < snapshot.profiles.length; index += 1) {
      if (snapshot.profiles[index].file === selected) {
        selectedProfile = snapshot.profiles[index];
        break;
      }
    }

    setText(
      "profileOptionsHint",
      "",
      ""
    );
    renderProfileList(snapshot, selected);
    if (!byId("profileCreateName").value && snapshot.connected) {
      idleSet("profileCreateName", "perfil-" + new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-"));
    }

    setButtonState("profileCreateNew", snapshot.connected);
    setButtonState("profileImportButton", true);
  }

  function renderProfileList(snapshot, selected) {
    var wrap = byId("profileList");
    var index;
    if (!wrap) {
      return;
    }

    clearChildren(wrap);
    if (!snapshot.profiles.length) {
      var empty = document.createElement("div");
      empty.className = "note-panel";
      empty.textContent = "Nenhum perfil salvo ainda.";
      wrap.appendChild(empty);
      return;
    }

    for (index = 0; index < snapshot.profiles.length; index += 1) {
      wrap.appendChild(buildProfileListItem(snapshot.profiles[index], snapshot.profiles[index].file === selected));
    }
  }

  function buildProfileListItem(profile, active) {
    var row = document.createElement("div");
    var main = document.createElement("div");
    var button = document.createElement("button");
    var title = document.createElement("strong");
    var meta = document.createElement("small");
    var actions = document.createElement("div");

    row.className = "profile-list-item" + (active ? " active" : "");
    row.setAttribute("data-profile-file", profile.file);
    main.className = "profile-list-main";
    button.type = "button";
    button.className = "profile-list-select";
    title.textContent = profile.name;
    meta.textContent = (profile.firmware || "sem firmware marcado") + (profile.created_at ? " - " + profile.created_at : "");
    button.appendChild(title);
    button.appendChild(meta);
    main.appendChild(button);
    actions.className = "profile-list-actions";
    actions.appendChild(buildProfileActionButton("bi-pencil", "Renomear perfil", function () {
      renameProfilePrompt(profile);
    }));
    actions.appendChild(buildProfileActionButton("bi-copy", "Clonar perfil", function () {
      cloneProfile(profile.file);
    }));
    actions.appendChild(buildProfileActionButton("bi-box-arrow-up", "Exportar perfil", function () {
      exportProfile(profile.file);
    }));
    actions.appendChild(buildProfileActionButton("bi-trash", "Excluir perfil", function () {
      deleteProfile(profile.file);
    }, "danger"));
    button.onclick = function () {
      app.state.profileSelection = profile.file;
      byId("dockProfileSelect").value = profile.file;
      fillProfileOptions(app.state.snapshot || { connected: false, profiles: [] });
    };
    row.appendChild(main);
    row.appendChild(actions);
    return row;
  }

  function buildProfileActionButton(iconClass, title, handler, extraClass) {
    var button = document.createElement("button");
    var icon = document.createElement("i");
    button.type = "button";
    button.className = "profile-row-action" + (extraClass ? " " + extraClass : "");
    button.title = title;
    button.setAttribute("aria-label", title);
    icon.className = "bi " + iconClass;
    button.appendChild(icon);
    button.onclick = function (event) {
      event.stopPropagation();
      handler();
    };
    return button;
  }

  function renameProfilePrompt(profile) {
    var newName = window.prompt("Novo nome para o perfil:", profile.name);
    if (!newName || !newName.trim()) {
      return;
    }
    callApi("rename_profile", [profile.file, newName.trim()]).then(function (result) {
      if (result && result.ok) {
        chooseProfileFromResult(result, newName.trim());
        fillProfileOptions(app.state.snapshot || { connected: false, profiles: [] });
      }
    });
  }

  function cloneProfile(fileName) {
    callApi("clone_profile", [fileName]).then(function (result) {
      var preferredName = result && result.profile ? result.profile.name : "";
      if (result && result.ok) {
        chooseProfileFromResult(result, preferredName);
        fillProfileOptions(app.state.snapshot || { connected: false, profiles: [] });
      }
    });
  }

  function exportProfile(fileName) {
    callApi("export_profile", [fileName]);
  }

  function deleteProfile(fileName) {
    if (!window.confirm("Excluir este perfil?")) {
      return;
    }
    callApi("delete_profile", [fileName]).then(function (result) {
      if (result && result.ok) {
        if (selectedProfileFile() === fileName) {
          app.state.profileSelection = "";
        }
        fillProfileOptions(app.state.snapshot || { connected: false, profiles: [] });
      }
    });
  }

  function openProfileOptionsModal() {
    var snapshot = app.state.snapshot || { connected: false, profiles: [] };
    fillProfileOptions(snapshot);
    getModal("profileOptionsModal").show();
  }

  function openProfileJsonModal() {
    if (!hasSelectedProfile()) {
      return;
    }
    callApi("get_profile_detail", [selectedProfileFile()]).then(function (result) {
      if (!result || !result.ok || !result.profile) {
        return;
      }
      byId("profileModalFile").value = result.profile.file;
      byId("profileModalName").value = result.profile.name;
      byId("profileModalJson").value = result.profile.json_text;
      getModal("profileModal").show();
    });
  }

  function chooseProfileFromResult(result, preferredName) {
    var profiles = result && result.data && result.data.profiles ? result.data.profiles : [];
    var select = byId("dockProfileSelect");
    var index;
    for (index = 0; index < profiles.length; index += 1) {
      if (profiles[index].name === preferredName) {
        app.state.profileSelection = profiles[index].file;
        if (select) {
          select.value = profiles[index].file;
        }
        return;
      }
    }
  }

  function bindProfileOptionsModal() {
    byId("profileCreateNew").onclick = function () {
      var name = byId("profileCreateName").value;
      callApi("save_profile", [name]).then(function (result) {
        if (result && result.ok) {
          chooseProfileFromResult(result, name);
          fillProfileOptions(app.state.snapshot || { connected: false, profiles: [] });
        }
      });
    };

    byId("profileImportButton").onclick = function () {
      callApi("import_profile").then(function (result) {
        var preferredName = result && result.profile ? result.profile.name : "";
        if (result && result.ok) {
          chooseProfileFromResult(result, preferredName);
          fillProfileOptions(app.state.snapshot || { connected: false, profiles: [] });
        }
      });
    };
  }

  function bindProfileJsonModal() {
    byId("profileModalSave").onclick = function () {
      callApi("upsert_profile", [
        byId("profileModalFile").value,
        byId("profileModalName").value,
        byId("profileModalJson").value
      ]).then(function (result) {
        if (result && result.ok) {
          chooseProfileFromResult(result, byId("profileModalName").value);
          getModal("profileModal").hide();
        }
      });
    };
  }

  function resetFirmwareSelection() {
    app.state.firmwareUiStep = 1;
    app.state.firmwareMatches = [];
    app.state.firmwareSearch = null;
    app.state.firmwareExternal = null;
    app.state.firmwareExternalMessage = "";
    app.state.firmwareError = "";
    byId("firmwareSourceSelect").value = "catalog";
    byId("firmwareSelect").value = "";
    byId("firmwareLogDetails").open = false;
  }

  function renderFirmwareSource() {
    var externalMode = byId("firmwareSourceSelect").value === "external";
    var record = app.state.firmwareExternal;
    var selection = byId("firmwareExternalSelection");
    var message = app.state.firmwareExternalMessage;
    toggleHidden(byId("firmwareExternalPanel"), !externalMode);
    toggleHidden(byId("firmwareCatalogPanel"), externalMode);
    var busy = app.state.firmwarePickerPending || !!app.state.firmwareActionPending;
    byId("firmwarePickExternal").disabled = busy;
    byId("firmwareSourceSelect").disabled = busy;
    byId("firmwareSelect").disabled = busy;
    selection.classList.toggle("error", !!message);
    selection.classList.toggle("success", !!record && !message);
    setText("firmwareExternalSelection", message ||
      (record ? "Selecionado: " + record.name : "Selecione um arquivo Intel HEX para a placa escolhida."), "");
  }

  function advanceFirmwareWizard() {
    var snapshot = app.state.snapshot || { flash_state: {} };
    var flash = snapshot.flash_state || {};
    var step = app.state.firmwareUiStep;
    var selectedRecord = selectedFirmwareRecord();

    if (flash.wizard_stage === "flash-complete") {
      callApi("reset_flash_wizard").then(function (result) {
        if (!result || !result.ok) {
          return;
        }
        resetFirmwareSelection();
        renderFirmwareSelect("");
        renderFirmwareWizard(app.state.snapshot || { flash_state: {} });
      });
      return;
    }

    if (step < 3) {
      app.state.firmwareUiStep += 1;
      app.state.firmwareError = "";
      renderFirmwareWizard(snapshot);
      return;
    }

    if (selectedRecord) {
      clearEepromAutosave();
      app.state.firmwareError = "";
      app.state.firmwareActionPending = "flash";
      byId("firmwareLogDetails").open = false;
      renderFirmwareWizard(snapshot);
      callApi("arm_and_flash_firmware", [selectedRecord.name, !!selectedRecord.external]).then(function (result) {
        app.state.firmwareActionPending = "";
        app.state.firmwareError = result && !result.ok ? result.message : "";
        byId("firmwareLogDetails").open = !!app.state.firmwareError;
        renderFirmwareWizard(app.state.snapshot || snapshot);
      });
    }
  }

  function retreatFirmwareWizard() {
    var snapshot = app.state.snapshot || { flash_state: {} };
    if ((snapshot.flash_state && snapshot.flash_state.busy) || app.state.firmwareUiStep <= 1) {
      return;
    }
    app.state.firmwareUiStep -= 1;
    app.state.firmwareError = "";
    renderFirmwareWizard(snapshot);
  }

  function cancelFirmwareWizard() {
    callApi("reset_flash_wizard").then(function (result) {
      if (result && result.ok) {
        resetFirmwareSelection();
        getModal("firmwareModal").hide();
      }
    });
  }

  function bindFirmwareModal() {
    byId("firmwareSourceSelect").onchange = function () {
      renderFirmwareWizard(app.state.snapshot || { flash_state: {} });
    };

    byId("firmwarePickExternal").onclick = function () {
      app.state.firmwarePickerPending = true;
      app.state.firmwareExternalMessage = "";
      renderFirmwareWizard(app.state.snapshot || { flash_state: {} });
      callApi("pick_external_firmware").then(function (result) {
        app.state.firmwarePickerPending = false;
        if (result && result.ok) {
          app.state.firmwareExternal = result.firmware;
        } else if (result && !result.cancelled) {
          app.state.firmwareExternalMessage = result.message + (app.state.firmwareExternal
            ? " Seleção mantida: " + app.state.firmwareExternal.name + "." : "");
        }
        renderFirmwareWizard(app.state.snapshot || { flash_state: {} });
      });
    };

    byId("firmwareFindBest").onclick = function () {
      app.state.firmwareActionPending = "search";
      renderFirmwareWizard(app.state.snapshot || {});
      callApi("recommend_firmwares", [selectedFirmwareFilters()]).then(function (result) {
        app.state.firmwareActionPending = "";
        app.state.firmwareMatches = result && result.matches ? result.matches : [];
        app.state.firmwareSearch = result || null;
        byId("firmwareSelect").value = "";
        renderFirmwareSelect(result && result.best ? result.best.name : "");
        renderFirmwareWizard(app.state.snapshot || { flash_state: {} });
      });
    };

    byId("firmwareSelect").onchange = function () {
      renderFirmwareDescription(app.state.snapshot || { flash_state: {} }, findFirmwareRecord(this.value));
      renderFirmwareWizard(app.state.snapshot || { flash_state: {} });
    };
    byId("firmwareFeaturesInfo").onclick = function () {
      var wizard = byId("firmwareModal");
      var featureInfo = byId("firmwareFeatureInfoModal");
      featureInfo.addEventListener("hidden.bs.modal", function () {
        getModal("firmwareModal").show();
      }, { once: true });
      wizard.addEventListener("hidden.bs.modal", function () {
        renderFirmwareFeatureInfo();
        getModal("firmwareFeatureInfoModal").show();
      }, { once: true });
      getModal("firmwareModal").hide();
    };
    byId("firmwareExplainInput").oninput = renderFirmwareFeatureInfo;

    byId("firmwareBoardSelect").onchange = function () {
      var selectedBoard = this.value;
      resetFirmwareSelection();
      app.state.firmwareFilterState = {};
      app.state.firmwareActionPending = "board";
      renderFirmwareWizard(app.state.snapshot || {});
      callApi("set_firmware_board", [selectedBoard]).then(function (result) {
        if (result && result.ok) {
          return window.pywebview.api.get_static_data();
        }
      }).then(function (staticData) {
        if (staticData) {
          app.state.staticData = staticData || app.state.staticData;
          renderFirmwareFeatureFilters();
          renderFirmwareBoardSelect(app.state.snapshot || {});
          renderFirmwareSelect("");
        }
      }).catch(function (error) {
        feedback(String(error), "error");
      }).finally(function () {
        app.state.firmwareActionPending = "";
        renderFirmwareWizard(app.state.snapshot || {});
      });
    };

    byId("firmwarePrevStep").onclick = retreatFirmwareWizard;
    byId("firmwareCancel").onclick = cancelFirmwareWizard;
    byId("firmwareClose").onclick = cancelFirmwareWizard;
    byId("firmwareNextStep").onclick = advanceFirmwareWizard;

    byId("firmwareModal").addEventListener("show.bs.modal", function () {
      app.state.autoConnectPending = false;
      renderFirmwareWizard(app.state.snapshot || {});
    });
  }

  function bindWindowSettings() {
    byId("connectionWindowSettings").onclick = function () {
      applyWindowSettings();
      getModal("windowSettingsModal").show();
    };

    byId("windowThemeSelect").onchange = function () {
      app.state.windowSettings.theme = this.value || "default";
      applyWindowSettings();
      persistWindowSettings();
    };

    byId("windowFontScaleSelect").onchange = function () {
      app.state.windowSettings.fontScale = this.value || "default";
      applyWindowSettings();
      persistWindowSettings();
    };

    byId("windowSettingsReset").onclick = function () {
      app.state.windowSettings.theme = "default";
      app.state.windowSettings.fontScale = "default";
      applyWindowSettings();
      persistWindowSettings();
    };
  }

  function bindDock() {
    byId("connectionWait").addEventListener("cancel", function (event) {
      event.preventDefault();
    });
    byId("dockRefreshPorts").onclick = function () {
      callApi("refresh_ports");
    };

    byId("dockConnectToggle").onclick = function () {
      app.state.autoConnectPending = false;
      if (app.state.snapshot && app.state.snapshot.connected) {
        callApi("disconnect").then(function () {
          activateTab("connection");
        });
        return;
      }
      connectPort(byId("dockPortSelect").value);
    };

    byId("dockSaveEeprom").onclick = function () {
      clearEepromAutosave();
      callApi("run_action", ["save_eeprom"]);
    };

    byId("dockProfileEdit").onclick = openProfileOptionsModal;

    byId("dockPortSelect").onchange = function () {
      renderFooterLocks(app.state.snapshot || { connected: false, capabilities: {}, profiles: [] });
    };

    byId("dockProfileSelect").onchange = function () {
      app.state.profileSelection = this.value;
      renderFooterLocks(app.state.snapshot || { connected: false, capabilities: {}, profiles: [] });
      if (this.value && app.state.snapshot && app.state.snapshot.connected) {
        callApi("apply_profile", [this.value]);
      }
    };
  }

  function connectPort(port) {
    if (!port || app.state.connecting) {
      return;
    }
    var dialog = byId("connectionWait");
    app.state.connecting = true;
    setText("connectionWaitPort", port, "");
    dialog.showModal();
    return callApi("connect", [port]).then(function (result) {
      if (result && result.ok) {
        activateTab("wheel");
      }
    }).finally(function () {
      app.state.connecting = false;
      dialog.close();
    });
  }

  function tryLastPort() {
    var snapshot = app.state.snapshot;
    if (!app.state.autoConnectPending || !snapshot || snapshot.connected || !snapshot.last_port ||
        document.querySelector(".modal.show") || !snapshot.ports.some(function (port) {
          return port.device === snapshot.last_port;
        })) {
      return;
    }
    app.state.autoConnectPending = false;
    return connectPort(snapshot.last_port);
  }

  function renderFirmwareFeatureInfo() {
    var wrap = byId("firmwareFeatureInfoList");
    var output = byId("firmwareExplainResult");
    var options = app.state.staticData.firmware_feature_options || [];
    var catalog = app.state.staticData.firmware_catalog || [];
    var query = (byId("firmwareExplainInput").value || "").toLowerCase().replace(/[^0-9a-z]/g, "");
    var matchedRecord = null;
    var flags = [];

    app.clearChildren(wrap);
    if (query) {
      matchedRecord = catalog.find(function (item) {
        return item.code === query || item.name.toLowerCase() === query || ("fw-v" + item.code) === query;
      }) || null;
      if (matchedRecord) {
        flags = matchedRecord.flags || [];
        output.textContent = (matchedRecord.description_pt || matchedRecord.description_en || "Firmware encontrado.") + " Pasta: " + matchedRecord.folder + ".";
      } else {
        flags = query.replace(/^\d+/, "").split("").filter(function (flag, index, array) {
          return flag && array.indexOf(flag) === index;
        });
        output.textContent = flags.length ? "Interpretando as flags digitadas." : "Digite um codigo de firmware ou uma sequencia de flags para ver a traducao.";
      }
    } else {
      output.textContent = "Digite um codigo de firmware ou uma sequencia de flags para ver a traducao.";
      flags = options.map(function (item) { return item.flag; });
    }

    options.forEach(function (item) {
      if (flags.indexOf(item.flag) === -1 && query) {
        return;
      }
      var note = document.createElement("div");
      note.className = "note";
      note.textContent = item.title + ": " + item.description;
      wrap.appendChild(note);
    });
  }

  function registerTab(name, module) {
    app.tabs[name] = module;
  }

  function bindBrakeScaling() {
    var number = byId("brakeScalingInput");
    var range = byId("brakeScalingRange");

    function preview(input, other) {
      if (input.validity.valid && input.value !== "") {
        other.value = input.value;
        app.state.brakeScalingDraft = { value: input.valueAsNumber };
      }
    }

    function submit() {
      var snapshot = app.state.snapshot;
      if (!snapshot || !snapshot.connected || !snapshot.capabilities.supports_brake_scaling) {
        return;
      }
      var value = Number.isFinite(this.valueAsNumber)
        ? Math.max(1, Math.min(255, Math.round(this.valueAsNumber)))
        : snapshot.settings.brake_pressure;
      range.value = number.value = value;
      var draft = { value: value };
      app.state.brakeScalingDraft = draft;
      callApi("update_basic_settings", [{ brake_pressure: value }]).finally(function () {
        if (app.state.brakeScalingDraft === draft) {
          app.state.brakeScalingDraft = null;
          range.value = number.value = app.state.snapshot.settings.brake_pressure;
        }
      });
    }

    number.oninput = function () { preview(number, range); };
    range.oninput = function () { preview(range, number); };
    number.onchange = range.onchange = submit;
  }

  function renderBrakeScaling(snapshot) {
    var caps = snapshot.capabilities;
    var available = snapshot.connected && caps.supports_brake_scaling;
    var pedals = byId("pedalsBrakePressureSlot");
    var output = byId("ffbPwmBalanceSlot");
    toggleHidden(pedals, !available || !caps.has_load_cell);
    toggleHidden(output, !available || caps.has_load_cell);
    if (!available) {
      app.state.brakeScalingDraft = null;
      return;
    }

    var control = byId("brakeScalingControl");
    var slot = caps.has_load_cell ? pedals : output;
    if (control.parentElement !== slot) {
      slot.appendChild(control);
    }
    var label = caps.has_load_cell ? "Escala do freio" : "PWM Balance";
    var labelNode = byId("brakeScalingLabel");
    if (labelNode.textContent !== label || !byId("brakeScalingHint").textContent) {
      labelNode.textContent = label;
      setText("brakeScalingHint", caps.has_load_cell
        ? "Ajusta quanto da pressão medida pela célula de carga vira sinal de freio."
        : "Equilibra a força do motor nos dois sentidos. O valor neutro é 128.", "");
    }
    var draft = app.state.brakeScalingDraft;
    var value = draft ? draft.value : snapshot.settings.brake_pressure;
    idleSet("brakeScalingRange", value);
    idleSet("brakeScalingInput", value);
  }

  function render(snapshot) {
    var tabName;
    app.state.snapshot = snapshot;
    renderPortSelects(snapshot);
    renderProfiles(snapshot);
    renderSummary(snapshot);
    lockTabs(snapshot);
    renderFooterLocks(snapshot);
    renderFirmwareBoardSelect(snapshot);
    renderFirmwareFeatureFilters();
    renderFirmwareSelect();
    renderFirmwareWizard(snapshot);
    fillProfileOptions(snapshot);
    renderBrakeScaling(snapshot);

    for (tabName in app.tabs) {
      if (app.tabs.hasOwnProperty(tabName) && app.tabs[tabName].render) {
        app.tabs[tabName].render(snapshot, app);
      }
    }
  }

  function shouldScheduleEepromSave(method, result) {
    if (!result || !result.ok || !result.data || !result.data.connected) {
      return false;
    }
    if (!(result.data.capabilities && result.data.capabilities.supports_save)) {
      return false;
    }
    return [
      "update_basic_settings",
      "update_ffb_settings",
      "update_desktop_effects",
      "update_output_settings",
      "update_shifter_settings",
      "update_manual_calibration",
      "apply_profile"
    ].indexOf(method) !== -1;
  }

  function scheduleEepromAutosave() {
    var snapshot = app.state.snapshot || {};
    if (!(snapshot.connected && snapshot.capabilities && snapshot.capabilities.supports_save)) {
      return;
    }
    clearEepromAutosaveTimerOnly();
    app.state.eepromSaveDeadline = Date.now() + 10000;
    app.state.eepromSaveTimer = window.setTimeout(function () {
      clearEepromAutosaveTimerOnly();
      callApi("run_action", ["save_eeprom"]);
    }, 10000);
    if (!app.state.eepromSaveTick) {
      app.state.eepromSaveTick = window.setInterval(function () {
        updateEepromSaveButton(app.state.snapshot || {});
      }, 100);
    }
    updateEepromSaveButton(snapshot);
  }

  function clearEepromAutosaveTimerOnly() {
    if (app.state.eepromSaveTimer) {
      window.clearTimeout(app.state.eepromSaveTimer);
      app.state.eepromSaveTimer = null;
    }
  }

  function clearEepromAutosave() {
    clearEepromAutosaveTimerOnly();
    app.state.eepromSaveDeadline = 0;
    if (app.state.eepromSaveTick) {
      window.clearInterval(app.state.eepromSaveTick);
      app.state.eepromSaveTick = null;
    }
    updateEepromSaveButton(app.state.snapshot || {});
  }

  function updateEepromSaveButton(snapshot) {
    var button = byId("dockSaveEeprom");
    var remaining;
    var total;
    var progress;
    if (!button) {
      return;
    }
    button.style.removeProperty("--save-progress");
    removeClass(button, "autosave-pending");
    if (!(snapshot.connected && snapshot.capabilities && snapshot.capabilities.supports_save)) {
      button.textContent = "Salvar EEPROM";
      return;
    }
    if (!app.state.eepromSaveDeadline) {
      button.textContent = "Salvar EEPROM";
      return;
    }
    remaining = Math.max(0, app.state.eepromSaveDeadline - Date.now());
    total = 10000;
    progress = remaining / total;
    if (remaining <= 0) {
      button.textContent = "Salvando EEPROM...";
      addClass(button, "autosave-pending");
      button.style.setProperty("--save-progress", "0%");
      return;
    }
    addClass(button, "autosave-pending");
    button.style.setProperty("--save-progress", (progress * 100).toFixed(1) + "%");
    button.textContent = "Salvar EEPROM (" + Math.ceil(remaining / 1000) + "s)";
  }

  function hydrateFromApi() {
    if (!hasApi()) {
      return;
    }

    window.pywebview.api.get_static_data().then(function (staticData) {
      app.state.staticData = staticData || app.state.staticData;
      return window.pywebview.api.get_snapshot();
    }).then(function (snapshot) {
      app.state.apiReady = true;
      render(snapshot);
      return callApi("refresh_ports");
    }).then(tryLastPort).finally(scheduleNextSnapshotPoll);
  }

  function currentPollIntervalMs() {
    if (!app.state.snapshot || !app.state.snapshot.connected) {
      return 900;
    }
    if (app.state.currentTab === "serial" || app.state.currentTab === "shifter") {
      return 220;
    }
    if (app.state.currentTab === "wheel" || app.state.currentTab === "pedals" || app.state.currentTab === "ffb") {
      return 360;
    }
    return 700;
  }

  function scheduleNextSnapshotPoll() {
    if (app.state.pollRequestHandle) {
      window.clearTimeout(app.state.pollRequestHandle);
    }
    app.state.pollRequestHandle = window.setTimeout(requestSnapshotPoll, currentPollIntervalMs());
  }

  function requestSnapshotPoll() {
    if (!hasApi()) {
      scheduleNextSnapshotPoll();
      return;
    }
    if (app.state.pollInFlight || app.state.connecting) {
      scheduleNextSnapshotPoll();
      return;
    }
    app.state.pollInFlight = true;
    window.pywebview.api.get_snapshot().then(
      function (snapshot) {
        render(snapshot);
        return tryLastPort();
      },
      function (error) {
        feedback(String(error), "error");
      }
    ).finally(function () {
      app.state.pollInFlight = false;
      scheduleNextSnapshotPoll();
    });
  }

  function waitForApi() {
    if (app.state.apiReady || app.state.apiWaitHandle) {
      return;
    }
    if (hasApi()) {
      hydrateFromApi();
      return;
    }
    app.state.apiWaitHandle = window.setInterval(function () {
      if (!hasApi()) {
        return;
      }
      window.clearInterval(app.state.apiWaitHandle);
      app.state.apiWaitHandle = null;
      hydrateFromApi();
    }, 250);
  }

  function bootstrap() {
    var tabName;
    if (app.state.booted) {
      waitForApi();
      return;
    }
    app.state.booted = true;

    bindTabs();
    bindHelpTriggers();
    bindDock();
    bindProfileOptionsModal();
    bindProfileJsonModal();
    bindFirmwareModal();
    bindWindowSettings();
    bindBrakeScaling();
    loadWindowSettings();

    for (tabName in app.tabs) {
      if (app.tabs.hasOwnProperty(tabName) && app.tabs[tabName].bind) {
        app.tabs[tabName].bind(app);
      }
    }
    waitForApi();
  }

  app.byId = byId;
  app.text = text;
  app.setText = setText;
  app.clearChildren = clearChildren;
  app.idleSet = idleSet;
  app.idleCheck = idleCheck;
  app.percent = percent;
  app.hex4 = hex4;
  app.boolText = boolText;
  app.callApi = callApi;
  app.feedback = feedback;
  app.registerTab = registerTab;
  app.activateTab = activateTab;
  app.render = render;
  app.toggleHidden = toggleHidden;
  app.getModal = getModal;
  app.openHelp = openHelp;
  app.state = app.state;

  window.BRWheelApp = app;
  if (document.readyState === "complete" || document.readyState === "interactive") {
    bootstrap();
  } else {
    window.addEventListener("DOMContentLoaded", bootstrap);
  }
  window.addEventListener("load", bootstrap);
  window.addEventListener("pywebviewready", bootstrap);
}());
